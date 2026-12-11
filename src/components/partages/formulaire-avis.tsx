"use client";

import { useActionState } from "react";
import { CheckCircle, PaperPlaneTilt } from "@phosphor-icons/react";
import { donnerAvis } from "@/lib/partages/actions";
import s from "./partages.module.css";

/** Formulaire du conseiller (sans compte) : un verdict, son nom, un commentaire. */
export function FormulaireAvis({ jeton }: { jeton: string }) {
  const [etat, envoyer, attente] = useActionState(donnerAvis, null);
  if (etat?.ok) {
    return (
      <p className={s.ok} role="status" style={{ fontSize: 17 }}>
        <CheckCircle size={24} weight="fill" aria-hidden /> {etat.message}
      </p>
    );
  }
  return (
    <form action={envoyer} className={s.form}>
      <input type="hidden" name="jeton" value={jeton} />
      <div className={s.piege} aria-hidden="true">
        <input name="site_web" tabIndex={-1} autoComplete="off" />
      </div>
      <fieldset className={s.verdicts}>
        <legend>Votre avis sur cette analyse</legend>
        <label className={s.verdict}>
          <input type="radio" name="verdict" value="confirme" required /> Je confirme l&apos;analyse
        </label>
        <label className={s.verdict}>
          <input type="radio" name="verdict" value="a_corriger" /> L&apos;analyse est à corriger
        </label>
        <label className={s.verdict}>
          <input type="radio" name="verdict" value="inconclusif" /> Impossible à dire sur cette photo
        </label>
      </fieldset>
      <label htmlFor="nom" className={s.label}>
        Votre nom et fonction
      </label>
      <input id="nom" name="nom" required maxLength={80} placeholder="Ex. Konan Yao, technicien agricole" className={s.champ} />
      <label htmlFor="texte" className={s.label}>
        Votre commentaire (diagnostic, conseils)
      </label>
      <textarea id="texte" name="texte" maxLength={1500} className={s.texte} placeholder="Facultatif mais très utile à l'agriculteur" />
      {etat?.message && (
        <p className={s.erreur} role="alert">
          {etat.message}
        </p>
      )}
      <button className="btn" disabled={attente}>
        <PaperPlaneTilt size={20} weight="bold" aria-hidden /> {attente ? "Envoi…" : "Envoyer mon avis"}
      </button>
    </form>
  );
}
