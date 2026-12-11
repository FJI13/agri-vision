"use client";

import { useActionState } from "react";
import { CheckCircle, PaperPlaneTilt, Star } from "@phosphor-icons/react";
import { envoyerRetour } from "@/lib/retours-actions";
import s from "./retours.module.css";

const CHOIX = [
  { v: "oui", l: "Oui" },
  { v: "moyen", l: "Moyen" },
  { v: "non", l: "Non" },
];

/** Formulaire « Donner mon avis » (tests terrain). Gros boutons, peu de texte. */
export function FormulaireRetour() {
  const [etat, envoyer, attente] = useActionState(envoyerRetour, null);
  if (etat?.ok) {
    return (
      <p className={s.merci} role="status">
        <CheckCircle size={28} weight="fill" aria-hidden /> {etat.message}
      </p>
    );
  }
  return (
    <form action={envoyer} className={s.form}>
      <fieldset className={s.groupe}>
        <legend>Votre note pour AGRI VISION</legend>
        <div className={s.etoiles}>
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n} className={s.etoile}>
              <input type="radio" name="note" value={n} required />
              <Star size={34} weight="fill" aria-hidden />
              <span className={s.cache}>{n} sur 5</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={s.groupe}>
        <legend>L&apos;application était-elle facile à utiliser ?</legend>
        <div className={s.choix}>
          {CHOIX.map((c) => (
            <label key={c.v} className={s.pastille}>
              <input type="radio" name="facile" value={c.v} required /> {c.l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={s.groupe}>
        <legend>Les résultats vous ont-ils été utiles ?</legend>
        <div className={s.choix}>
          {CHOIX.map((c) => (
            <label key={c.v} className={s.pastille}>
              <input type="radio" name="utile" value={c.v} /> {c.l}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="texte" className={s.legende}>
        Qu&apos;est-ce qu&apos;on devrait améliorer ? (facultatif)
      </label>
      <textarea id="texte" name="texte" maxLength={1500} rows={4} className={s.texte} placeholder="Ce qui vous a gêné, ce qui manque, une idée…" />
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
