import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Formulaire } from "@/components/compte/formulaire";
import { changerMotDePasse } from "@/lib/compte/actions";
import { createClient } from "@/lib/supabase/server";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false } };

/** On arrive ici depuis le lien de l'e-mail : /auth/retour a déjà ouvert une session temporaire. */
async function Contenu() {
  await connection();
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) {
    return (
      <>
        <h1 className={`titre ${s.titre}`}>Lien expiré</h1>
        <p style={{ marginTop: 16 }}>Ce lien n&apos;est plus valable (il dure 1 heure et ne sert qu&apos;une fois).</p>
        <div className={s.liens}>
          <Link href="/mot-de-passe-oublie" className="btn">
            Refaire une demande
          </Link>
        </div>
      </>
    );
  }
  return (
    <>
      <h1 className={`titre ${s.titre}`}>Nouveau mot de passe</h1>
      <p className={`accroche ${s.accroche}`}>Presque terminé</p>
      <Formulaire
        action={changerMotDePasse}
        bouton="Enregistrer le mot de passe"
        enCours="Enregistrement…"
        champs={[
          { nom: "motDePasse", libelle: "Nouveau mot de passe", type: "password", autocomplete: "new-password", aide: "8 caractères minimum." },
          { nom: "confirmation", libelle: "Confirmez le mot de passe", type: "password", autocomplete: "new-password" },
        ]}
      />
    </>
  );
}

export default function Reinitialiser() {
  return (
    <Suspense fallback={<p>Vérification du lien…</p>}>
      <Contenu />
    </Suspense>
  );
}
