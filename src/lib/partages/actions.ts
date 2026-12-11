"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { JETON_VALIDE } from "./lecture";
import { notifier } from "@/lib/notifications";
import { fonctionSuspendue } from "@/lib/reglages";

type Etat = { ok: boolean; message?: string; lien?: string } | null;

async function permis(cle: string, max: number, fenetre: number) {
  const { data, error } = await createAdminClient().rpc("tentative_permise", { p_cle: cle, p_max: max, p_fenetre: fenetre });
  return error ? true : data !== false;
}

async function origine() {
  const h = await headers();
  return process.env.SITE_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

/** L'agriculteur crée un lien de partage pour UNE de ses analyses (valable 7 jours). */
export async function creerPartage(_: Etat, f: FormData): Promise<Etat> {
  const analyseId = String(f.get("analyse") ?? "");
  const destinataire = String(f.get("destinataire") ?? "").trim().slice(0, 80) || null;
  if (!z.string().uuid().safeParse(analyseId).success) return { ok: false, message: "Analyse introuvable." };
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  // Seulement SES analyses (même un administrateur ne partage pas l'analyse d'un autre)
  const { data: a } = await sb.from("analyses").select("id").eq("id", analyseId).eq("user_id", u.user.id).eq("etat", "terminee").maybeSingle();
  if (!a) return { ok: false, message: "Analyse introuvable." };
  const suspendu = await fonctionSuspendue("partages");
  if (suspendu) return { ok: false, message: suspendu };
  if (!(await permis(`partage:${u.user.id}`, 20, 86_400))) return { ok: false, message: "Trop de partages aujourd'hui. Réessayez demain." };

  const jeton = crypto.randomBytes(24).toString("base64url"); // 32 caractères, impossible à deviner
  const { error } = await createAdminClient().from("partages").insert({ jeton, analyse_id: analyseId, user_id: u.user.id, destinataire });
  if (error) {
    console.error("partage", error.message);
    return { ok: false, message: "Impossible de créer le lien. Réessayez." };
  }
  revalidatePath(`/analyses/${analyseId}`);
  return { ok: true, lien: `${await origine()}/partage/${jeton}` };
}

/** L'agriculteur coupe l'accès d'un lien (le conseiller ne voit plus rien). */
export async function revoquerPartage(f: FormData) {
  const id = String(f.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) return;
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return;
  const admin = createAdminClient();
  const { data: p } = await admin.from("partages").select("analyse_id").eq("id", id).eq("user_id", u.user.id).maybeSingle();
  if (!p) return;
  await admin.from("partages").update({ revoque: true }).eq("id", id).eq("user_id", u.user.id);
  revalidatePath(`/analyses/${p.analyse_id}`);
}

const avisSchema = z.object({
  verdict: z.enum(["confirme", "a_corriger", "inconclusif"], { message: "Choisissez votre avis." }),
  nom: z.string().trim().min(2, "Indiquez votre nom.").max(80),
  texte: z.string().trim().max(1500, "1 500 caractères maximum."),
});

/** Le conseiller (sans compte) donne son avis via le lien secret. Un seul avis par lien. */
export async function donnerAvis(_: Etat, f: FormData): Promise<Etat> {
  const jeton = String(f.get("jeton") ?? "");
  if (!JETON_VALIDE.test(jeton)) return { ok: false, message: "Lien invalide." };
  if (f.get("site_web")) return { ok: false, message: "Lien invalide." }; // champ piège (robots)
  const h = await headers();
  const ip = h.get("x-real-ip") || "inconnue";
  if (!(await permis(`avis:${ip}`, 10, 3600))) return { ok: false, message: "Trop de tentatives. Réessayez plus tard." };
  const a = avisSchema.safeParse(Object.fromEntries(f.entries()));
  if (!a.success) return { ok: false, message: a.error.issues[0]?.message ?? "Vérifiez le formulaire." };

  const admin = createAdminClient();
  const { data: p } = await admin.from("partages").select("id, analyse_id, user_id, revoque, expire_le, avis_verdict").eq("jeton", jeton).maybeSingle();
  if (!p || p.revoque || new Date(p.expire_le).getTime() < Date.now()) return { ok: false, message: "Ce lien n'est plus valable." };
  if (p.avis_verdict) return { ok: false, message: "Un avis a déjà été donné sur ce lien. Merci !" };
  const { error } = await admin
    .from("partages")
    .update({ avis_verdict: a.data.verdict, avis_nom: a.data.nom, avis_texte: a.data.texte || null, avis_le: new Date().toISOString() })
    .eq("id", p.id)
    .is("avis_verdict", null); // pas d'écrasement si deux envois simultanés
  if (error) return { ok: false, message: "Impossible d'enregistrer l'avis. Réessayez." };
  const mots = { confirme: "confirme l'analyse", a_corriger: "corrige l'analyse", inconclusif: "ne peut pas conclure" };
  await notifier({
    userId: p.user_id,
    type: "avis_conseiller",
    titre: `${a.data.nom} ${mots[a.data.verdict]}`,
    contenu: a.data.texte ? a.data.texte.slice(0, 300) : undefined,
    lien: `/analyses/${p.analyse_id}`,
  });
  revalidatePath(`/analyses/${p.analyse_id}`);
  return { ok: true, message: "Merci ! Votre avis a été transmis à l'agriculteur." };
}
