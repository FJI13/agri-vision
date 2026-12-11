"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, ClockCounterClockwise, House, MapTrifold, User } from "@phosphor-icons/react";
import s from "./app.module.css";

const LIENS = [
  { href: "/tableau-de-bord", mot: "Accueil", Icone: House },
  { href: "/parcelles", mot: "Parcelles", Icone: MapTrifold, aussi: ["/exploitations"] },
  { href: "/analyser", mot: "Analyser une plante", court: "Analyser", Icone: Camera, central: true },
  { href: "/historique", mot: "Historique", Icone: ClockCounterClockwise, aussi: ["/analyses"] },
  { href: "/profil", mot: "Profil", Icone: User },
];

function actifIndex(chemin: string) {
  return LIENS.findIndex((l) => [l.href, ...(l.aussi ?? [])].some((h) => chemin === h || chemin.startsWith(h + "/")));
}

/** Liens de la barre latérale (ordinateur), avec l'indicateur qui glisse vers la page active. */
function NavCoteBase({ i }: { i: number }) {
  // Le bouton « Analyser » a 8 px de marge en haut et en bas : on décale l'indicateur en conséquence
  const decalage = i < 0 ? 0 : i * 56 + (i > 2 ? 16 : i === 2 ? 8 : 0);
  return (
    <nav aria-label="Navigation principale" className={s.liste}>
      <span className={s.indicateur} style={{ transform: `translateY(${decalage}px)`, opacity: i < 0 || i === 2 ? 0 : 1 }} aria-hidden />
      {LIENS.map(({ href, mot, Icone, central }, n) => (
        <Link
          key={href}
          href={href}
          aria-current={n === i ? "page" : undefined}
          className={`${s.lien} ${central ? s.lienAnalyser : ""} ${n === i && !central ? s.lienActif : ""}`}
        >
          <Icone size={24} weight={central ? "bold" : n === i ? "fill" : "regular"} aria-hidden />
          {mot}
        </Link>
      ))}
    </nav>
  );
}

/** Barre du bas (téléphone) avec le bouton central « Analyser » qui respire. */
function NavBasBase({ i }: { i: number }) {
  return (
    <nav aria-label="Navigation principale" className={s.bas}>
      {LIENS.map(({ href, mot, court, Icone, central }, n) =>
        central ? (
          <Link key={href} href={href} className={s.centre} aria-current={n === i ? "page" : undefined}>
            <span className={s.centreBouton}>
              <Camera size={28} weight="bold" aria-hidden />
            </span>
            {court}
          </Link>
        ) : (
          <Link key={href} href={href} aria-current={n === i ? "page" : undefined} className={`${s.onglet} ${n === i ? s.ongletActif : ""}`}>
            <span className={s.ongletIcone}>
              <Icone size={24} weight={n === i ? "fill" : "regular"} aria-hidden />
            </span>
            {court ?? mot}
          </Link>
        ),
      )}
    </nav>
  );
}

function NavCoteActive() {
  return <NavCoteBase i={actifIndex(usePathname())} />;
}

function NavBasActive() {
  return <NavBasBase i={actifIndex(usePathname())} />;
}

// usePathname() est une donnée de requête : sous <Suspense>, avec la même barre sans élément actif en attendant
export function NavCote() {
  return (
    <Suspense fallback={<NavCoteBase i={-1} />}>
      <NavCoteActive />
    </Suspense>
  );
}

export function NavBas() {
  return (
    <Suspense fallback={<NavBasBase i={-1} />}>
      <NavBasActive />
    </Suspense>
  );
}
