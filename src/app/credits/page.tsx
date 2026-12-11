import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export const metadata: Metadata = { title: "Crédits" };

// Informations relevées sur Wikimedia Commons le 2026-11-11 (auteur, licence, page source)
const PHOTOS = [
  {
    fichier: "/exemples/photo-tomate-tache.jpg",
    sujet: "Feuille de tomate atteinte de mildiou (accueil, démonstration)",
    auteur: "Dwight Sipler (Stow, MA, États-Unis)",
    licence: "CC BY 2.0",
    lienLicence: "https://creativecommons.org/licenses/by/2.0/",
    source: "https://commons.wikimedia.org/wiki/File:Late_blight_on_tomato_leaf_(7871756748).jpg",
  },
  {
    fichier: "/exemples/photo-cacao.jpg",
    sujet: "Cacaoyer avec cabosses",
    auteur: "Otuo-Akyampong Boakye",
    licence: "CC BY-SA 4.0",
    lienLicence: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Cocoa_tree_with_pods_2.jpg",
  },
  {
    fichier: "/exemples/photo-manioc.jpg",
    sujet: "Pied de manioc",
    auteur: "Picho Ceballos",
    licence: "CC0 (domaine public)",
    lienLicence: "https://creativecommons.org/publicdomain/zero/1.0/",
    source: "https://commons.wikimedia.org/wiki/File:Whole_cassava_plant.jpg",
  },
  {
    fichier: "/exemples/photo-cafe.jpg",
    sujet: "Feuilles de caféier",
    auteur: "Forest et Kim Starr",
    licence: "CC BY 3.0 US",
    lienLicence: "https://creativecommons.org/licenses/by/3.0/us/",
    source: "https://commons.wikimedia.org/wiki/File:Starr-090618-1070-Coffea_arabica-leaves-Hana_Hwy-Maui_(24597910769).jpg",
  },
];

const carte = { background: "var(--blanc)", border: "1px solid var(--bordure)", borderRadius: 14, padding: 16 } as const;

export default function Credits() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "32px 16px 64px", display: "grid", gap: 24 }}>
      <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, textDecoration: "none" }}>
        <ArrowLeft size={22} weight="bold" aria-hidden /> Accueil
      </Link>
      <header style={{ display: "grid", gap: 4 }}>
        <h1 className="titre" style={{ fontSize: 44 }}>
          Crédits
        </h1>
        <p className="accroche">Merci à leurs auteurs</p>
      </header>

      <section style={{ display: "grid", gap: 12 }}>
        <h2 className="titre" style={{ fontSize: 28 }}>
          Photos
        </h2>
        <p style={{ margin: 0, color: "var(--gris)" }}>
          Les photos d&apos;exemple proviennent de Wikimedia Commons et sont utilisées selon leur licence. Elles n&apos;ont pas été
          modifiées, sauf leur taille.
        </p>
        {PHOTOS.map((p) => (
          <div key={p.fichier} style={{ ...carte, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <Image src={p.fichier} alt={p.sujet} width={120} height={90} style={{ borderRadius: 10, objectFit: "cover", width: 120, height: 90 }} />
            <div style={{ flex: "1 1 260px", display: "grid", gap: 2 }}>
              <strong>{p.sujet}</strong>
              <span>Auteur : {p.auteur}</span>
              <span>
                Licence :{" "}
                <a href={p.lienLicence} target="_blank" rel="noopener noreferrer">
                  {p.licence}
                </a>{" "}
                ·{" "}
                <a href={p.source} target="_blank" rel="noopener noreferrer">
                  page source
                </a>
              </span>
            </div>
          </div>
        ))}
      </section>

      <section style={{ ...carte, display: "grid", gap: 6 }}>
        <h2 className="titre" style={{ fontSize: 28 }}>
          Polices et icônes
        </h2>
        <span>Polices Bangers, Cormorant SC, Great Vibes et Pinyon Script : licence SIL Open Font License 1.1.</span>
        <span>Icônes Phosphor Icons : licence MIT.</span>
      </section>

      <section style={{ ...carte, display: "grid", gap: 6 }}>
        <h2 className="titre" style={{ fontSize: 28 }}>
          Intelligence artificielle
        </h2>
        <span>
          Les analyses sont réalisées par des modèles de vision accessibles via GroqCloud et OpenRouter. Les photos envoyées servent
          uniquement à l&apos;analyse demandée. Chaque résultat est une estimation qui ne remplace pas l&apos;avis d&apos;un agronome.
        </span>
      </section>
    </main>
  );
}
