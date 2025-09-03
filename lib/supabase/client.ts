import { createBrowserClient } from "@supabase/ssr"

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://pfvdxohuczpumscogdyz.supabase.co"
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmdmR4b2h1Y3pwdW1zY29nZHl6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY4NTY1NzUsImV4cCI6MjA3MjQzMjU3NX0.Z9QlLeKw6zqZAKEJGNyvQ48JBbxTRNB2oOtQi7ZhNCA"

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
