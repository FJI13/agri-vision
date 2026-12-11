"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { analyserPhoto } from "@/lib/ia/vision";
import { notifier } from "@/lib/notifications";
import { fonctionSuspendue } from "@/lib/reglages";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ReponseAnalyse = { ok: true; id: string } | { ok: false; message: string };

const MAX_PAR_JOUR = 30; // limite anti-abus par compte (modèles gratuits)
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/**
 * Analyse d'une photo DÉJÀ envoyée par le navigateur dans Storage (photos/<user_id>/<uuid>.<ext>).
 * L'analyse est écrite par le serveur (clé secrète) : le navigateur ne peut pas fabriquer un résultat.
 */
export async function lancerAnalyse(parcelleId: string, chemin: string): Promise<ReponseAnalyse> {
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  const userId = u.user.id;
  const suspendue = await fonctionSuspendue("analyses");
  if (suspendue) return { ok: false, message: suspendue };

  // 1. Entrées : parcelle valide, photo DANS le dossier de l'utilisateur
  if (!z.string().uuid().safeParse(parcelleId).success) return { ok: false, message: "Choisissez une parcelle." };
  const m = chemin.match(/^([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp)$/);
  if (!m || m[1] !== userId) return { ok: false, message: "Photo invalide. Reprenez la photo." };

  const { data: parcelle } = await sb.from("parcelles").select("id, culture:cultures(nom)").eq("id", parcelleId).eq("user_id", userId).maybeSingle();
  if (!parcelle) return { ok: false, message: "Parcelle introuvable." };

  const admin = createAdminClient();

  // 2. Limite anti-abus (compteur en base, comme la connexion)
  const { data: permis } = await admin.rpc("tentative_permise", { p_cle: `analyse:${userId}`, p_max: MAX_PAR_JOUR, p_fenetre: 86_400 });
  if (permis === false) return { ok: false, message: `Vous avez atteint la limite de ${MAX_PAR_JOUR} analyses par jour. Réessayez demain.` };

  // 3. Relire la photo (elle doit exister dans Storage)
  const { data: fichier, error: eFichier } = await admin.storage.from("photos").download(chemin);
  if (eFichier || !fichier) return { ok: false, message: "La photo n'est pas arrivée. Vérifiez votre connexion et réessayez." };
  if (fichier.size > 10 * 1024 * 1024) return { ok: false, message: "Photo trop lourde (10 Mo maximum)." };

  // 4. Analyse « en cours » enregistrée tout de suite (traçabilité, même si l'IA échoue)
  const { data: analyse, error: eAnalyse } = await admin
    .from("analyses")
    .insert({ user_id: userId, parcelle_id: parcelleId, photo_chemin: chemin, etat: "en_cours" })
    .select("id")
    .single();
  if (eAnalyse || !analyse) {
    console.error("analyse : création", eAnalyse?.message);
    return { ok: false, message: "Une erreur est survenue. Réessayez dans un instant." };
  }

  // 5. Vision par IA (cascade de modèles gratuits)
  const culture = (parcelle.culture as unknown as { nom: string } | null)?.nom ?? null;
  try {
    const r = await analyserPhoto(Buffer.from(await fichier.arrayBuffer()), TYPES[m[2]], culture);
    const { error } = await admin
      .from("analyses")
      .update({
        etat: "terminee",
        culture_estimee: r.culture_estimee,
        observation: r.observation,
        anomalie: r.anomalie,
        confiance: r.confiance,
        niveau_confiance: r.niveau_confiance,
        zone: r.zone,
        statut: r.statut,
        conseils: r.conseils,
        hors_perimetre: r.hors_perimetre,
        qualite_photo: r.qualite_photo,
        modele: r.modele,
        duree_ms: r.duree_ms,
      })
      .eq("id", analyse.id);
    if (error) throw error;
    if (r.statut === "a_verifier") {
      await notifier({
        userId,
        type: "a_verifier",
        titre: "Observation à vérifier",
        contenu: `${r.anomalie ?? "Résultat incertain"}. La confiance est faible ou la photo peu nette : faites vérifier par un technicien.`,
        lien: `/analyses/${analyse.id}`,
        parcelleId,
      });
    }
    else if (!r.hors_perimetre) {
      // Le résultat s'affiche à l'écran : la notification sert d'historique (déjà lue)
      await notifier({
        userId,
        type: "analyse_terminee",
        titre: "Analyse terminée",
        contenu: r.anomalie ?? "Aucune anomalie visible.",
        lien: `/analyses/${analyse.id}`,
        lu: true,
      });
    }
  } catch (e) {
    const indispo = e instanceof Error && e.message === "IA_INDISPONIBLE";
    await admin.from("analyses").update({ etat: "echec", erreur: indispo ? "IA indisponible" : "Erreur d'enregistrement" }).eq("id", analyse.id);
    if (!indispo) console.error("analyse : enregistrement", e);
    return {
      ok: false,
      message: "Le service d'analyse est momentanément indisponible. Votre photo est gardée : réessayez dans une minute.",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true, id: analyse.id };
}

/** Réessayer une analyse en échec (même photo, même parcelle). */
export async function reessayerAnalyse(id: string): Promise<ReponseAnalyse> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Analyse introuvable." };
  const sb = await createClient();
  const { data: a } = await sb.from("analyses").select("parcelle_id, photo_chemin, etat").eq("id", id).maybeSingle();
  if (!a) return { ok: false, message: "Analyse introuvable." };
  const r = await lancerAnalyse(a.parcelle_id, a.photo_chemin);
  // L'ancienne tentative en échec est remplacée par la nouvelle
  if (r.ok && a.etat === "echec") await createAdminClient().from("analyses").delete().eq("id", id);
  return r;
}

/** Note personnelle de l'agriculteur sur une analyse (seul champ modifiable par lui, voir RLS). */
export async function annoterAnalyse(_: { ok: boolean; message?: string } | null, f: FormData) {
  const id = String(f.get("id") ?? "");
  const note = String(f.get("note") ?? "").trim().slice(0, 1000);
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Analyse introuvable." };
  const sb = await createClient();
  const { error } = await sb.from("analyses").update({ note_utilisateur: note || null }).eq("id", id);
  if (error) return { ok: false, message: "Impossible d'enregistrer la note. Réessayez." };
  revalidatePath(`/analyses/${id}`);
  return { ok: true, message: "Note enregistrée." };
}

export async function supprimerAnalyse(f: FormData) {
  const id = String(f.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) return;
  const sb = await createClient();
  const { data: a } = await sb.from("analyses").select("photo_chemin, parcelle_id").eq("id", id).maybeSingle();
  if (!a) return;
  await sb.storage.from("photos").remove([a.photo_chemin]);
  await sb.from("analyses").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(`/parcelles/${a.parcelle_id}`);
}
