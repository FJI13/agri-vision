import type { Metadata } from "next";
import { FormulaireRetour } from "@/components/retours/formulaire-retour";
import { EnTete } from "@/components/ui/ui";

export const metadata: Metadata = { title: "Donner mon avis" };

export default function DonnerMonAvis() {
  return (
    <>
      <EnTete titre="Donner mon avis" accroche="Aidez-nous à faire mieux" pousse />
      <p style={{ margin: 0, maxWidth: 640, color: "var(--gris)" }}>
        AGRI VISION est en phase de test. Vos remarques, même courtes, nous aident beaucoup : ce qui est facile, ce qui gêne,
        ce qui manque.
      </p>
      <FormulaireRetour />
    </>
  );
}
