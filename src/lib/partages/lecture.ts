import "server-only";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const JETON_VALIDE = /^[A-Za-z0-9_-]{32,64}$/;

/**
 * Lecture d'un partage par son jeton secret (page publique du conseiller, sans compte).
 * Ne renvoie que ce qui est utile au conseiller : jamais l'e-mail ni le téléphone de l'agriculteur.
 */
export async function lirePartage(jeton: string) {
  await connection();
  if (!JETON_VALIDE.test(jeton)) return null;
  const admin = createAdminClient();
  const { data: p } = await admin
    .from("partages")
    .select("id, destinataire, expire_le, revoque, avis_verdict, avis_nom, avis_texte, avis_le, analyse:analyses(id, cree_le, photo_chemin, culture_estimee, observation, anomalie, niveau_confiance, statut, conseils, zone, note_utilisateur, parcelle:parcelles(nom, culture:cultures(nom)), profil:profils(nom, region))")
    .eq("jeton", jeton)
    .maybeSingle();
  if (!p) return null;
  const a = p.analyse as unknown as {
    id: string;
    cree_le: string;
    photo_chemin: string;
    culture_estimee: string | null;
    observation: string | null;
    anomalie: string | null;
    niveau_confiance: string | null;
    statut: "normal" | "a_surveiller" | "a_verifier" | null;
    conseils: string[];
    zone: { x: number; y: number; rayon: number } | null;
    note_utilisateur: string | null;
    parcelle: { nom: string; culture: { nom: string } | null };
    profil: { nom: string; region: string | null };
  };
  const actif = !p.revoque && new Date(p.expire_le).getTime() > Date.now();
  const { data: lien } = actif ? await admin.storage.from("photos").createSignedUrl(a.photo_chemin, 3600) : { data: null };
  return {
    actif,
    revoque: p.revoque,
    expire_le: p.expire_le,
    destinataire: p.destinataire,
    avis: p.avis_verdict ? { verdict: p.avis_verdict, nom: p.avis_nom, texte: p.avis_texte, le: p.avis_le } : null,
    analyse: { ...a, photo: lien?.signedUrl ?? null, prenom: a.profil.nom.split(" ")[0], region: a.profil.region },
  };
}
