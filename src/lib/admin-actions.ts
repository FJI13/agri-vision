"use server";

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/admin";
import { NOMS_FONCTIONS, type Fonction } from "@/lib/reglages";

/** Activer / désactiver une culture (une culture désactivée n'est plus proposée aux nouvelles parcelles). */
export async function basculerCulture(f: FormData) {
  const { admin } = await exigerAdmin();
  const id = String(f.get("id") ?? "");
  if (!/^[a-z0-9-]{2,40}$/.test(id) || id === "autre") return;
  const active = f.get("active") === "1";
  await admin.from("cultures").update({ active: !active }).eq("id", id);
  revalidatePath("/admin");
}

/** Active / suspend une fonction du site (incident), avec un message facultatif pour les utilisateurs. */
export async function basculerFonction(f: FormData) {
  const { admin } = await exigerAdmin();
  const cle = String(f.get("cle") ?? "") as Fonction;
  if (!Object.hasOwn(NOMS_FONCTIONS, cle)) return;
  const actif = f.get("actif") === "1";
  const message = String(f.get("message") ?? "").trim().slice(0, 200) || null;
  await admin.from("reglages").upsert({ cle, actif: !actif, message, modifie_le: new Date().toISOString() });
  revalidatePath("/", "layout");
}

/** Modifie le texte « Bon à savoir » d'une culture (recommandations générales affichées aux agriculteurs). */
export async function modifierConseilCulture(_: { ok: boolean; message?: string } | null, f: FormData) {
  const { admin } = await exigerAdmin();
  const id = String(f.get("id") ?? "");
  const texte = String(f.get("informations") ?? "").trim();
  if (!/^[a-z0-9-]{2,40}$/.test(id)) return { ok: false, message: "Culture inconnue." };
  if (texte.length > 1200) return { ok: false, message: "1 200 caractères maximum." };
  const { error } = await admin.from("cultures").update({ informations: texte }).eq("id", id);
  if (error) return { ok: false, message: "Enregistrement impossible." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Conseil enregistré." };
}

/** Donne ou retire le rôle administrateur (jamais à soi-même : on ne peut pas se retrouver sans admin). */
export async function changerRole(f: FormData) {
  const { admin, userId } = await exigerAdmin();
  const cible = String(f.get("user_id") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(cible) || cible === userId) return;
  const role = f.get("role") === "admin" ? "admin" : "agriculteur";
  await admin.from("profils").update({ role }).eq("user_id", cible); // clé secrète : autorisé par le déclencheur
  revalidatePath("/admin");
}
