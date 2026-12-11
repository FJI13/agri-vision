"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

/**
 * Client du navigateur lié à la session (cookies), soumis à la RLS.
 * Sert uniquement à envoyer la photo directement dans Supabase Storage (sans passer par notre serveur,
 * limité à 4,5 Mo par requête sur Vercel).
 */
export function createBrowserSupabase() {
  return createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
