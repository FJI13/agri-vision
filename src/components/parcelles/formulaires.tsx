import Link from "next/link";
import { ArrowLeft, Trash } from "@phosphor-icons/react/dist/ssr";
import { Formulaire } from "@/components/compte/formulaire";
import { cls } from "@/components/ui/ui";
import { enregistrerExploitation, enregistrerParcelle, supprimerExploitation, supprimerParcelle } from "@/lib/parcelles/actions";
import s from "@/app/(prive)/parcelles/parcelles.module.css";

export function Retour({ href, mot }: { href: string; mot: string }) {
  return (
    <Link href={href} className={s.retour}>
      <ArrowLeft size={22} weight="bold" aria-hidden /> {mot}
    </Link>
  );
}

const enTexte = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

type Exploitation = { id: string; nom: string; localisation: string | null; surface_ha: number | null; description: string | null };

export function FormulaireExploitation({ e, suite }: { e?: Exploitation; suite?: string }) {
  return (
    <div className={`${cls.carte} ${s.formulaire} ${cls.monte}`}>
      <Formulaire
        action={enregistrerExploitation}
        compact
        cache={{ ...(e ? { id: e.id } : {}), ...(suite ? { suite } : {}) }}
        defauts={e ? { nom: e.nom, localisation: e.localisation ?? "", surface_ha: enTexte(e.surface_ha), description: e.description ?? "" } : undefined}
        bouton={e ? "Enregistrer les modifications" : "Créer l'exploitation"}
        enCours="Enregistrement…"
        champs={[
          { nom: "nom", libelle: "Nom de l'exploitation", placeholder: "Ex. Ferme Kouassi" },
          { nom: "localisation", libelle: "Localisation", placeholder: "Ex. Bouaké, village de Konankankro", aide: "Ville, village ou repère : pour vous retrouver." },
          { nom: "surface_ha", libelle: "Surface totale (hectares)", type: "decimal", placeholder: "Ex. 7,5", aide: "Facultatif. Une estimation suffit." },
          { nom: "description", libelle: "Description", type: "textarea", placeholder: "Facultatif" },
        ]}
      />
    </div>
  );
}

type Parcelle = {
  id: string;
  nom: string;
  exploitation_id: string;
  culture_id: string | null;
  surface_ha: number | null;
  description: string | null;
};

export function FormulaireParcelle({
  parcelle,
  exploitations,
  cultures,
  exploitationParDefaut,
}: {
  parcelle?: Parcelle;
  exploitations: { id: string; nom: string }[];
  cultures: { id: string; nom: string }[];
  exploitationParDefaut?: string;
}) {
  const choixExploitation = parcelle?.exploitation_id ?? exploitationParDefaut ?? (exploitations.length === 1 ? exploitations[0].id : "");
  return (
    <div className={`${cls.carte} ${s.formulaire} ${cls.monte}`}>
      <Formulaire
        action={enregistrerParcelle}
        compact
        cache={parcelle ? { id: parcelle.id } : undefined}
        defauts={{
          nom: parcelle?.nom ?? "",
          exploitation_id: choixExploitation,
          culture_id: parcelle?.culture_id ?? "",
          surface_ha: enTexte(parcelle?.surface_ha),
          description: parcelle?.description ?? "",
        }}
        bouton={parcelle ? "Enregistrer les modifications" : "Créer la parcelle"}
        enCours="Enregistrement…"
        champs={[
          { nom: "nom", libelle: "Nom de la parcelle", placeholder: "Ex. Parcelle Nord, Bas-fond…" },
          { nom: "exploitation_id", libelle: "Exploitation", type: "select", options: exploitations.map((e) => ({ valeur: e.id, libelle: e.nom })) },
          { nom: "culture_id", libelle: "Culture", type: "select", options: cultures.map((c) => ({ valeur: c.id, libelle: c.nom })) },
          { nom: "surface_ha", libelle: "Surface (hectares)", type: "decimal", placeholder: "Ex. 1,5", aide: "Facultatif." },
          { nom: "description", libelle: "Notes", type: "textarea", placeholder: "Facultatif : variété, date de plantation…" },
        ]}
      />
    </div>
  );
}

export function Suppression({ id, quoi, texte }: { id: string; quoi: "exploitation" | "parcelle"; texte: string }) {
  return (
    <details className={`${cls.carte} ${s.danger}`}>
      <summary className={`btn ${s.boutonDanger}`}>
        <Trash size={20} weight="bold" aria-hidden /> Supprimer {quoi === "exploitation" ? "l'exploitation" : "la parcelle"}
      </summary>
      <form action={quoi === "exploitation" ? supprimerExploitation : supprimerParcelle} className={s.confirmer}>
        <input type="hidden" name="id" value={id} />
        <p>{texte} Cette action est définitive.</p>
        <button className={`btn ${s.boutonDangerPlein}`}>Oui, supprimer définitivement</button>
      </form>
    </details>
  );
}
