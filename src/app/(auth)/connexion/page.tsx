import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Formulaire } from "@/components/compte/formulaire";
import { connecter } from "@/lib/compte/actions";
import { suiteSure } from "@/lib/compte/schema";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

const liens = (
  <div className={s.liens}>
    <Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
    <span>
      Pas encore de compte ? <Link href="/inscription">Créer un compte</Link>
    </span>
  </div>
);

const champs = [
  { nom: "email", libelle: "Adresse e-mail", type: "email" as const, autocomplete: "email" },
  { nom: "motDePasse", libelle: "Mot de passe", type: "password" as const, autocomplete: "current-password" },
];

/** Lit ?suite= (page demandée avant la connexion) : lecture dynamique, donc sous <Suspense>. */
async function FormulaireConnexion({ searchParams }: { searchParams: PageProps<"/connexion">["searchParams"] }) {
  const { suite } = await searchParams;
  return (
    <Formulaire
      action={connecter}
      cache={{ suite: suiteSure(typeof suite === "string" ? suite : null) }}
      bouton="Se connecter"
      enCours="Connexion…"
      champs={champs}
      apres={liens}
    />
  );
}

export default function Connexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <>
      <h1 className={`titre ${s.titre}`}>Connexion</h1>
      <p className={`accroche ${s.accroche}`}>Content de vous revoir</p>
      <Suspense
        fallback={<Formulaire action={connecter} bouton="Se connecter" enCours="Connexion…" champs={champs} apres={liens} />}
      >
        <FormulaireConnexion searchParams={searchParams} />
      </Suspense>
    </>
  );
}
