import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, ChatCircleText, MapTrifold, Plant, Ruler, Warning } from "@phosphor-icons/react/dist/ssr";
import { CarteParcelle } from "@/components/parcelles/carte-parcelle";
import { Compteur } from "@/components/ui/compteur";
import { EnTete, cls } from "@/components/ui/ui";
import { lireExploitations, lireParcelles, lireProfil } from "@/lib/donnees";
import p from "@/components/parcelles/parcelles.module.css";
import s from "./tableau.module.css";

export const metadata: Metadata = { title: "Tableau de bord" };

const ordreStatut = { a_verifier: 0, a_surveiller: 1, normal: 2 } as const;

async function Contenu() {
  const [profil, exploitations, parcelles] = await Promise.all([lireProfil(), lireExploitations(), lireParcelles()]);
  const prenom = profil.nom.split(" ")[0];
  const nbAnalyses = parcelles.reduce((t, x) => t + x.nbAnalyses, 0);
  const alertes = parcelles.filter((x) => x.derniere?.statut && x.derniere.statut !== "normal");
  const ha = parcelles.reduce((t, x) => t + (x.surface_ha ?? 0), 0);
  // À suivre : d'abord les alertes, puis les parcelles jamais analysées, puis les plus anciennes analyses
  const aSuivre = [...parcelles]
    .sort((a, b) => {
      const sa = a.derniere?.statut ? ordreStatut[a.derniere.statut] : 1.5;
      const sb = b.derniere?.statut ? ordreStatut[b.derniere.statut] : 1.5;
      return sa - sb || (a.derniere?.cree_le ?? "").localeCompare(b.derniere?.cree_le ?? "");
    })
    .slice(0, 4);

  const analyser = (classe: string) => (
    <Link href="/analyser" className={`btn ${classe}`}>
      <Camera size={22} weight="bold" aria-hidden /> Analyser une plante
    </Link>
  );

  // Compte tout neuf : un parcours guidé en 3 étapes
  if (!parcelles.length) {
    const aExploitation = exploitations.length > 0;
    return (
      <>
        <EnTete surTitre={`Bonjour ${prenom}`} titre="Bienvenue" accroche="Commençons ensemble" pousse />
        <ol className={s.etapes}>
          <li className={`${cls.carte} ${s.etape} ${aExploitation ? s.etapeFaite : ""} ${cls.monte}`} style={{ "--i": 1 } as React.CSSProperties}>
            <span className={s.etapeNum}>1</span>
            <div>
              <h3>Enregistrez votre exploitation</h3>
              <p>{aExploitation ? `C'est fait : ${exploitations[0].nom}.` : "Son nom et sa localisation, en 30 secondes."}</p>
              {!aExploitation && (
                <Link href="/exploitations/nouvelle" className="btn">
                  Créer mon exploitation
                </Link>
              )}
            </div>
          </li>
          <li className={`${cls.carte} ${s.etape} ${cls.monte}`} style={{ "--i": 2 } as React.CSSProperties}>
            <span className={s.etapeNum}>2</span>
            <div>
              <h3>Ajoutez une parcelle et sa culture</h3>
              <p>Cacao, manioc, tomate… chaque parcelle garde son propre historique.</p>
              {aExploitation && (
                <Link href="/parcelles/nouvelle" className="btn">
                  Ajouter une parcelle
                </Link>
              )}
            </div>
          </li>
          <li className={`${cls.carte} ${s.etape} ${cls.monte}`} style={{ "--i": 3 } as React.CSSProperties}>
            <span className={s.etapeNum}>3</span>
            <div>
              <h3>Photographiez une plante</h3>
              <p>Une feuille, de près, en pleine lumière. L&apos;analyse prend quelques secondes.</p>
            </div>
          </li>
        </ol>
      </>
    );
  }

  const tuiles = [
    { href: "/parcelles", Icone: MapTrifold, valeur: parcelles.length, mot: parcelles.length > 1 ? "Parcelles" : "Parcelle" },
    { href: "/historique", Icone: Camera, valeur: nbAnalyses, mot: nbAnalyses > 1 ? "Analyses" : "Analyse" },
    { href: "/historique", Icone: Warning, valeur: alertes.length, mot: alertes.length > 1 ? "Alertes" : "Alerte", alerte: alertes.length > 0 },
    { href: "/parcelles", Icone: Ruler, valeur: ha, mot: "Hectares suivis", decimales: 1, cache: true },
  ];

  return (
    <>
      <EnTete surTitre={`Bonjour ${prenom}`} titre="Mon exploitation" accroche="Surveillez, analysez, cultivez mieux" pousse action={analyser(s.analyserOrdi)} />

      <div className={s.tuiles}>
        {tuiles.map((t, i) => (
          <Link
            key={t.mot}
            href={t.href}
            className={`${s.tuile} ${t.alerte ? s.tuileAlerte : ""} ${t.cache ? s.hectares : ""} ${cls.monte}`}
            style={{ "--i": i + 1 } as React.CSSProperties}
          >
            <span className={s.tuileIcone}>
              <t.Icone size={22} weight="bold" aria-hidden />
            </span>
            <span className={s.chiffre}>
              <Compteur valeur={t.valeur} decimales={t.decimales} />
            </span>
            <span className={s.libelle}>{t.mot}</span>
          </Link>
        ))}
      </div>

      {analyser(s.analyserMobile)}

      <div className={s.bas}>
        <section className={s.section}>
          <div className={s.sectionTete}>
            <h2 className="titre">À suivre</h2>
            <Link href="/parcelles">
              Toutes les parcelles <ArrowRight size={18} weight="bold" aria-hidden />
            </Link>
          </div>
          <div className={p.grille}>
            {aSuivre.map((x, i) => (
              <CarteParcelle key={x.id} p={x} i={i + 5} />
            ))}
          </div>
        </section>
        <aside className={`${s.citation} citation ${cls.monte}`} style={{ "--i": 8 } as React.CSSProperties}>
          <span>
            <Plant size={28} weight="duotone" color="var(--vert-naturel)" aria-hidden style={{ margin: "0 auto 8px", display: "block" }} />
            « Qui observe sa terre récolte mieux »
          </span>
        </aside>
      </div>
      <div>
        <Link href="/donner-mon-avis" className="btn btn-contour">
          <ChatCircleText size={20} weight="bold" aria-hidden /> Donner mon avis sur l&apos;application
        </Link>
      </div>
    </>
  );
}

export default function TableauDeBord() {
  return (
    <Suspense fallback={<EnTete titre="Mon exploitation" accroche="Chargement…" />}>
      <Contenu />
    </Suspense>
  );
}
