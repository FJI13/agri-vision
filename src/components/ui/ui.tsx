import type { ReactNode } from "react";
import { CheckCircle, Eye, Leaf, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import type { Statut } from "@/lib/donnees";
import s from "./ui.module.css";

const STATUTS = {
  normal: { mot: "Normal", Icone: CheckCircle },
  a_surveiller: { mot: "À surveiller", Icone: Eye },
  a_verifier: { mot: "À vérifier", Icone: WarningCircle },
} as const;

/** Pastille de statut d'une analyse : icône + mot, jamais la couleur seule. */
export function PastilleStatut({ statut }: { statut: Statut | null | undefined }) {
  if (!statut) {
    return (
      <span className={`${s.statut} ${s.aucun}`}>
        <Leaf size={15} weight="bold" aria-hidden /> Pas encore analysée
      </span>
    );
  }
  const { mot, Icone } = STATUTS[statut];
  return (
    <span className={`${s.statut} ${s[statut]}`}>
      <Icone size={15} weight="bold" aria-hidden /> {mot}
    </span>
  );
}

/** Petite pousse qui grandit à côté des titres (SVG animé en CSS). */
export function Pousse() {
  return (
    <svg className={s.pousse} viewBox="0 0 34 44" aria-hidden="true">
      <path className={s.tige} d="M17 42 C17 32 17 24 17 16" />
      <path className={`${s.feuille} ${s.f1}`} d="M17 24 C9 24 4 18 4 11 C11 11 17 16 17 24 Z" />
      <path className={`${s.feuille} ${s.f2}`} d="M17 18 C17 10 22 4 30 4 C30 12 25 18 17 18 Z" />
    </svg>
  );
}

type Tete = { surTitre?: ReactNode; titre: string; accroche?: string; action?: ReactNode; pousse?: boolean };

/** En-tête de page : sur-titre, titre Bangers, accroche Great Vibes, action à droite. */
export function EnTete({ surTitre, titre, accroche, action, pousse }: Tete) {
  return (
    <div className={s.teteLigne}>
      <header className={`${s.tete} ${s.monte}`}>
        {surTitre && <div className={s.surTitre}>{surTitre}</div>}
        <div className={s.titreTitre}>
          <h1 className={`titre ${s.h1}`}>{titre}</h1>
          {pousse && <Pousse />}
        </div>
        {accroche && <p className={`accroche ${s.accroche}`}>{accroche}</p>}
      </header>
      {action}
    </div>
  );
}

export function Vide({ icone, titre, texte, action }: { icone: ReactNode; titre: string; texte: string; action?: ReactNode }) {
  return (
    <div className={`${s.carte} ${s.vide} ${s.monte}`}>
      <span className={s.videIcone}>{icone}</span>
      <h2 className="titre">{titre}</h2>
      <p>{texte}</p>
      {action}
    </div>
  );
}

export const cls = s;
