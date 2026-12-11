import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormulaireParcelle, Retour } from "@/components/parcelles/formulaires";
import { EnTete } from "@/components/ui/ui";
import { lireCultures, lireExploitations } from "@/lib/donnees";

export const metadata: Metadata = { title: "Nouvelle parcelle" };

async function Contenu({ searchParams }: { searchParams: PageProps<"/parcelles/nouvelle">["searchParams"] }) {
  const [{ exploitation }, exploitations, cultures] = await Promise.all([searchParams, lireExploitations(), lireCultures()]);
  if (!exploitations.length) redirect("/exploitations/nouvelle");
  const parDefaut = typeof exploitation === "string" && exploitations.some((e) => e.id === exploitation) ? exploitation : undefined;
  return <FormulaireParcelle exploitations={exploitations} cultures={cultures} exploitationParDefaut={parDefaut} />;
}

export default function NouvelleParcelle({ searchParams }: PageProps<"/parcelles/nouvelle">) {
  return (
    <>
      <Retour href="/parcelles" mot="Mes parcelles" />
      <EnTete titre="Nouvelle parcelle" accroche="Un coin de terre à suivre" pousse />
      <Suspense>
        <Contenu searchParams={searchParams} />
      </Suspense>
    </>
  );
}
