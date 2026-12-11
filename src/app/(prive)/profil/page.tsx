import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChatCircleText, SignOut } from "@phosphor-icons/react/dist/ssr";
import { Formulaire } from "@/components/compte/formulaire";
import { EnTete, cls } from "@/components/ui/ui";
import { changerMotDePasseConnecte, deconnecter, modifierProfil, supprimerCompte } from "@/lib/compte/actions";
import { REGIONS } from "@/lib/compte/schema";
import { lireProfil } from "@/lib/donnees";
import p from "@/app/(prive)/parcelles/parcelles.module.css";

export const metadata: Metadata = { title: "Mon profil" };

const titreCarte = { margin: "0 0 16px", fontSize: 24 } as const;

async function Contenu() {
  const profil = await lireProfil();
  const tel = profil.telephone.replace(/^\+225/, "");
  return (
    <>
      <EnTete surTitre={profil.role === "admin" ? "Administrateur" : "Agriculteur"} titre="Mon profil" accroche="Vos informations" pousse />

      <section className={`${cls.carte} ${p.formulaire} ${cls.monte}`} style={{ "--i": 1 } as React.CSSProperties}>
        <h2 className="titre" style={titreCarte}>
          Mes informations
        </h2>
        <Formulaire
          action={modifierProfil}
          compact
          defauts={{ nom: profil.nom, telephone: tel ? tel.replace(/(\d{2})(?=\d)/g, "$1 ") : "", region: profil.region }}
          bouton="Enregistrer"
          enCours="Enregistrement…"
          champs={[
            { nom: "nom", libelle: "Nom et prénom", autocomplete: "name" },
            { nom: "telephone", libelle: "Téléphone", type: "tel", autocomplete: "tel-national", placeholder: "07 00 00 00 00", aide: "Facultatif. Numéro ivoirien à 10 chiffres." },
            { nom: "region", libelle: "Région", type: "select", options: REGIONS.map((r) => ({ valeur: r, libelle: r })) },
          ]}
        />
      </section>

      <section className={`${cls.carte} ${p.formulaire} ${cls.monte}`} style={{ "--i": 2 } as React.CSSProperties}>
        <h2 className="titre" style={titreCarte}>
          Mot de passe
        </h2>
        <Formulaire
          action={changerMotDePasseConnecte}
          compact
          prefixe="mdp"
          bouton="Changer le mot de passe"
          enCours="Enregistrement…"
          champs={[
            { nom: "actuel", libelle: "Mot de passe actuel", type: "password", autocomplete: "current-password" },
            { nom: "motDePasse", libelle: "Nouveau mot de passe", type: "password", autocomplete: "new-password", aide: "8 caractères minimum." },
            { nom: "confirmation", libelle: "Confirmez le nouveau mot de passe", type: "password", autocomplete: "new-password" },
          ]}
        />
      </section>

      <details className={`${cls.carte} ${p.formulaire}`} style={{ borderColor: "var(--verifier-fond)" }}>
        <summary style={{ cursor: "pointer", fontWeight: 700, color: "var(--erreur)" }}>Supprimer mon compte</summary>
        <p style={{ color: "var(--gris)", fontSize: 15 }}>
          Toutes vos exploitations, parcelles, analyses et photos seront effacées définitivement. Cette action est irréversible.
        </p>
        <Formulaire
          action={supprimerCompte}
          compact
          prefixe="suppr"
          bouton="Supprimer définitivement mon compte"
          enCours="Suppression…"
          champs={[
            { nom: "confirmation", libelle: "Tapez SUPPRIMER pour confirmer", autocomplete: "off" },
            { nom: "actuel", libelle: "Votre mot de passe", type: "password", autocomplete: "current-password" },
          ]}
        />
      </details>

      <Link href="/donner-mon-avis" className="btn btn-contour" style={{ justifySelf: "start" }}>
        <ChatCircleText size={20} weight="bold" aria-hidden /> Donner mon avis sur l&apos;application
      </Link>

      <form action={deconnecter}>
        <button className="btn btn-contour">
          <SignOut size={20} weight="bold" aria-hidden /> Se déconnecter
        </button>
      </form>
    </>
  );
}

export default function Profil() {
  return (
    <Suspense fallback={<EnTete titre="Mon profil" accroche="Chargement…" />}>
      <Contenu />
    </Suspense>
  );
}
