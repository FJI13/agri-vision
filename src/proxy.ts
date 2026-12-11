import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Pages réservées aux comptes connectés. L'accueil et les pages de connexion restent publics.
const PROTEGEES = ["/tableau-de-bord", "/exploitations", "/parcelles", "/analyser", "/analyses", "/historique", "/profil", "/admin", "/notifications", "/donner-mon-avis"];
// Pages de compte : inutiles quand on est déjà connecté
const ENTREES = ["/connexion", "/inscription"];

const dans = (chemin: string, liste: string[]) => liste.some((p) => chemin === p || chemin.startsWith(p + "/"));

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (aEcrire) => {
        aEcrire.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        aEcrire.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Ne rien intercaler entre la création du client et cet appel : il valide le jeton.
  const { data } = await supabase.auth.getClaims();
  const connecte = !!data?.claims.sub;
  const { pathname, search } = request.nextUrl;

  if (!connecte && dans(pathname, PROTEGEES)) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?suite=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (connecte && dans(pathname, ENTREES)) {
    const url = request.nextUrl.clone();
    url.pathname = "/tableau-de-bord";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

// Pages seulement : ni fichiers internes de Next, ni fichiers statiques, ni l'API
export const config = { matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"] };
