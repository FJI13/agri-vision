"use client";

import { useActionState, useState } from "react";
import { Copy, Check, LinkSimple, WhatsappLogo } from "@phosphor-icons/react";
import { creerPartage } from "@/lib/partages/actions";
import s from "./partages.module.css";

/** Création d'un lien de partage + envoi par WhatsApp ou copie. */
export function Partager({ analyseId, resume }: { analyseId: string; resume: string }) {
  const [etat, envoyer, attente] = useActionState(creerPartage, null);
  const [copie, setCopie] = useState(false);
  const message = etat?.lien ? `Bonjour, pouvez-vous vérifier cette analyse de ma plante (${resume}) ? Voici le lien : ${etat.lien}` : "";

  if (etat?.ok && etat.lien) {
    return (
      <div className={s.lienPret}>
        <p className={s.ok}>
          <Check size={18} weight="bold" aria-hidden /> Lien créé, valable 7 jours.
        </p>
        <div className={s.lienBoite}>
          <LinkSimple size={18} weight="bold" aria-hidden />
          <input readOnly value={etat.lien} aria-label="Lien de partage" onFocus={(e) => e.target.select()} />
        </div>
        <div className={s.boutons}>
          <a className={`btn ${s.whatsapp}`} href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <WhatsappLogo size={22} weight="fill" aria-hidden /> Envoyer par WhatsApp
          </a>
          <button
            type="button"
            className="btn btn-contour"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(etat.lien!);
                setCopie(true);
                setTimeout(() => setCopie(false), 2000);
              } catch {
                /* le champ reste sélectionnable à la main */
              }
            }}
          >
            {copie ? <Check size={20} weight="bold" aria-hidden /> : <Copy size={20} weight="bold" aria-hidden />} {copie ? "Copié" : "Copier le lien"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={envoyer} className={s.form}>
      <input type="hidden" name="analyse" value={analyseId} />
      <label htmlFor="destinataire" className={s.label}>
        Nom du conseiller (facultatif)
      </label>
      <input id="destinataire" name="destinataire" maxLength={80} placeholder="Ex. M. Konan, technicien ANADER" className={s.champ} />
      {etat?.message && !etat.ok && (
        <p className={s.erreur} role="alert">
          {etat.message}
        </p>
      )}
      <button className="btn" disabled={attente}>
        <LinkSimple size={20} weight="bold" aria-hidden /> {attente ? "Création du lien…" : "Créer un lien de partage"}
      </button>
    </form>
  );
}
