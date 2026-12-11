import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, CheckCircle, Info, MapTrifold, Plant, Trash, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { Note, Reessayer } from "@/components/analyse/boutons";
import { BlocPartages } from "@/components/partages/bloc-partages";
import { Retour } from "@/components/parcelles/formulaires";
import { EnTete, PastilleStatut, Vide, cls } from "@/components/ui/ui";
import { supprimerAnalyse } from "@/lib/analyses/actions";
import { lireAnalyse } from "@/lib/donnees";
import s from "@/components/analyse/resultat.module.css";
import d from "@/app/(prive)/parcelles/parcelles.module.css";

export const metadata: Metadata = { title: "Résultat de l'analyse" };
export const maxDuration = 60; // « Réessayer » relance l'IA depuis cette page

const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
const NIVEAUX = ["faible", "moyenne", "elevee"] as const;
const MOTS = { faible: "faible", moyenne: "moyenne", elevee: "élevée" };

async function Contenu({ params }: { params: PageProps<"/analyses/[id]">["params"] }) {
  const { id } = await params;
  const a = /^[0-9a-f-]{36}$/.test(id) ? await lireAnalyse(id) : null;
  if (!a) notFound();
  const surTitre = [a.parcelle.nom, a.parcelle.culture?.nom, fmt.format(new Date(a.cree_le))].filter(Boolean).join(" · ");
  const retour = <Retour href={`/parcelles/${a.parcelle.id}`} mot={a.parcelle.nom} />;

  if (a.etat !== "terminee") {
    return (
      <>
        {retour}
        <EnTete surTitre={surTitre} titre="Analyse non terminée" accroche="On réessaie ?" />
        <Vide
          icone={<WarningCircle size={34} weight="duotone" />}
          titre={a.etat === "echec" ? "Service indisponible" : "Analyse en cours"}
          texte={
            a.etat === "echec"
              ? "Le service d'analyse n'a pas répondu à temps. Votre photo est gardée : relancez l'analyse."
              : "Cette analyse n'est pas encore terminée. Patientez quelques secondes puis relancez si besoin."
          }
          action={<Reessayer id={a.id} />}
        />
      </>
    );
  }

  const niveau = (a.niveau_confiance ?? "faible") as (typeof NIVEAUX)[number];
  const remplissage = Math.max(0.08, Number(a.confiance ?? 0));
  const aVerifier = a.statut === "a_verifier" || a.hors_perimetre;
  const zone = a.zone;

  return (
    <>
      {retour}
      <EnTete surTitre={surTitre} titre="Résultat de l'analyse" accroche={a.hors_perimetre ? "Essayons une autre photo" : "Cultivez mieux, chaque jour"} pousse />

      <div className={s.grille}>
        <div className={s.photoColle}>
          <div className={s.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.photo && <img src={a.photo} alt="Photo analysée" />}
            {zone && (
              <span
                className={s.zone}
                style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%`, width: `${zone.rayon * 200}%` }}
                role="img"
                aria-label="Zone repérée par l'analyse"
              >
                <svg viewBox="0 0 100 100" aria-hidden>
                  <circle className={s.trace} cx="50" cy="50" r="46" pathLength={200} />
                </svg>
              </span>
            )}
          </div>
          {zone && <p className={s.legende}>Cercle : zone approximative repérée par l&apos;analyse.</p>}
        </div>

        <div className={s.colonne}>
          <div className={s.ligneStatut}>
            {!a.hors_perimetre && (
              <span className={s.rebond}>
                <PastilleStatut statut={a.statut} />
              </span>
            )}
            {a.culture_estimee && (
              <span className={s.culture}>
                <Plant size={18} weight="bold" aria-hidden /> {a.culture_estimee}
              </span>
            )}
          </div>

          {a.hors_perimetre ? (
            <div className={s.carte}>
              <span className={s.etiquette}>Ce que l&apos;analyse a vu</span>
              <p className={s.observation}>{a.observation}</p>
            </div>
          ) : (
            <div className={`${s.carte} ${niveau === "faible" ? s.faible : ""} ${cls.monte}`} style={{ "--i": 3 } as React.CSSProperties}>
              <span className={s.etiquette}>Anomalie estimée</span>
              <p className={s.anomalie}>{a.anomalie ?? "Aucune anomalie visible"}</p>
              <span className={s.etiquette}>Confiance · {MOTS[niveau]}</span>
              <div className={s.jauge} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(remplissage * 100)} aria-label={`Confiance ${MOTS[niveau]}`}>
                <span className={s.jaugeRemplie} style={{ width: `${remplissage * 100}%` }} />
              </div>
              <div className={s.reperes}>
                {NIVEAUX.map((n) => (
                  <span key={n} className={n === niveau ? s.repereActif : ""}>
                    {MOTS[n]}
                  </span>
                ))}
              </div>
            </div>
          )}

          {!a.hors_perimetre && a.observation && (
            <div className={`${s.carte} ${cls.monte}`} style={{ "--i": 5 } as React.CSSProperties}>
              <span className={s.etiquette}>Observation</span>
              <p className={s.observation}>{a.observation}</p>
            </div>
          )}

          {a.conseils.length > 0 && (
            <div className={`${s.carte} ${cls.monte}`} style={{ "--i": 7 } as React.CSSProperties}>
              <span className={s.etiquette}>Conseils</span>
              <ul className={s.conseils}>
                {a.conseils.map((c, i) => (
                  <li key={i} style={{ "--i": i } as React.CSSProperties}>
                    <CheckCircle size={20} weight="bold" aria-hidden /> {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className={`${s.estimation} ${aVerifier ? s.estimationForte : ""}`}>
            {aVerifier ? <WarningCircle size={22} weight="bold" aria-hidden /> : <Info size={22} weight="bold" aria-hidden />}
            <span>
              {a.hors_perimetre ? (
                <>Photographiez une feuille ou une partie de la plante, de près et en pleine lumière.</>
              ) : aVerifier ? (
                <>
                  <strong>Faites vérifier par un spécialiste.</strong> La confiance est faible ou la photo peu nette : demandez l&apos;avis d&apos;un
                  technicien agricole avant d&apos;agir.
                </>
              ) : (
                <>
                  <strong>Estimation</strong> : faites vérifier par un spécialiste si nécessaire.
                </>
              )}
            </span>
          </p>

          {a.hors_perimetre ? (
            <span className={s.culture}>Cette photo n&apos;est pas comptée dans le suivi de {a.parcelle.nom}.</span>
          ) : (
            <span className={s.enregistree}>
              <CheckCircle size={18} weight="fill" aria-hidden /> Enregistrée dans l&apos;historique de {a.parcelle.nom}
            </span>
          )}
          <div className={s.boutons}>
            <Link href={`/analyser?parcelle=${a.parcelle.id}`} className="btn">
              <Camera size={20} weight="bold" aria-hidden /> Nouvelle analyse
            </Link>
            <Link href={`/parcelles/${a.parcelle.id}`} className="btn btn-contour">
              <MapTrifold size={20} weight="bold" aria-hidden /> Voir l&apos;évolution
            </Link>
          </div>

          {!a.hors_perimetre && (
            <BlocPartages
              analyseId={a.id}
              resume={[a.parcelle.culture?.nom ?? a.culture_estimee, a.anomalie ?? "aucune anomalie visible"].filter(Boolean).join(", ")}
            />
          )}

          <div className={s.carte}>
            <Note id={a.id} note={a.note_utilisateur} />
          </div>

          <details className={`${cls.carte} ${d.danger}`}>
            <summary className={`btn ${d.boutonDanger}`}>
              <Trash size={20} weight="bold" aria-hidden /> Supprimer l&apos;analyse
            </summary>
            <form action={supprimerAnalyse} className={d.confirmer}>
              <input type="hidden" name="id" value={a.id} />
              <p>L&apos;analyse et sa photo seront effacées définitivement.</p>
              <button className={`btn ${d.boutonDangerPlein}`}>Oui, supprimer</button>
            </form>
          </details>
          {a.modele && <span className={s.technique}>Analyse réalisée en {((a.duree_ms ?? 0) / 1000).toFixed(1)} s</span>}
        </div>
      </div>
    </>
  );
}

export default function Resultat({ params }: PageProps<"/analyses/[id]">) {
  return (
    <Suspense fallback={<EnTete titre="Résultat de l'analyse" accroche="Chargement…" />}>
      <Contenu params={params} />
    </Suspense>
  );
}
