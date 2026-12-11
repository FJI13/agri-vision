import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";
import type { Database } from "./types";

/**
 * Client à clé secrète : CONTOURNE la RLS.
 * Réservé au serveur (inscription, limites anti-robots) après vérification des entrées.
 */
export function createAdminClient() {
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!cle) throw new Error("Variable d'environnement manquante : SUPABASE_SECRET_KEY (voir .env.example).");
  return createClient<Database>(SUPABASE_URL, cle, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
