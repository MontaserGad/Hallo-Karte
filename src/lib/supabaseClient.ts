import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = (
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_URL ||
  ""
).trim();

const rawAnonKey = (
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ""
).trim();

export function isSupabaseConfigured(): boolean {
  return Boolean(
    rawUrl &&
      rawAnonKey &&
      /^https?:\/\//i.test(rawUrl) &&
      !rawUrl.includes("your-project.supabase.co") &&
      rawAnonKey !== "your-supabase-anon-key"
  );
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}
