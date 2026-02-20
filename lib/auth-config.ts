// This file provides a centralized place to manage authentication configuration

// Check if we're in a browser environment
const isBrowser = typeof window !== "undefined"

// Supabase configuration
export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
}

// Authentication configuration
export const authConfig = {
  sessionCookieName: "session_token",
  sessionExpiryDays: 7,
  passwordMinLength: 6,
}

// Check if authentication is properly configured
export const isAuthConfigured = !!(supabaseConfig.url && supabaseConfig.anonKey && supabaseConfig.serviceKey)

// Validate configuration
export function validateConfig() {
  return isAuthConfigured
}
