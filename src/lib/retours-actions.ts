"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Etat = { ok: boolean; message?: string } | null;

const schema = z.object({
  note: z.coerce.number().int().min(1, "Choisissez une note.").max(5),
  facile: z.enum(["oui", "moyen", "non"], { message: "Dites-nous si c'était facile." }),
  utile: z.enum(["oui", "moyen", "non"]).optional(),
  texte: z.string().trim().max(1500, "1 500 caractères maximum.").optional(),
});

/** Retour d'un testeur (connecté) : note, facilité, utilité, commentaire. 5 retours par jour au plus. */
export async function envoyerRetour(_: Etat, f: FormData): Promise<Etat> {
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  const a = schema.safeParse({
    note: f.get("note") ?? undefined,
    facile: f.get("facile") ?? undefined,
    utile: f.get("utile") || undefined,
    texte: f.get("texte") || undefined,
  });
  if (!a.success) return { ok: false, message: a.error.issues[0]?.message ?? "Vérifiez le formulaire." };
  const admin = createAdminClient();
  const { data: permis } = await admin.rpc("tentative_permise", { p_cle: `retour:${u.user.id}`, p_max: 5, p_fenetre: 86_400 });
  if (permis === false) return { ok: false, message: "Merci ! Vous avez déjà envoyé plusieurs avis aujourd'hui." };
  const { error } = await admin.from("retours").insert({ user_id: u.user.id, ...a.data, texte: a.data.texte ?? null, utile: a.data.utile ?? null });
  if (error) return { ok: false, message: "Envoi impossible. Réessayez dans un instant." };
  revalidatePath("/admin");
  return { ok: true, message: "Merci beaucoup ! Votre avis nous aide à améliorer AGRI VISION." };
}
