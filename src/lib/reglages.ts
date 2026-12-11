import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type Fonction = "analyses" | "inscriptions" | "partages";

export const NOMS_FONCTIONS: Record<Fonction, string> = {
  analyses: "Analyse des photos par l'IA",
  inscriptions: "Création de nouveaux comptes",
  partages: "Partage avec un conseiller",
};

const MESSAGES_DEFAUT: Record<Fonction, string> = {
  analyses: "L'analyse des photos est momentanément suspendue pour maintenance. Réessayez un peu plus tard.",
  inscriptions: "Les inscriptions sont momentanément fermées. Réessayez un peu plus tard.",
  partages: "Le partage avec un conseiller est momentanément suspendu.",
};

/** Tous les interrupteurs (une fonction absente de la table est considérée active). */
export async function lireReglages() {
  const { data } = await createAdminClient().from("reglages").select("cle, actif, message, modifie_le");
  const parCle = new Map((data ?? []).map((r) => [r.cle as Fonction, r]));
  return (Object.keys(NOMS_FONCTIONS) as Fonction[]).map((cle) => ({
    cle,
    nom: NOMS_FONCTIONS[cle],
    actif: parCle.get(cle)?.actif ?? true,
    message: parCle.get(cle)?.message ?? null,
    modifie_le: parCle.get(cle)?.modifie_le ?? null,
  }));
}

/** null si la fonction est active, sinon le message à afficher. En cas de panne de lecture : on laisse fonctionner. */
export async function fonctionSuspendue(cle: Fonction): Promise<string | null> {
  const { data, error } = await createAdminClient().from("reglages").select("actif, message").eq("cle", cle).maybeSingle();
  if (error || !data || data.actif) return null;
  return data.message || MESSAGES_DEFAUT[cle];
}
