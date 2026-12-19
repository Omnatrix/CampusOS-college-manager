import { createBrowserClient } from "@supabase/ssr";

function getBrowserEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();
  return { url, key };
}

export function getSupabaseConfigError(): string | null {
  const { url, key } = getBrowserEnv();

  if (!url || !key) {
    return "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (restart dev server after saving .env.local).";
  }

  if (
    url.includes("your-project-ref") ||
    key.includes("your-supabase-anon-key")
  ) {
    return "Placeholder Supabase credentials detected in .env.local. Replace with your real project URL and publishable/anon key.";
  }

  if (!url.startsWith("https://") && !url.startsWith("http://")) {
    return "NEXT_PUBLIC_SUPABASE_URL must start with https:// or http://.";
  }

  // Supports both new sb_publishable_... keys and legacy JWT anon keys
  const looksValidKey =
    key.startsWith("sb_publishable_") ||
    key.startsWith("eyJ") ||
    key.length >= 20;
  if (!looksValidKey) {
    return "Supabase publishable/anon key appears malformed.";
  }

  return null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigError() === null;
}

export function createClient() {
  const err = getSupabaseConfigError();
  if (err) {
    throw new Error(err);
  }

  const { url, key } = getBrowserEnv();
  return createBrowserClient(url!, key!);
}
