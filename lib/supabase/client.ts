import { createBrowserClient } from "@supabase/ssr";

const DEFAULT_SUPABASE_URL = "https://wcmpnvhkmiraclcvddnx.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjbXBudmhrbWlyYWNsY3ZkZG54Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MzgzNDksImV4cCI6MjExMTUxNDM0OX0.zNPwBiOjFFK9HgrIrqNW-QfTFWuqkJ3Afb4-JvbQwKE";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (typeof window !== "undefined") {
    if (!browserClient) {
      browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
    }
    return browserClient;
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
