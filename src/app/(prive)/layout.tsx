import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { SignOut, User } from "@phosphor-icons/react/dist/ssr";
import { NavBas, NavCote } from "@/components/app/navigation";
import { Cloche, ClocheVide } from "@/components/notifications/cloche";
import { deconnecter } from "@/lib/compte/actions";
import { lireProfil } from "@/lib/donnees";
import s from "@/components/app/app.module.css";

const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0].toUpperCase())
    .join("") || "?";

async function Utilisateur() {
  const p = await lireProfil();
  return (
    <div className={s.utilisateur}>
      <span className={s.avatar} aria-hidden>
        {initiales(p.nom)}
      </span>
      <span className={s.utilisateurTexte}>
        <strong>{p.nom}</strong>
        {p.role === "admin" ? (
          <Link href="/admin" style={{ fontSize: 13, fontWeight: 700 }}>
            Administration
          </Link>
        ) : (
          <span>{p.region || "Agriculteur"}</span>
        )}
      </span>
      <form action={deconnecter}>
        <button className={s.sortir} aria-label="Se déconnecter" title="Se déconnecter">
          <SignOut size={20} weight="bold" />
        </button>
      </form>
    </div>
  );
}

export default function LayoutApplication({ children }: LayoutProps<"/">) {
  return (
    <div className={s.app}>
      <aside className={s.cote}>
        <Link href="/tableau-de-bord" className={s.coteLogo} aria-label="Accueil AGRI VISION">
          <Image src="/logo/logo-horizontal.png" alt="AGRI VISION" width={1225} height={300} priority />
        </Link>
        <NavCote />
        <Suspense fallback={<ClocheVide variante="ligne" />}>
          <Cloche variante="ligne" />
        </Suspense>
        <Suspense>
          <Utilisateur />
        </Suspense>
      </aside>

      <header className={s.haut}>
        <Link href="/tableau-de-bord" className={s.hautLogo} aria-label="Accueil AGRI VISION">
          <Image src="/logo/logo-horizontal.png" alt="AGRI VISION" width={1225} height={300} priority />
        </Link>
        <Suspense fallback={<ClocheVide variante="rond" />}>
          <Cloche variante="rond" />
        </Suspense>
        <Link href="/profil" className={s.rond} aria-label="Mon profil">
          <User size={22} weight="bold" />
        </Link>
      </header>

      <div className={s.defile}>
        <main className={s.main}>
          <div className={s.contenu}>{children}</div>
        </main>
      </div>

      <NavBas />
    </div>
  );
}
