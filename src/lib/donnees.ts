import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Statut = "normal" | "a_surveiller" | "a_verifier";

/** Session + client. Redirige vers la connexion si la session a expiré. */
export async function session() {
  await connection(); // données par requête : jamais pré-rendues
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/connexion");
  return { sb, userId: data.user.id };
}

export async function lireProfil() {
  const { sb, userId } = await session();
  const { data } = await sb.from("profils").select("nom, telephone, region, role").eq("user_id", userId).maybeSingle();
  return { userId, nom: data?.nom ?? "", telephone: data?.telephone ?? "", region: data?.region ?? "", role: data?.role ?? "agriculteur" };
}

export async function lireCultures() {
  const { sb } = await session();
  const { data } = await sb.from("cultures").select("id, nom, informations").eq("active", true).order("ordre");
  return data ?? [];
}

export type ParcelleVue = {
  id: string;
  nom: string;
  surface_ha: number | null;
  description: string | null;
  exploitation: { id: string; nom: string };
  culture: { id: string; nom: string } | null;
  nbAnalyses: number;
  /** Comparaison des 2 dernières analyses (indicateur d'évolution, §8.2) */
  tendance: "amelioration" | "aggravation" | "stable" | null;
  derniere: { id: string; statut: Statut | null; cree_le: string; photo: string | null; anomalie: string | null } | null;
};

/** Liens signés (1 h) vers des photos privées, en un seul appel. */
async function liensPhotos(sb: Awaited<ReturnType<typeof createClient>>, chemins: string[]) {
  const uniques = [...new Set(chemins.filter(Boolean))];
  if (!uniques.length) return new Map<string, string>();
  const { data } = await sb.storage.from("photos").createSignedUrls(uniques, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
}

/** Toutes les parcelles de l'utilisateur, avec leur dernière analyse terminée. */
export async function lireParcelles(): Promise<ParcelleVue[]> {
  const { sb, userId } = await session();
  const [{ data: parcelles }, { data: analyses }] = await Promise.all([
    sb
      .from("parcelles")
      .select("id, nom, surface_ha, description, exploitation:exploitations(id, nom), culture:cultures(id, nom)")
      .eq("user_id", userId)
      .order("cree_le"),
    sb
      .from("analyses")
      .select("id, parcelle_id, statut, cree_le, photo_chemin, anomalie")
      .eq("user_id", userId)
      .eq("etat", "terminee")
      .eq("hors_perimetre", false) // une photo sans plante ne compte pas dans le suivi
      .order("cree_le", { ascending: false }),
  ]);
  const parParcelle = new Map<string, NonNullable<typeof analyses>>();
  for (const a of analyses ?? []) parParcelle.set(a.parcelle_id, [...(parParcelle.get(a.parcelle_id) ?? []), a]);
  const dernieres = (parcelles ?? []).map((p) => parParcelle.get(p.id)?.[0]).filter((a) => !!a);
  const liens = await liensPhotos(sb, dernieres.map((a) => a.photo_chemin));
  return (parcelles ?? []).map((p) => {
    const liste = parParcelle.get(p.id) ?? [];
    const d = liste[0];
    const rang = (x?: string | null) => (x === "normal" ? 0 : x === "a_surveiller" ? 1 : x === "a_verifier" ? 2 : null);
    const r0 = rang(d?.statut), r1 = rang(liste[1]?.statut);
    const tendance = r0 == null || r1 == null ? null : r0 < r1 ? "amelioration" : r0 > r1 ? "aggravation" : "stable";
    return {
      id: p.id,
      nom: p.nom,
      surface_ha: p.surface_ha,
      description: p.description,
      exploitation: p.exploitation as unknown as { id: string; nom: string },
      culture: (p.culture as unknown as { id: string; nom: string } | null) ?? null,
      nbAnalyses: liste.length,
      tendance,
      derniere: d
        ? { id: d.id, statut: d.statut as Statut | null, cree_le: d.cree_le, photo: liens.get(d.photo_chemin) ?? null, anomalie: d.anomalie }
        : null,
    };
  });
}

export async function lireExploitations() {
  const { sb, userId } = await session();
  const { data } = await sb
    .from("exploitations")
    .select("id, nom, localisation, surface_ha, description, parcelles(count)")
    .eq("user_id", userId)
    .order("cree_le");
  return (data ?? []).map((e) => ({ ...e, nbParcelles: (e.parcelles as unknown as { count: number }[])[0]?.count ?? 0 }));
}

export async function lireExploitation(id: string) {
  const { sb, userId } = await session();
  const { data } = await sb.from("exploitations").select("id, nom, localisation, surface_ha, description").eq("id", id).eq("user_id", userId).maybeSingle();
  return data;
}

/** Une parcelle et toute sa chronologie (analyses terminées, de la plus ancienne à la plus récente). */
export async function lireParcelle(id: string) {
  const { sb, userId } = await session();
  const { data: p } = await sb
    .from("parcelles")
    .select("id, nom, surface_ha, description, exploitation_id, culture_id, exploitation:exploitations(id, nom), culture:cultures(id, nom, informations)")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!p) return null;
  const { data: analyses } = await sb
    .from("analyses")
    .select("id, statut, cree_le, photo_chemin, anomalie, niveau_confiance, zone")
    .eq("parcelle_id", id)
    .eq("etat", "terminee")
      .eq("hors_perimetre", false) // une photo sans plante ne compte pas dans le suivi
    .order("cree_le");
  const liens = await liensPhotos(sb, (analyses ?? []).map((a) => a.photo_chemin));
  return {
    ...p,
    exploitation: p.exploitation as unknown as { id: string; nom: string },
    culture: p.culture as unknown as { id: string; nom: string; informations: string } | null,
    chronologie: (analyses ?? []).map((a) => ({
      id: a.id,
      statut: a.statut as Statut | null,
      cree_le: a.cree_le,
      anomalie: a.anomalie,
      niveau: a.niveau_confiance,
      zone: a.zone as { x: number; y: number; rayon: number } | null,
      photo: liens.get(a.photo_chemin) ?? null,
    })),
  };
}

