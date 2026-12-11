import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fonctionSuspendue } from "@/lib/reglages";
import Link from "next/link";
import { Formulaire } from "@/components/compte/formulaire";
import { inscrire } from "@/lib/compte/actions";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Créer un compte" };

/** Bandeau si les inscriptions sont fermées par l'administrateur (lecture par requête). */
async function Fermeture() {
  await connection();
  const message = await fonctionSuspendue("inscriptions");
  if (!message) return null;
  return (
    <p role="alert" style={{ margin: "0 0 16px", padding: "12px 16px", borderRadius: 12, background: "var(--surveiller-fond)", color: "var(--surveiller-texte)", fontWeight: 600 }}>
      {message}
    </p>
  );
}

export default function Inscription() {
  return (
    <>
      <h1 className={`titre ${s.titre}`}>Créer un compte</h1>
      <p className={`accroche ${s.accroche}`}>Votre exploitation, suivie</p>
      <Suspense>
        <Fermeture />
      </Suspense>
      <Formulaire
        action={inscrire}
        piege
        bouton="Créer mon compte"
        enCours="Création du compte…"
        champs={[
          { nom: "nom", libelle: "Nom et prénom", autocomplete: "name" },
          { nom: "email", libelle: "Adresse e-mail", type: "email", autocomplete: "email" },
          {
            nom: "motDePasse",
            libelle: "Mot de passe",
            type: "password",
            autocomplete: "new-password",
            aide: "8 caractères minimum.",
          },
        ]}
        apres={
          <>
            <div className={s.liens}>
              <span>
                Déjà un compte ? <Link href="/connexion">Se connecter</Link>
              </span>
            </div>
            <p className={s.note}>
              Les photos que vous envoyez servent uniquement à analyser vos plantes. Les résultats sont des estimations et ne
              remplacent pas l&apos;avis d&apos;un agronome.
            </p>
          </>
        }
      />
    </>
  );
}
