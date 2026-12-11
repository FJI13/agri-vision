import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type TypeNotification = "analyse_terminee" | "a_verifier" | "avis_conseiller" | "rappel_suivi" | "compte";

/** Crée une notification (écrite par le serveur uniquement). Ne bloque jamais l'action principale. */
export async function notifier(n: { userId: string; type: TypeNotification; titre: string; contenu?: string; lien?: string; parcelleId?: string; lu?: boolean }) {
  const { error } = await createAdminClient()
    .from("notifications")
    .insert({ user_id: n.userId, type: n.type, titre: n.titre, contenu: n.contenu ?? null, lien: n.lien ?? null, parcelle_id: n.parcelleId ?? null, lu: n.lu ?? false });
  if (error) console.error("notification", error.message);
}

/** Rappels de suivi (tâche quotidienne) : parcelles « à surveiller / à vérifier » sans nouvelle photo depuis 7 jours. */
export async function envoyerRappels() {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("rappels_a_envoyer", { p_jours: 7 });
  if (error) {
    console.error("rappels", error.message);
    return 0;
  }
  for (const r of data ?? []) {
    await notifier({
      userId: r.user_id,
      type: "rappel_suivi",
      titre: `Pensez à reprendre une photo de ${r.parcelle}`,
      contenu: `Dernière analyse ${r.statut === "a_verifier" ? "« à vérifier »" : "« à surveiller »"} il y a ${r.jours} jours. Une nouvelle photo permet de voir si la situation évolue.`,
      lien: `/analyser?parcelle=${r.parcelle_id}`,
      parcelleId: r.parcelle_id,
    });
  }
  return data?.length ?? 0;
}
