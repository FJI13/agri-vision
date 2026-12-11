import Image from "next/image";
import Link from "next/link";
import s from "./auth.module.css";

export default function LayoutCompte({ children }: LayoutProps<"/">) {
  return (
    <div className={s.page}>
      <aside className={s.panneau}>
        <Link href="/" aria-label="Accueil AGRI VISION">
          <Image src="/logo/logo-horizontal-blanc.png" alt="AGRI VISION" width={1225} height={300} className={s.logoGrand} priority />
        </Link>
        <div>
          <p className={s.slogan}>Surveillez, analysez, cultivez mieux</p>
          <p className={s.citation}>« Qui observe sa terre récolte mieux »</p>
        </div>
        <p className={s.pied}>
          Une photo de la plante, une analyse en quelques secondes, et tout l&apos;historique de vos parcelles au même endroit.
        </p>
      </aside>
      <main className={s.zone}>
        <Link href="/" aria-label="Accueil AGRI VISION">
          <Image src="/logo/logo-horizontal.png" alt="AGRI VISION" width={1225} height={300} className={s.logoMobile} priority />
        </Link>
        <div className={s.carte}>{children}</div>
      </main>
    </div>
  );
}
