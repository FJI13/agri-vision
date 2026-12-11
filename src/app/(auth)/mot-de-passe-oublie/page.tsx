import type { Metadata } from "next";
import Link from "next/link";
import { Formulaire } from "@/components/compte/formulaire";
import { demanderReinitialisation } from "@/lib/compte/actions";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOublie() {
  return (
    <>
      <h1 className={`titre ${s.titre}`}>Mot de passe oublié</h1>
      <p className={`accroche ${s.accroche}`}>On vous envoie un lien</p>
      <Formulaire
        action={demanderReinitialisation}
        bouton="Recevoir le lien"
        enCours="Envoi…"
        champs={[{ nom: "email", libelle: "Adresse e-mail du compte", type: "email", autocomplete: "email" }]}
        apres={
          <div className={s.liens}>
            <Link href="/connexion">Retour à la connexion</Link>
          </div>
        }
      />
    </>
  );
}
