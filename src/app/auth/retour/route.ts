import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { suiteSure } from "@/lib/compte/schema";

/**
 * Retour depuis un lien d'e-mail Supabase (mot de passe oublié).
 * Accepte les deux formats : ?code=… (flux PKCE) ou ?token_hash=…&type=… (modèle d'e-mail personnalisé).
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const suite = suiteSure(p.get("suite"));
  const sb = await createClient();

  let ok = false;
  const code = p.get("code");
  const tokenHash = p.get("token_hash");
  if (code) {
    ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash) {
    ok = !(await sb.auth.verifyOtp({ token_hash: tokenHash, type: (p.get("type") as EmailOtpType) || "recovery" })).error;
  }

  const url = request.nextUrl.clone();
  url.search = "";
  url.pathname = ok ? suite : "/reinitialiser";
  return NextResponse.redirect(url);
}
