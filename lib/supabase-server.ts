import { createClient } from "@supabase/supabase-js"

// Check for required environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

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
export const supabaseServer =
  supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : (createMockClient() as any)

// Flag to check if Supabase is properly configured
export const isSupabaseConfigured = !!(supabaseUrl && supabaseServiceKey)
