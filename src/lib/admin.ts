import "server-only";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { session } from "@/lib/donnees";
import { lireReglages } from "@/lib/reglages";

/** Vérifie que l'utilisateur connecté est administrateur (sinon : page introuvable, on ne révèle rien). */
export async function exigerAdmin() {
  const { sb, userId } = await session();
  const { data } = await sb.from("profils").select("role").eq("user_id", userId).maybeSingle();
  if (data?.role !== "admin") notFound();
  return { userId, admin: createAdminClient() };
}

export async function lireTableauAdmin() {
  const { admin, userId: moi } = await exigerAdmin();
  const depuis = new Date(Date.now() - 30 * 864e5).toISOString();
  const [profils, comptes, exploitations, parcelles, analyses, cultures] = await Promise.all([
    admin.from("profils").select("user_id, nom, role, region, cree_le").order("cree_le", { ascending: false }),
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("exploitations").select("user_id"),
    admin.from("parcelles").select("user_id, culture_id"),
    admin.from("analyses").select("id, user_id, etat, statut, modele, duree_ms, erreur, hors_perimetre, cree_le").gte("cree_le", depuis).order("cree_le", { ascending: false }),
    admin.from("cultures").select("id, nom, active, ordre, informations").order("ordre"),
  ]);
  const emails = new Map((comptes.data?.users ?? []).map((u) => [u.id, { email: u.email ?? "", derniere: u.last_sign_in_at }]));
  const a = analyses.data ?? [];
  const compte = <T,>(liste: T[], cle: (x: T) => string | null | undefined) =>
    liste.reduce<Record<string, number>>((t, x) => {
      const k = cle(x) ?? "—";
      t[k] = (t[k] ?? 0) + 1;
      return t;
    }, {});
  const terminees = a.filter((x) => x.etat === "terminee");
  const parUser = compte(a, (x) => x.user_id);
  const parcellesParUser = compte(parcelles.data ?? [], (x) => x.user_id);
  const parCulture = compte(parcelles.data ?? [], (x) => x.culture_id);
  const reglages = await lireReglages();
  // Dernières analyses de toute la plateforme (§14 « consultation des analyses »), photos par liens signés
  const { data: recentes } = await admin
    .from("analyses")
    .select("id, user_id, cree_le, statut, anomalie, niveau_confiance, modele, hors_perimetre, photo_chemin, parcelle:parcelles(nom, culture:cultures(nom))")
    .eq("etat", "terminee")
    .order("cree_le", { ascending: false })
    .limit(24);
  const { data: liens } = recentes?.length
    ? await admin.storage.from("photos").createSignedUrls(recentes.map((x) => x.photo_chemin), 3600)
    : { data: [] };
  const lienDe = new Map((liens ?? []).map((l) => [l.path, l.signedUrl]));
  const nomDe = new Map((profils.data ?? []).map((p) => [p.user_id, p.nom]));
  const { data: retours } = await admin.from("retours").select("id, user_id, note, facile, utile, texte, cree_le").order("cree_le", { ascending: false }).limit(50);
  return {
    moi,
    reglages,
    retours: (retours ?? []).map((r) => ({ ...r, auteur: r.user_id ? (nomDe.get(r.user_id) ?? "Compte supprimé") : "Compte supprimé" })),
    noteMoyenne: retours?.length ? Math.round((retours.reduce((t, r) => t + r.note, 0) / retours.length) * 10) / 10 : null,
    analysesRecentes: (recentes ?? []).map((x) => {
      const p = x.parcelle as unknown as { nom: string; culture: { nom: string } | null };
      return { ...x, agriculteur: nomDe.get(x.user_id) ?? "—", parcelle: p.nom, culture: p.culture?.nom ?? null, photo: lienDe.get(x.photo_chemin) ?? null };
    }),
    stats: {
      utilisateurs: profils.data?.length ?? 0,
      exploitations: exploitations.data?.length ?? 0,
      parcelles: parcelles.data?.length ?? 0,
      analyses30j: a.length,
      echecs30j: a.filter((x) => x.etat === "echec").length,
      dureeMoyenne: terminees.length ? Math.round(terminees.reduce((t, x) => t + (x.duree_ms ?? 0), 0) / terminees.length / 100) / 10 : 0,
    },
    statuts: compte(terminees.filter((x) => !x.hors_perimetre), (x) => x.statut),
    modeles: compte(terminees, (x) => x.modele),
    echecs: a.filter((x) => x.etat === "echec").slice(0, 20),
    utilisateurs: (profils.data ?? []).map((p) => ({
      ...p,
      email: emails.get(p.user_id)?.email ?? "",
      derniere: emails.get(p.user_id)?.derniere ?? null,
      nbParcelles: parcellesParUser[p.user_id] ?? 0,
      nbAnalyses30j: parUser[p.user_id] ?? 0,
    })),
    cultures: (cultures.data ?? []).map((c) => ({ ...c, nbParcelles: parCulture[c.id] ?? 0 })),
  };
}
