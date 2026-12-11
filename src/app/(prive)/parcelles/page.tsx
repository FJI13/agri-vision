import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Barn, MapPin, PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { CarteParcelle } from "@/components/parcelles/carte-parcelle";
import { EnTete, Vide, cls } from "@/components/ui/ui";
import { hectares, lireExploitations, lireParcelles } from "@/lib/donnees";
import p from "@/components/parcelles/parcelles.module.css";
import s from "./parcelles.module.css";

export const metadata: Metadata = { title: "Mes parcelles" };

async function Contenu() {
  const [exploitations, parcelles] = await Promise.all([lireExploitations(), lireParcelles()]);
  const ha = parcelles.reduce((t, x) => t + (x.surface_ha ?? 0), 0);

  if (!exploitations.length) {
    return (
      <>
        <EnTete titre="Mes parcelles" accroche="Tout commence par la terre" pousse />
        <Vide
          icone={<Barn size={34} weight="duotone" />}
          titre="Aucune exploitation"
          texte="Enregistrez d'abord votre exploitation (son nom et où elle se trouve), puis ajoutez-y vos parcelles."
          action={
            <Link href="/exploitations/nouvelle" className="btn">
              <Plus size={20} weight="bold" aria-hidden /> Créer mon exploitation
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <EnTete
        surTitre={`${parcelles.length} parcelle${parcelles.length > 1 ? "s" : ""}${ha ? ` · ${hectares(ha)}` : ""}`}
        titre="Mes parcelles"
        accroche="Chaque parcelle, son histoire"
        pousse
        action={
          <div className={s.actions}>
            <Link href="/exploitations/nouvelle" className="btn btn-contour">
              <Barn size={20} weight="bold" aria-hidden /> Exploitation
            </Link>
            <Link href="/parcelles/nouvelle" className="btn">
              <Plus size={20} weight="bold" aria-hidden /> Ajouter une parcelle
            </Link>
          </div>
        }
      />
      {exploitations.map((e, n) => {
        const siennes = parcelles.filter((x) => x.exploitation.id === e.id);
        return (
          <section key={e.id} className={s.groupe}>
            <div className={`${s.groupeTete} ${cls.monte}`} style={{ "--i": n } as React.CSSProperties}>
              <div>
                <h2 className={s.groupeNom}>
                  <Barn size={22} weight="bold" aria-hidden /> {e.nom}
                </h2>
                {e.localisation && (
                  <p className={s.lieu}>
                    <MapPin size={16} weight="bold" aria-hidden /> {e.localisation}
                  </p>
                )}
              </div>
              <Link href={`/exploitations/${e.id}`} className={s.modifier} aria-label={`Modifier ${e.nom}`}>
                <PencilSimple size={18} weight="bold" aria-hidden /> Modifier
              </Link>
            </div>
            {siennes.length ? (
              <div className={`${p.grille} ${p.grille3}`}>
                {siennes.map((x, i) => (
                  <CarteParcelle key={x.id} p={x} i={i + 1} />
                ))}
              </div>
            ) : (
              <Link href={`/parcelles/nouvelle?exploitation=${e.id}`} className={`${s.ajout} ${cls.monte}`}>
                <Plus size={22} weight="bold" aria-hidden /> Ajouter la première parcelle de {e.nom}
              </Link>
            )}
          </section>
        );
      })}
    </>
  );
}

export default function Parcelles() {
  return (
    <Suspense fallback={<EnTete titre="Mes parcelles" accroche="Chargement…" />}>
      <Contenu />
    </Suspense>
  );
}
