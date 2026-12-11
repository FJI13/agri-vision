import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowsLeftRight, Camera, ClockCounterClockwise, Funnel, X } from "@phosphor-icons/react/dist/ssr";
import { EnTete, PastilleStatut, Vide, cls } from "@/components/ui/ui";
import { lireCultures, lireExploitations, lireHistorique, lireParcelles } from "@/lib/donnees";
import s from "./historique.module.css";

export const metadata: Metadata = { title: "Historique" };

const fmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
const un = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function Contenu({ searchParams }: { searchParams: PageProps<"/historique">["searchParams"] }) {
  const sp = await searchParams;
  const filtres = { q: un(sp.q), exploitation: un(sp.exploitation), parcelle: un(sp.parcelle), culture: un(sp.culture), periode: un(sp.periode), statut: un(sp.statut) };
  const [analyses, exploitations, parcelles, cultures] = await Promise.all([lireHistorique(filtres), lireExploitations(), lireParcelles(), lireCultures()]);
  const actifs = Object.values(filtres).filter(Boolean).length;
  const aComparer = (Array.isArray(sp.c) ? sp.c : sp.c ? [sp.c] : []).slice(0, 2);
  const comparees = aComparer.map((id) => analyses.find((a) => a.id === id)).filter((a) => !!a);
  // Cultures réellement présentes dans les parcelles de l'utilisateur
  const culturesUtilisees = cultures.filter((c) => parcelles.some((p) => p.culture?.id === c.id));

  const selecteur = (nom: keyof typeof filtres, libelle: string, options: { v: string; l: string }[]) => (
    <div className={s.filtre}>
      <label htmlFor={`f-${nom}`}>{libelle}</label>
      <select id={`f-${nom}`} name={nom} defaultValue={filtres[nom] ?? ""}>
        <option value="">Toutes</option>
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.l}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <EnTete
        surTitre={`${analyses.length} analyse${analyses.length > 1 ? "s" : ""}${actifs ? " (filtrées)" : ""}`}
        titre="Historique"
        accroche="Toutes vos observations"
        pousse
      />

      {comparees.length === 2 && (
        <section className={`${cls.carte} ${s.comparaison}`} aria-label="Comparaison de deux analyses">
          <h2 className="titre">Comparaison</h2>
          {[...comparees]
            .sort((a, b) => a.cree_le.localeCompare(b.cree_le))
            .map((a) => (
              <Link key={a.id} href={`/analyses/${a.id}`} className={s.colonneComp} style={{ color: "inherit", textDecoration: "none" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.photo && <img src={a.photo} alt={`Photo du ${fmt.format(new Date(a.cree_le))}`} />}
                <span className={s.date}>{fmt.format(new Date(a.cree_le))}</span>
                <strong>{a.anomalie ?? "Aucune anomalie visible"}</strong>
                <span className={s.parcelle}>{a.parcelle.nom}</span>
                <PastilleStatut statut={a.statut} />
              </Link>
            ))}
          <Link href="/historique" className={`btn btn-contour ${s.fermer}`}>
            <X size={18} weight="bold" aria-hidden /> Fermer la comparaison
          </Link>
        </section>
      )}

      <form className={`${cls.carte} ${s.filtres}`} method="get">
        <div className={`${s.filtre} ${s.recherche}`}>
          <label htmlFor="f-q">Rechercher</label>
          <input id="f-q" name="q" type="search" defaultValue={filtres.q ?? ""} maxLength={60} placeholder="Ex. mildiou, tache, jaunissement…" />
        </div>
        {selecteur("exploitation", "Exploitation", exploitations.map((e) => ({ v: e.id, l: e.nom })))}
        {selecteur("parcelle", "Parcelle", parcelles.map((p) => ({ v: p.id, l: p.nom })))}
        {selecteur("culture", "Culture", culturesUtilisees.map((c) => ({ v: c.id, l: c.nom })))}
        {selecteur("periode", "Période", [
          { v: "7j", l: "7 derniers jours" },
          { v: "30j", l: "30 derniers jours" },
          { v: "90j", l: "3 derniers mois" },
          { v: "1an", l: "12 derniers mois" },
        ])}
        {selecteur("statut", "Statut", [
          { v: "a_verifier", l: "À vérifier" },
          { v: "a_surveiller", l: "À surveiller" },
          { v: "normal", l: "Normal" },
        ])}
        <div className={s.filtresBoutons}>
          <button className="btn">
            <Funnel size={18} weight="bold" aria-hidden /> Filtrer
          </button>
          {actifs > 0 && (
            <Link href="/historique" className="btn btn-contour">
              Tout afficher
            </Link>
          )}
        </div>
      </form>

      {analyses.length === 0 ? (
        <Vide
          icone={<ClockCounterClockwise size={32} weight="duotone" />}
          titre={actifs ? "Aucun résultat" : "Pas encore d'analyse"}
          texte={actifs ? "Aucune analyse ne correspond à ces filtres." : "Vos analyses apparaîtront ici, de la plus récente à la plus ancienne."}
          action={
            <Link href="/analyser" className="btn">
              <Camera size={20} weight="bold" aria-hidden /> Analyser une plante
            </Link>
          }
        />
      ) : (
        <form method="get">
          {/* La comparaison garde les filtres en cours */}
          {Object.entries(filtres).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
          <p className={s.resume}>Cochez deux analyses pour comparer leurs photos côte à côte.</p>
          <div className={s.liste} style={{ marginTop: 12 }}>
            {analyses.map((a, i) => (
              <div key={a.id} className={`${cls.carte} ${s.ligne} ${cls.monte}`} style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                <input type="checkbox" name="c" value={a.id} className={s.case} aria-label={`Comparer l'analyse du ${fmt.format(new Date(a.cree_le))}`} defaultChecked={aComparer.includes(a.id)} />
                <Link href={`/analyses/${a.id}`} className={s.lien}>
                  <span className={s.vignette}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {a.photo && <img src={a.photo} alt="" loading="lazy" />}
                  </span>
                  <span className={s.texte}>
                    <span className={s.date}>{fmt.format(new Date(a.cree_le))}</span>
                    <span className={s.titre}>{a.hors_perimetre ? "Photo sans plante" : (a.anomalie ?? "Aucune anomalie visible")}</span>
                    <span className={s.parcelle}>
                      {a.parcelle.nom}
                      {a.parcelle.culture ? ` · ${a.parcelle.culture}` : ""}
                    </span>
                    {!a.hors_perimetre && <PastilleStatut statut={a.statut} />}
                  </span>
                </Link>
              </div>
            ))}
          </div>
          <div className={s.barreComparer} style={{ marginTop: 16 }}>
            <button className="btn">
              <ArrowsLeftRight size={20} weight="bold" aria-hidden /> Comparer la sélection
            </button>
          </div>
        </form>
      )}
    </>
  );
}

export default function Historique({ searchParams }: PageProps<"/historique">) {
  return (
    <Suspense fallback={<EnTete titre="Historique" accroche="Chargement…" />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}
