"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** Ouvre une notification : la marque comme lue puis va à sa page (lien interne uniquement). */
export async function ouvrirNotification(f: FormData) {
  const id = String(f.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) return;
  const sb = await createClient();
  const { data: n } = await sb.from("notifications").select("lien").eq("id", id).maybeSingle();
  await sb.from("notifications").update({ lu: true }).eq("id", id);
  revalidatePath("/", "layout");
  redirect(n?.lien && n.lien.startsWith("/") && !n.lien.startsWith("//") ? n.lien : "/notifications");
}

export async function toutMarquerLu() {
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return;
  await sb.from("notifications").update({ lu: true }).eq("user_id", u.user.id).eq("lu", false);
  revalidatePath("/", "layout");
}

export async function supprimerLues() {
  const sb = await createClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return;
  await sb.from("notifications").delete().eq("user_id", u.user.id).eq("lu", true);
  revalidatePath("/notifications");
}
