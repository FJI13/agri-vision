import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CaretRight, Leaf, Plant, Ruler } from "@phosphor-icons/react/dist/ssr";
import { PastilleStatut, cls } from "@/components/ui/ui";
import { hectares, ilYA, type ParcelleVue } from "@/lib/donnees";
import s from "./parcelles.module.css";

/** Carte d'une parcelle : photo de la dernière analyse, culture, surface, statut. */
export function CarteParcelle({ p, i = 0 }: { p: ParcelleVue; i?: number }) {
  return (
    <Link href={`/parcelles/${p.id}`} className={`${s.carte} ${cls.monte}`} style={{ "--i": i } as React.CSSProperties}>
      <span className={s.photo}>
        {p.derniere?.photo ? (
          // Lien signé temporaire vers une photo privée : pas d'optimisation next/image
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.derniere.photo} alt={`Dernière photo de ${p.nom}`} loading="lazy" />
        ) : (
          <Leaf size={30} aria-hidden />
        )}
      </span>
      <span className={s.texte}>
        <span className={s.ligneNom}>
          <span className={s.nom}>{p.nom}</span>
          <CaretRight size={20} weight="bold" className={s.chevron} aria-hidden />
        </span>
        <span className={s.infos}>
          {p.culture && (
            <span>
              <Plant size={16} weight="bold" aria-hidden /> {p.culture.nom}
            </span>
          )}
          {p.surface_ha != null && (
            <span>
              <Ruler size={16} weight="bold" aria-hidden /> {hectares(p.surface_ha)}
            </span>
          )}
        </span>
        {p.tendance && (
          <span className={`${s.tendance} ${s[p.tendance]}`}>
            {p.tendance === "amelioration" ? (
              <ArrowUpRight size={15} weight="bold" aria-hidden />
            ) : p.tendance === "aggravation" ? (
              <ArrowDownRight size={15} weight="bold" aria-hidden />
            ) : (
              <ArrowRight size={15} weight="bold" aria-hidden />
            )}
            {p.tendance === "amelioration" ? "En amélioration" : p.tendance === "aggravation" ? "En aggravation" : "Stable"}
          </span>
        )}
        <span className={s.quand}>{p.derniere ? `Analysée ${ilYA(p.derniere.cree_le)}` : p.exploitation.nom}</span>
        <PastilleStatut statut={p.derniere?.statut} />
      </span>
    </Link>
  );
}
