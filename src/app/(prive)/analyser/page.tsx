import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapTrifold, Plus, Wrench } from "@phosphor-icons/react/dist/ssr";
import { Analyseur } from "@/components/analyse/analyseur";
import { EnTete, Vide } from "@/components/ui/ui";
import { lireParcelles, session } from "@/lib/donnees";
import { fonctionSuspendue } from "@/lib/reglages";

export const metadata: Metadata = { title: "Analyser une plante" };
// L'IA peut prendre jusqu'à ~50 s (cascade de modèles gratuits) : on laisse 60 s à l'action serveur
export const maxDuration = 60;

async function Contenu({ searchParams }: { searchParams: PageProps<"/analyser">["searchParams"] }) {
  const [{ parcelle }, parcelles, { userId }] = await Promise.all([searchParams, lireParcelles(), session()]);
  const suspendue = await fonctionSuspendue("analyses");
  if (suspendue) {
    return <Vide icone={<Wrench size={34} weight="duotone" />} titre="Maintenance" texte={suspendue} />;
  }
  if (!parcelles.length) {
    return (
      <Vide
        icone={<MapTrifold size={34} weight="duotone" />}
        titre="Aucune parcelle"
        texte="Chaque analyse est rattachée à une parcelle, pour suivre son évolution. Créez d'abord votre parcelle."
        action={
          <Link href="/parcelles/nouvelle" className="btn">
            <Plus size={20} weight="bold" aria-hidden /> Ajouter une parcelle
          </Link>
        }
      />
    );
  }
  const liste = parcelles.map((p) => ({ id: p.id, nom: p.nom, culture: p.culture?.nom ?? null, exploitation: p.exploitation.nom }));
  const parDefaut = typeof parcelle === "string" && liste.some((p) => p.id === parcelle) ? parcelle : undefined;
  return <Analyseur parcelles={liste} parDefaut={parDefaut} userId={userId} />;
}

export default function Analyser({ searchParams }: PageProps<"/analyser">) {
  return (
    <>
      <EnTete titre="Analyser une plante" accroche="Une photo, un conseil" pousse />
      <Suspense>
        <Contenu searchParams={searchParams} />
      </Suspense>
    </>
  );
}
