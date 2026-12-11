"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { champsEnErreur, type Resultat } from "@/lib/compte/schema";

const INVALIDE = "Vérifiez les champs en rouge.";
const OUPS = "Une erreur est survenue. Vérifiez votre connexion et réessayez.";

/** « 1,5 » ou « 1.5 » → 1.5 ; vide → null */
const surface = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
  .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v < 100000), "Surface invalide (ex. 1,5).");
const texteOptionnel = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((v) => v || null);
const uuid = z.string().uuid("Choix invalide.");

const exploitationSchema = z.object({
  nom: z.string().trim().min(2, "Nom trop court.").max(80, "Nom trop long."),
  localisation: texteOptionnel(120),
  surface_ha: surface,
  description: texteOptionnel(1000),
});

const parcelleSchema = z.object({
  exploitation_id: uuid,
  nom: z.string().trim().min(2, "Nom trop court.").max(80, "Nom trop long."),
  culture_id: z.string().trim().min(1, "Choisissez une culture.").max(40),
  surface_ha: surface,
  description: texteOptionnel(1000),
});

const lire = (f: FormData) => Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

async function utilisateur() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/connexion");
  return { sb, id: data.user.id };
}

async function protege(f: FormData, action: () => Promise<Resultat>): Promise<Resultat> {
  try {
    const r = await action();
    return r.ok ? r : { ...r, valeurs: lire(f) };
  } catch (e) {
    unstable_rethrow(e);
    console.error("parcelles", e);
    return { ok: false, message: OUPS, valeurs: lire(f) };
  }
}

/* Exploitations ------------------------------------------------------------------------------------ */

export async function enregistrerExploitation(_: Resultat | null, f: FormData) {
  return protege(f, async () => {
    const a = exploitationSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const { sb, id } = await utilisateur();
    const existant = f.get("id");
    if (typeof existant === "string" && existant) {
      const { error } = await sb.from("exploitations").update(a.data).eq("id", existant).eq("user_id", id);
      if (error) throw error;
    } else {
      const { error } = await sb.from("exploitations").insert({ ...a.data, user_id: id });
      if (error) throw error;
    }
    revalidatePath("/", "layout");
    redirect(typeof f.get("suite") === "string" && String(f.get("suite")).startsWith("/parcelles") ? "/parcelles/nouvelle" : "/parcelles");
  });
}

export async function supprimerExploitation(f: FormData) {
  const { sb, id } = await utilisateur();
  const cible = String(f.get("id") ?? "");
  if (!z.string().uuid().safeParse(cible).success) return;
  await sb.from("exploitations").delete().eq("id", cible).eq("user_id", id);
  revalidatePath("/", "layout");
  redirect("/parcelles");
}

/* Parcelles --------------------------------------------------------------------------------------- */

export async function enregistrerParcelle(_: Resultat | null, f: FormData) {
  return protege(f, async () => {
    const a = parcelleSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const { sb, id } = await utilisateur();
    // La culture doit exister et être active (jamais une valeur libre du navigateur)
    const { data: c } = await sb.from("cultures").select("id").eq("id", a.data.culture_id).eq("active", true).maybeSingle();
    if (!c) return { ok: false, message: INVALIDE, champs: { culture_id: "Culture inconnue." } };
    const existant = f.get("id");
    let parcelleId = typeof existant === "string" ? existant : "";
    if (parcelleId) {
      const { error } = await sb.from("parcelles").update(a.data).eq("id", parcelleId).eq("user_id", id);
      if (error) return { ok: false, message: INVALIDE, champs: { exploitation_id: "Exploitation introuvable." } };
    } else {
      const { data, error } = await sb.from("parcelles").insert({ ...a.data, user_id: id }).select("id").single();
      if (error || !data) return { ok: false, message: INVALIDE, champs: { exploitation_id: "Exploitation introuvable." } };
      parcelleId = data.id;
    }
    revalidatePath("/", "layout");
    redirect(`/parcelles/${parcelleId}`);
  });
}

export async function supprimerParcelle(f: FormData) {
  const { sb, id } = await utilisateur();
  const cible = String(f.get("id") ?? "");
  if (!z.string().uuid().safeParse(cible).success) return;
  // Les photos de la parcelle sont supprimées avec ses analyses
  const { data: analyses } = await sb.from("analyses").select("photo_chemin").eq("parcelle_id", cible).eq("user_id", id);
  if (analyses?.length) await sb.storage.from("photos").remove(analyses.map((a) => a.photo_chemin));
  await sb.from("parcelles").delete().eq("id", cible).eq("user_id", id);
  revalidatePath("/", "layout");
  redirect("/parcelles");
}