export type FiltresHistorique = { q?: string; exploitation?: string; parcelle?: string; culture?: string; periode?: string; statut?: string };

const PERIODES: Record<string, number> = { "7j": 7, "30j": 30, "90j": 90, "1an": 365 };

/** Toutes les analyses terminées de l'utilisateur, filtrées (§8.6), avec liens signés vers les photos. */
export async function lireHistorique(f: FiltresHistorique) {
  const { sb, userId } = await session();
  let q = sb
    .from("analyses")
    .select("id, cree_le, statut, anomalie, niveau_confiance, culture_estimee, hors_perimetre, photo_chemin, parcelle:parcelles!inner(id, nom, culture_id, exploitation_id, culture:cultures(nom))")
    .eq("user_id", userId)
    .eq("etat", "terminee")
    .order("cree_le", { ascending: false })
    .limit(200);
  const uuid = /^[0-9a-f-]{36}$/;
  if (f.parcelle && uuid.test(f.parcelle)) q = q.eq("parcelle_id", f.parcelle);
  if (f.exploitation && uuid.test(f.exploitation)) q = q.eq("parcelle.exploitation_id", f.exploitation);
  if (f.culture && /^[a-z0-9-]{2,40}$/.test(f.culture)) q = q.eq("parcelle.culture_id", f.culture);
  if (f.statut && ["normal", "a_surveiller", "a_verifier"].includes(f.statut)) q = q.eq("statut", f.statut);
  // Recherche par mot (anomalie, observation, culture estimée) ; caractères spéciaux du filtre retirés
  const mot = (f.q ?? "").replace(/[%,().*\\"']/g, " ").trim().slice(0, 60);
  if (mot) q = q.or(`anomalie.ilike.%${mot}%,observation.ilike.%${mot}%,culture_estimee.ilike.%${mot}%`);
  if (f.periode && PERIODES[f.periode]) q = q.gte("cree_le", new Date(Date.now() - PERIODES[f.periode] * 864e5).toISOString());
  const { data } = await q;
  const liens = await liensPhotos(sb, (data ?? []).map((a) => a.photo_chemin));
  return (data ?? []).map((a) => {
    const p = a.parcelle as unknown as { id: string; nom: string; culture: { nom: string } | null };
    return {
      id: a.id,
      cree_le: a.cree_le,
      statut: a.statut as Statut | null,
      anomalie: a.anomalie,
      niveau: a.niveau_confiance,
      hors_perimetre: a.hors_perimetre,
      parcelle: { id: p.id, nom: p.nom, culture: p.culture?.nom ?? null },
      photo: liens.get(a.photo_chemin) ?? null,
    };
  });
}

/** Une analyse complète (avec sa parcelle et un lien signé vers la photo). */
export async function lireAnalyse(id: string) {
  const { sb, userId } = await session();
  const { data: a } = await sb
    .from("analyses")
    .select("*, parcelle:parcelles(id, nom, culture:cultures(nom))")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!a) return null;
  const { data: lien } = await sb.storage.from("photos").createSignedUrl(a.photo_chemin, 3600);
  const parcelle = a.parcelle as unknown as { id: string; nom: string; culture: { nom: string } | null };
  return {
    ...a,
    statut: a.statut as Statut | null,
    zone: a.zone as { x: number; y: number; rayon: number } | null,
    parcelle,
    photo: lien?.signedUrl ?? null,
  };
}

/* Mise en forme --------------------------------------------------------------------------------- */

const fmtDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Abidjan" });
export const dateCourte = (iso: string) => fmtDate.format(new Date(iso));

export function ilYA(iso: string) {
  const jours = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 14) return `il y a ${jours} jours`;
  if (jours < 60) return `il y a ${Math.floor(jours / 7)} semaines`;
  return `le ${dateCourte(iso)}`;
}

export const hectares = (n: number | null | undefined) =>
  n == null ? null : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n)} ha`;
