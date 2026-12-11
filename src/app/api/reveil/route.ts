import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { envoyerRappels } from "@/lib/notifications";

/**
 * Tâche quotidienne (Vercel Cron, `vercel.json`, envoie « Authorization: Bearer <CRON_SECRET> ») :
 * 1. réveille la base Supabase (offre gratuite : pause après 7 jours sans activité) par une vraie lecture ;
 * 2. supprime les photos orphelines (envoyées sans analyse depuis plus de 24 h, ou laissées par un compte supprimé) ;
 * 3. envoie les rappels de suivi (notifications).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin.from("cultures").select("id").limit(1);
  if (error) {
    console.error("réveil Supabase", error.message);
    return NextResponse.json({ ok: false, erreur: "lecture en base échouée" }, { status: 503 });
  }

  let supprimees = 0;
  const { data: orphelines, error: e2 } = await admin.rpc("photos_orphelines", { p_age_heures: 24, p_max: 500 });
  if (e2) console.error("photos orphelines", e2.message);
  else if (orphelines?.length) {
    const { error: e3 } = await admin.storage.from("photos").remove(orphelines as string[]);
    if (e3) console.error("suppression des orphelines", e3.message);
    else supprimees = orphelines.length;
  }

  const rappels = await envoyerRappels();

  return NextResponse.json({ ok: true, lignes: data.length, photosOrphelinesSupprimees: supprimees, rappels, le: new Date().toISOString() });
}
