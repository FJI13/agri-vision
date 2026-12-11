import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react/dist/ssr";
import { FormulaireAvis } from "@/components/partages/formulaire-avis";
import { VERDICTS } from "@/components/partages/bloc-partages";
import { PastilleStatut } from "@/components/ui/ui";
import { lirePartage } from "@/lib/partages/lecture";
import r from "@/components/analyse/resultat.module.css";
import s from "@/components/partages/partages.module.css";

// Page privée par nature (lien secret) : jamais indexée par les moteurs de recherche
export const metadata: Metadata = { title: "Analyse partagée", robots: { index: false, follow: false } };

const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
const MOTS = { faible: "faible", moyenne: "moyenne", elevee: "élevée" } as Record<string, string>;

async function Contenu({ params }: { params: PageProps<"/partage/[jeton]">["params"] }) {
  const { jeton } = await params;
  const p = await lirePartage(jeton);

  if (!p || !p.actif) {
    return (
      <div className={s.bloc} style={{ textAlign: "center", justifyItems: "center" }}>
        <LinkBreak size={44} weight="duotone" color="var(--vert-naturel)" aria-hidden />
        <h1 className="titre" style={{ fontSize: 34 }}>
          Lien non valable
        </h1>
        <p className={s.intro}>
          {p?.revoque ? "L'agriculteur a coupé l'accès à ce lien." : p ? "Ce lien a expiré (il dure 7 jours)." : "Ce lien n'existe pas."} Demandez-lui un
          nouveau lien si besoin.
        </p>
      </div>
    );
  }

  const a = p.analyse;
  const V = p.avis ? VERDICTS[p.avis.verdict as keyof typeof VERDICTS] : null;
  return (
    <>
      <header style={{ display: "grid", gap: 4 }}>
        <span style={{ fontSize: 14, color: "var(--gris)" }}>
          {a.prenom}
          {a.region ? ` (${a.region})` : ""} vous demande votre avis · {fmt.format(new Date(a.cree_le))}
        </span>
        <h1 className="titre" style={{ fontSize: 40 }}>
          Analyse à vérifier
        </h1>
        <p className="accroche">{[a.parcelle.nom, a.parcelle.culture?.nom].filter(Boolean).join(" · ")}</p>
      </header>

      <div className={r.grille}>
        <div className={r.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {a.photo && <img src={a.photo} alt="Photo de la plante" />}
          {a.zone && (
            <span className={r.zone} style={{ left: `${a.zone.x * 100}%`, top: `${a.zone.y * 100}%`, width: `${a.zone.rayon * 200}%` }} aria-hidden>
              <svg viewBox="0 0 100 100">
                <circle className={r.trace} cx="50" cy="50" r="46" pathLength={200} />
              </svg>
            </span>
          )}
        </div>
        <div className={r.colonne}>
          <div className={r.ligneStatut}>
            <PastilleStatut statut={a.statut} />
            <span className={r.culture}>Estimation de l&apos;IA · confiance {MOTS[a.niveau_confiance ?? "faible"]}</span>
          </div>
          <div className={r.carte}>
            <span className={r.etiquette}>Anomalie estimée par l&apos;IA</span>
            <p className={r.anomalie}>{a.anomalie ?? "Aucune anomalie visible"}</p>
            <span className={r.etiquette}>Observation</span>
            <p className={r.observation}>{a.observation}</p>
          </div>
          {a.conseils.length > 0 && (
            <div className={r.carte}>
              <span className={r.etiquette}>Conseils proposés</span>
              <ul style={{ margin: "8px 0 0", paddingLeft: 20, display: "grid", gap: 6 }}>
                {a.conseils.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
          {a.note_utilisateur && (
            <div className={r.carte}>
              <span className={r.etiquette}>Note de l&apos;agriculteur</span>
              <p className={r.observation}>« {a.note_utilisateur} »</p>
            </div>
          )}
        </div>
      </div>

      <section className={s.bloc}>
        <h2 className={`titre ${s.titre}`}>Votre avis</h2>
        {V ? (
          <div className={s.avis}>
            <span className={s.avisTitre}>
              <CheckCircle size={20} weight="bold" aria-hidden /> Merci, votre avis a bien été transmis à l&apos;agriculteur
            </span>
            <p>
              {V.mot} {p.avis?.texte && <>: « {p.avis.texte} »</>}
            </p>
          </div>
        ) : (
          <FormulaireAvis jeton={jeton} />
        )}
      </section>
    </>
  );
}

export default function PagePartage({ params }: PageProps<"/partage/[jeton]">) {
  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px 64px", display: "grid", gap: 24 }}>
      <Link href="/" aria-label="AGRI VISION">
        <Image src="/logo/logo-horizontal.png" alt="AGRI VISION" width={1225} height={300} style={{ height: 40, width: "auto" }} priority />
      </Link>
      <Suspense fallback={<p>Chargement de l&apos;analyse…</p>}>
        <Contenu params={params} />
      </Suspense>
    </main>
  );
}
