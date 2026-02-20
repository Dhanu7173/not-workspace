import { supabaseServer } from "@/lib/supabase-server"
import { supabase } from "@/lib/supabase"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { authConfig, isAuthConfigured } from "@/lib/auth-config"
import { saveToLocalStorage, getFromLocalStorage, LOCAL_STORAGE_KEYS } from "@/lib/local-storage"

export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  country?: string
  created_at: string
  isGuest?: boolean
}

export interface UserStats {
  games_played: number
  games_won: number
  games_lost: number
  games_drawn: number
  rating: number
  best_rating: number
  total_moves: number
  average_game_time?: string
  favorite_opening?: string
}

// Guest user functions
export function createGuestUser(name: string): User {
  const guestUser: User = {
    id: `guest-${Math.random().toString(36).substring(2, 15)}`,
    email: `guest-${Math.random().toString(36).substring(2, 10)}@example.com`,
    name,
    created_at: new Date().toISOString(),
    isGuest: true,
  }

  // Save to local storage
  saveToLocalStorage(LOCAL_STORAGE_KEYS.GUEST_USER, guestUser)

  return guestUser
}

export function getGuestUser(): User | null {
  return getFromLocalStorage<User | null>(LOCAL_STORAGE_KEYS.GUEST_USER, null)
}

// Server-side authentication functions
export async function createUser(
  email: string,
  password: string,
  name: string,
): Promise<{ user: User | null; error: string | null }> {
  // If auth is not configured, create a guest user
  if (!isAuthConfigured) {
    const guestUser = createGuestUser(name)
    return { user: guestUser, error: null }
  }

  try {
    // Check if user already exists
    const { data: existingUser } = await supabaseServer.from("users").select("id").eq("email", email).single()

    if (existingUser) {
      return { user: null, error: "User already exists" }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const { data: user, error } = await supabaseServer
      .from("users")
      .insert({
        email,
        password_hash: passwordHash,
        name,
      })
      .select()
      .single()

    if (error) {
      return { user: null, error: error.message }
    }

    // Create user stats
    await supabaseServer.from("user_stats").insert({
      user_id: user.id,
    })

    return { user, error: null }
  } catch (error) {
    return { user: null, error: "Failed to create user" }
  }
}

export async function signInUser(
  email: string,
  password: string,
): Promise<{ user: User | null; error: string | null }> {
  // If auth is not configured, create a guest user with the email as name
  if (!isAuthConfigured) {
    const guestUser = createGuestUser(email)
    return { user: guestUser, error: null }
  }

  try {
    // Get user with password hash
    const { data: user, error } = await supabaseServer.from("users").select("*").eq("email", email).single()

    if (error || !user) {
      return { user: null, error: "Invalid email or password" }
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash)
    if (!isValidPassword) {
      return { user: null, error: "Invalid email or password" }
    }

    // Update last login
    await supabaseServer.from("users").update({ last_login: new Date().toISOString() }).eq("id", user.id)

    // Create session
    const sessionToken = generateSessionToken()
    const expiresAt = new Date(Date.now() + authConfig.sessionExpiryDays * 24 * 60 * 60 * 1000)

    await supabaseServer.from("user_sessions").insert({
      user_id: user.id,
      session_token: sessionToken,
      expires_at: expiresAt.toISOString(),
    })

    // Set cookie
    cookies().set(authConfig.sessionCookieName, sessionToken, {
      expires: expiresAt,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    })

    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user
    return { user: userWithoutPassword, error: null }
  } catch (error) {
    return { user: null, error: "Failed to sign in" }
  }
}

export async function getCurrentUser(): Promise<User | null> {
  // First check for guest user in client-side code
  const guestUser = getGuestUser()
  if (guestUser) return guestUser

  // If auth is not configured, return null
  if (!isAuthConfigured) {
    return null
  }

  try {
    const sessionToken = cookies().get(authConfig.sessionCookieName)?.value
    if (!sessionToken) return null

    // Get session and user
    const { data: session } = await supabaseServer
      .from("user_sessions")
      .select(`
        user_id,
        expires_at,
        users (*)
      `)
      .eq("session_token", sessionToken)
      .single()

    if (!session || new Date(session.expires_at) < new Date()) {
      return null
    }

    return session.users as User
  } catch (error) {
    return null
  }
}

export async function signOut(): Promise<void> {
  // If it's a guest user, remove from local storage
  const guestUser = getGuestUser()
  if (guestUser) {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.GUEST_USER)
    return
  }

  // If auth is not configured, just return
  if (!isAuthConfigured) {
    return
  }

  try {
    const sessionToken = cookies().get(authConfig.sessionCookieName)?.value
    if (sessionToken) {
      // Delete session from database
      await supabaseServer.from("user_sessions").delete().eq("session_token", sessionToken)
    }

    // Clear cookie
    cookies().delete(authConfig.sessionCookieName)
  } catch (error) {
    console.error("Error signing out:", error)
  }
}

function generateSessionToken(): string {
  return Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
}

// Client-side authentication functions
export async function signInWithGoogle() {
  if (!isAuthConfigured) {
    // Create a guest user with a generic name
    const guestUser = createGuestUser("Google User")
    return { user: guestUser }
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  return data
}

export async function updateUserProfile(updates: Partial<User>): Promise<{ error: string | null }> {
  // If it's a guest user, update in local storage
  const guestUser = getGuestUser()
  if (guestUser && updates.id === guestUser.id) {
    const updatedUser = { ...guestUser, ...updates }
    saveToLocalStorage(LOCAL_STORAGE_KEYS.GUEST_USER, updatedUser)
    return { error: null }
  }

  // If auth is not configured, return error
  if (!isAuthConfigured) {
    return { error: "Authentication not configured" }
  }

  try {
    const { error } = await supabase.from("users").update(updates).eq("id", updates.id)

    return { error: error?.message || null }
  } catch (error) {
    return { error: "Failed to update profile" }
  }
}

export async function getUserStats(userId: string): Promise<UserStats | null> {
  // If it's a guest user, return default stats
  const guestUser = getGuestUser()
  if (guestUser && userId === guestUser.id) {
    return {
      games_played: 0,
      games_won: 0,
      games_lost: 0,
      games_drawn: 0,
      rating: 1200,
      best_rating: 1200,
      total_moves: 0,
    }
  }

  // If auth is not configured, return default stats
  if (!isAuthConfigured) {
    return {
      games_played: 0,
      games_won: 0,
      games_lost: 0,
      games_drawn: 0,
      rating: 1200,
      best_rating: 1200,
      total_moves: 0,
    }
  }

  try {
    const { data, error } = await supabase.from("user_stats").select("*").eq("user_id", userId).single()

    if (error) return null
    return data
  } catch (error) {
    return null
  }
}
