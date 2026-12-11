import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Barn, Camera, Info, Leaf, PencilSimple, Plant, Ruler } from "@phosphor-icons/react/dist/ssr";
import { Retour } from "@/components/parcelles/formulaires";
import { EnTete, PastilleStatut, Vide, cls } from "@/components/ui/ui";
import { dateCourte, hectares, lireParcelle } from "@/lib/donnees";
import s from "./detail.module.css";

export const metadata: Metadata = { title: "Parcelle" };

/** Cercle de la zone repérée (x, y, rayon en fraction de l'image), posé sur la photo à ses vraies proportions. */
function Zone({ zone }: { zone: { x: number; y: number; rayon: number } | null }) {
  if (!zone) return null;
  return (
    <span className={s.zone} style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%`, width: `${zone.rayon * 200}%` }} role="img" aria-label="Zone repérée par l'analyse">
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className={s.trace} cx="50" cy="50" r="46" pathLength={200} />
      </svg>
    </span>
  );
}

async function Contenu({ params }: { params: PageProps<"/parcelles/[id]">["params"] }) {
  const { id } = await params;
  const p = /^[0-9a-f-]{36}$/.test(id) ? await lireParcelle(id) : null;
  if (!p) notFound();
  const derniere = p.chronologie.at(-1);
  const sousTitre = [p.culture?.nom, hectares(p.surface_ha)].filter(Boolean).join(" · ");

  return (
    <>
      <EnTete surTitre={sousTitre || p.exploitation.nom} titre={p.nom} accroche="Son évolution, photo après photo" pousse />

      <div className={s.haut}>
        <div className={`${cls.carte} ${s.photoCarte} ${cls.monte}`} style={{ "--i": 1 } as React.CSSProperties}>
          <div className={s.photoTete}>
            <h3>{derniere ? `Photo du ${dateCourte(derniere.cree_le)}` : "Aucune photo pour l'instant"}</h3>
            <PastilleStatut statut={derniere?.statut} />
          </div>
          <div className={s.cadre}>
            {derniere?.photo ? (
              <span className={s.photoVraie}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={derniere.photo} alt={`Dernière photo de ${p.nom}`} />
                <Zone zone={derniere.zone} />
              </span>
            ) : (
              <Leaf size={44} aria-hidden />
            )}
          </div>
          {derniere?.anomalie && <p style={{ margin: 0, fontWeight: 600 }}>{derniere.anomalie}</p>}
        </div>

        <div className={s.colonne}>
          <div className={`${cls.carte} ${s.fiche} ${cls.monte}`} style={{ "--i": 2 } as React.CSSProperties}>
            {[
              { Icone: Plant, mot: "Culture", val: p.culture?.nom ?? "Non précisée" },
              { Icone: Ruler, mot: "Surface", val: hectares(p.surface_ha) ?? "Non précisée" },
              { Icone: Camera, mot: "Analyses", val: String(p.chronologie.length) },
              { Icone: Barn, mot: "Exploitation", val: p.exploitation.nom },
            ].map(({ Icone, mot, val }) => (
              <div key={mot} className={s.ligne}>
                <span className={s.ligneIcone}>
                  <Icone size={20} weight="bold" aria-hidden />
                </span>
                <span className={s.etiquette}>{mot}</span>
                <strong>{val}</strong>
              </div>
            ))}
          </div>
          <div className={`${s.boutons} ${cls.monte}`} style={{ "--i": 3 } as React.CSSProperties}>
            <Link href={`/analyser?parcelle=${p.id}`} className="btn">
              <Camera size={20} weight="bold" aria-hidden /> Analyser cette parcelle
            </Link>
            <Link href={`/parcelles/${p.id}/modifier`} className="btn btn-contour">
              <PencilSimple size={20} weight="bold" aria-hidden /> Modifier
            </Link>
          </div>
          {p.culture?.informations && (
            <div className={`${cls.carte} ${s.conseil} ${cls.monte}`} style={{ "--i": 4 } as React.CSSProperties}>
              <span className={s.etiquette} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <Info size={18} weight="bold" aria-hidden /> Bon à savoir · {p.culture.nom}
              </span>
              <p>{p.culture.informations}</p>
            </div>
          )}
        </div>
      </div>

      <section className={s.frise}>
        <h2 className="titre">Évolution</h2>
        {p.chronologie.length ? (
          <div className={s.piste}>
            {p.chronologie.map((a, i) => (
              <Link key={a.id} href={`/analyses/${a.id}`} className={s.point} style={{ "--i": i } as React.CSSProperties}>
                <span className={s.pointPhoto}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.photo ? <img src={a.photo} alt={`Photo du ${dateCourte(a.cree_le)}`} loading="lazy" /> : <Leaf size={28} aria-hidden />}
                </span>
                <span className={s.date}>{dateCourte(a.cree_le)}</span>
                <PastilleStatut statut={a.statut} />
              </Link>
            ))}
          </div>
        ) : (
          <Vide
            icone={<Camera size={32} weight="duotone" />}
            titre="Pas encore d'analyse"
            texte="Photographiez une feuille de cette parcelle : chaque analyse s'ajoute ici pour suivre l'évolution dans le temps."
            action={
              <Link href={`/analyser?parcelle=${p.id}`} className="btn">
                <Camera size={20} weight="bold" aria-hidden /> Première analyse
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}

export default function DetailParcelle({ params }: PageProps<"/parcelles/[id]">) {
  return (
    <>
      <Retour href="/parcelles" mot="Mes parcelles" />
      <Suspense fallback={<EnTete titre="Parcelle" accroche="Chargement…" />}>
        <Contenu params={params} />
      </Suspense>
    </>
  );
}
