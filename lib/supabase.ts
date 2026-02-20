import { createClient } from "@supabase/supabase-js"

// Check for required environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Create a mock client when environment variables are missing
const createMockClient = () => {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => ({ data: null, error: { message: "Auth not configured" } }),
          data: null,
          error: { message: "Auth not configured" },
        }),
        data: null,
        error: { message: "Auth not configured" },
      }),
      insert: () => ({
        select: () => ({
          single: () => ({ data: null, error: { message: "Auth not configured" } }),
        }),
        data: null,
        error: { message: "Auth not configured" },
      }),
      update: () => ({
        eq: () => ({ data: null, error: { message: "Auth not configured" } }),
        data: null,
        error: { message: "Auth not configured" },
      }),
      delete: () => ({
        eq: () => ({ data: null, error: { message: "Auth not configured" } }),
      }),
    }),
    auth: {
      signInWithOAuth: () => ({ data: null, error: { message: "Auth not configured" } }),
    },
  }
}

// Export a real client if configured, otherwise export a mock client
export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : (createMockClient() as any)

// Flag to check if Supabase is properly configured
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey)

export type GameRoom = {
  id: string
  room_code: string
  player1_id: string
  player1_name: string
  player2_id?: string
  player2_name?: string
  board: any
  current_turn: "white" | "black"
  game_status: "waiting" | "playing" | "checkmate" | "stalemate" | "check"
  move_history: string[]
  created_at: string
  updated_at: string
}
