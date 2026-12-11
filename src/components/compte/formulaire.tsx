"use client";

import { useActionState, type ReactNode } from "react";
import type { Resultat } from "@/lib/compte/schema";
import s from "./formulaire.module.css";

type Champ = {
  nom: string;
  libelle: string;
  type?: "text" | "email" | "password" | "tel" | "select" | "textarea" | "decimal";
  autocomplete?: string;
  aide?: string;
  options?: { valeur: string; libelle: string }[];
  placeholder?: string;
};

type Props = {
  action: (etat: Resultat | null, f: FormData) => Promise<Resultat>;
  champs: Champ[];
  bouton: string;
  enCours: string;
  cache?: Record<string, string>;
  piege?: boolean;
  apres?: ReactNode;
  /** Valeurs de départ (modification d'un élément existant) */
  defauts?: Record<string, string>;
  /** Pas de bouton pleine largeur (formulaires de l'application) */
  compact?: boolean;
  /** Préfixe des identifiants HTML (obligatoire s'il y a plusieurs formulaires sur la même page) */
  prefixe?: string;
};

/** Formulaire de compte : validation serveur, erreurs par champ, saisie conservée après une erreur. */
export function Formulaire({ action, champs, bouton, enCours, cache, piege, apres, defauts, compact, prefixe = "champ" }: Props) {
  const [etat, envoyer, attente] = useActionState(action, null);
  const valeurs = etat?.valeurs ?? defauts ?? {};

  return (
    <form action={envoyer} className={s.form} noValidate>
      {etat?.message && (
        <p role={etat.ok ? "status" : "alert"} className={`${s.message} ${etat.ok ? s.messageOk : s.messageErreur}`}>
          {etat.message}
        </p>
      )}
      {cache && Object.entries(cache).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {piege && (
        <div className={s.piege} aria-hidden="true">
          <label>
            Site web <input name="site_web" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}
      {champs.map((c) => {
        const erreur = etat?.champs?.[c.nom];
        const id = `${prefixe}-${c.nom}`;
        return (
          <div key={c.nom} className={s.champ}>
            <label htmlFor={id} className={s.label}>
              {c.libelle}
            </label>
            {(() => {
              const commun = {
                id,
                name: c.nom,
                className: `${s.input} ${c.type === "textarea" ? s.zone : ""} ${erreur ? s.inputErreur : ""}`,
                "aria-invalid": !!erreur,
                "aria-describedby": erreur ? `${id}-erreur` : c.aide ? `${id}-aide` : undefined,
              };
              // cle : force la mise à jour de la valeur affichée quand le serveur renvoie la saisie
              const cle = `${c.nom}-${valeurs[c.nom] ?? ""}`;
              if (c.type === "select")
                return (
                  <select key={cle} {...commun} defaultValue={valeurs[c.nom] ?? ""}>
                    <option value="" disabled>
                      Choisir…
                    </option>
                    {c.options?.map((o) => (
                      <option key={o.valeur} value={o.valeur}>
                        {o.libelle}
                      </option>
                    ))}
                  </select>
                );
              if (c.type === "textarea") return <textarea key={cle} {...commun} rows={3} defaultValue={valeurs[c.nom]} placeholder={c.placeholder} />;
              return (
                <input
                  key={cle}
                  {...commun}
                  type={c.type === "decimal" ? "text" : (c.type ?? "text")}
                  inputMode={c.type === "decimal" ? "decimal" : undefined}
                  autoComplete={c.autocomplete}
                  placeholder={c.placeholder}
                  defaultValue={c.type === "password" ? undefined : valeurs[c.nom]}
                />
              );
            })()}
            {erreur ? (
              <span id={`${id}-erreur`} className={s.erreur}>
                {erreur}
              </span>
            ) : (
              c.aide && (
                <span id={`${id}-aide`} className={s.aide}>
                  {c.aide}
                </span>
              )
            )}
          </div>
        );
      })}
      <button type="submit" className={`btn ${compact ? "" : s.envoyer}`} disabled={attente}>
        {attente ? (
          <>
            <span className={s.roue} aria-hidden="true" /> {enCours}
          </>
        ) : (
          bouton
        )}
      </button>
      {apres}
    </form>
  );
}
