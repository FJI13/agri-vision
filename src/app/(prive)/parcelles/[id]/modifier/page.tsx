import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormulaireParcelle, Retour, Suppression } from "@/components/parcelles/formulaires";
import { EnTete } from "@/components/ui/ui";
import { lireCultures, lireExploitations, lireParcelle } from "@/lib/donnees";

export const metadata: Metadata = { title: "Modifier la parcelle" };

async function Contenu({ params }: { params: PageProps<"/parcelles/[id]/modifier">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [parcelle, exploitations, cultures] = await Promise.all([lireParcelle(id), lireExploitations(), lireCultures()]);
  if (!parcelle) notFound();
  return (
    <>
      <Retour href={`/parcelles/${id}`} mot={parcelle.nom} />
      <EnTete surTitre="Parcelle" titre={parcelle.nom} accroche="Mettre à jour les informations" />
      <FormulaireParcelle parcelle={parcelle} exploitations={exploitations} cultures={cultures} />
      <Suppression
        id={parcelle.id}
        quoi="parcelle"
        texte={`Supprimer la parcelle efface aussi ses ${parcelle.chronologie.length} analyse(s) et leurs photos.`}
      />
    </>
  );
}

export default function ModifierParcelle({ params }: PageProps<"/parcelles/[id]/modifier">) {
  return (
    <Suspense fallback={<EnTete titre="Parcelle" accroche="Chargement…" />}>
      <Contenu params={params} />
    </Suspense>
  );
}
