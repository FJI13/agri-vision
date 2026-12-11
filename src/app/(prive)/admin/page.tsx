import { Suspense } from "react";
import type { Metadata } from "next";
import { EnTete, cls } from "@/components/ui/ui";
import { Compteur } from "@/components/ui/compteur";
import { basculerCulture, basculerFonction, changerRole } from "@/lib/admin-actions";
import { PastilleStatut } from "@/components/ui/ui";
import { ConseilCulture } from "@/components/admin/conseil-culture";
import { lireTableauAdmin } from "@/lib/admin";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Abidjan" });
const fmtHeure = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
const MOTS_STATUT: Record<string, string> = { normal: "Normal", a_surveiller: "À surveiller", a_verifier: "À vérifier" };

function Barres({ donnees, classes }: { donnees: Record<string, number>; classes?: boolean }) {
  const lignes = Object.entries(donnees).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...lignes.map(([, n]) => n));
  if (!lignes.length) return <p className={s.vide}>Pas encore de données sur 30 jours.</p>;
  return (
    <div className={s.barres}>
      {lignes.map(([k, n]) => (
        <div key={k} className={`${s.barre} ${classes ? (s[k as keyof typeof s] ?? "") : ""}`}>
          <span title={k}>{MOTS_STATUT[k] ?? k.replace(/:free$/, "")}</span>
          <span className={s.piste}>
            <span className={s.rempli} style={{ display: "block", width: `${(n / max) * 100}%` }} />
          </span>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  );
}

async function Contenu() {
  const t = await lireTableauAdmin();
  const tuiles = [
    { mot: "Utilisateurs", v: t.stats.utilisateurs },
    { mot: "Exploitations", v: t.stats.exploitations },
    { mot: "Parcelles", v: t.stats.parcelles },
    { mot: "Analyses (30 j)", v: t.stats.analyses30j },
    { mot: "Échecs IA (30 j)", v: t.stats.echecs30j, alerte: t.stats.echecs30j > 0 },
    { mot: "Durée moyenne (s)", v: t.stats.dureeMoyenne, dec: 1 },
  ];
  return (
    <>
      <EnTete surTitre="Supervision de la plateforme" titre="Administration" accroche="Tout en un coup d'œil" pousse />

      <div className={s.tuiles}>
        {tuiles.map((x, i) => (
          <div key={x.mot} className={`${cls.carte} ${s.tuile} ${x.alerte ? s.tuileAlerte : ""} ${cls.monte}`} style={{ "--i": i } as React.CSSProperties}>
            <span className={s.chiffre}>
              <Compteur valeur={x.v} decimales={x.dec} />
            </span>
            <span className={s.libelle}>{x.mot}</span>
          </div>
        ))}
      </div>

      <section className={`${cls.carte} ${s.section}`}>
        <h2 className="titre">Fonctionnalités</h2>
        <p className={s.vide}>En cas d&apos;incident (IA en panne, abus…), suspendez une fonction : les utilisateurs voient votre message au lieu d&apos;une erreur.</p>
        <div className={s.cultures}>
          {t.reglages.map((r) => (
            <form key={r.cle} action={basculerFonction} className={`${s.fonction} ${r.actif ? "" : s.inactive}`}>
              <input type="hidden" name="cle" value={r.cle} />
              <input type="hidden" name="actif" value={r.actif ? "1" : "0"} />
              <div className={s.fonctionTete}>
                <strong>{r.nom}</strong>
                <button className={s.interrupteur}>{r.actif ? "Active · suspendre" : "Suspendue · réactiver"}</button>
              </div>
              {r.actif && (
                <input name="message" maxLength={200} placeholder="Message affiché pendant la suspension (facultatif)" className={s.message} aria-label={`Message de suspension : ${r.nom}`} />
              )}
              {!r.actif && r.message && <span className={s.petit}>Message affiché : « {r.message} »</span>}
            </form>
          ))}
        </div>
      </section>

      <div className={s.deux}>
        <section className={`${cls.carte} ${s.section}`}>
          <h2 className="titre">Résultats (30 j)</h2>
          <Barres donnees={t.statuts} classes />
        </section>
        <section className={`${cls.carte} ${s.section}`}>
          <h2 className="titre">Modèles utilisés</h2>
          <Barres donnees={t.modeles} />
        </section>
      </div>

      <section className={`${cls.carte} ${s.section}`}>
        <h2 className="titre">Utilisateurs</h2>
        <div className={s.defile}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Nom</th>
                <th>E-mail</th>
                <th>Région</th>
                <th>Parcelles</th>
                <th>Analyses 30 j</th>
                <th>Inscrit le</th>
                <th>Dernière connexion</th>
                <th>Rôle</th>
              </tr>
            </thead>
            <tbody>
              {t.utilisateurs.map((u) => (
                <tr key={u.user_id}>
                  <td>
                    {u.nom} {u.role === "admin" && <span className={s.role}>admin</span>}
                  </td>
                  <td className={s.petit}>{u.email}</td>
                  <td>{u.region ?? "—"}</td>
                  <td>{u.nbParcelles}</td>
                  <td>{u.nbAnalyses30j}</td>
                  <td className={s.petit}>{fmt.format(new Date(u.cree_le))}</td>
                  <td className={s.petit}>{u.derniere ? fmtHeure.format(new Date(u.derniere)) : "—"}</td>
                  <td>
                    {u.user_id === t.moi ? (
                      <span className={s.petit}>vous</span>
                    ) : (
                      <form action={changerRole}>
                        <input type="hidden" name="user_id" value={u.user_id} />
                        <input type="hidden" name="role" value={u.role === "admin" ? "agriculteur" : "admin"} />
                        <button className={s.lienRole}>{u.role === "admin" ? "Retirer admin" : "Rendre admin"}</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${cls.carte} ${s.section}`}>
        <h2 className="titre">Avis des testeurs</h2>
        {t.retours.length ? (
          <>
            <p className={s.vide}>
              {t.retours.length} avis · note moyenne <strong>{t.noteMoyenne} / 5</strong> · facile pour{" "}
              {Math.round((t.retours.filter((r) => r.facile === "oui").length / t.retours.length) * 100)} %
            </p>
            <div className={s.defile}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Auteur</th>
                    <th>Note</th>
                    <th>Facile</th>
                    <th>Utile</th>
                    <th>Commentaire</th>
                  </tr>
                </thead>
                <tbody>
                  {t.retours.map((r) => (
                    <tr key={r.id}>
                      <td className={s.petit}>{fmtHeure.format(new Date(r.cree_le))}</td>
                      <td>{r.auteur}</td>
                      <td>{"★".repeat(r.note)}{"☆".repeat(5 - r.note)}</td>
                      <td>{r.facile}</td>
                      <td>{r.utile ?? "—"}</td>
                      <td>{r.texte ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className={s.vide}>Aucun avis pour l&apos;instant. Les testeurs donnent leur avis depuis leur profil ou le tableau de bord (« Donner mon avis »).</p>
        )}
      </section>

      <section className={`${cls.carte} ${s.section}`}>
        <h2 className="titre">Dernières analyses</h2>
        {t.analysesRecentes.length ? (
          <div className={s.analyses}>
            {t.analysesRecentes.map((a) => (
              <div key={a.id} className={s.analyse}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.photo ? <img src={a.photo} alt="" loading="lazy" /> : <span />}
                <div>
                  <strong>{a.hors_perimetre ? "Photo sans plante" : (a.anomalie ?? "Aucune anomalie visible")}</strong>
                  <span className={s.petit}>
                    {a.agriculteur} · {a.parcelle}
                    {a.culture ? ` · ${a.culture}` : ""} · {fmtHeure.format(new Date(a.cree_le))}
                  </span>
                  {!a.hors_perimetre && <PastilleStatut statut={a.statut as "normal" | "a_surveiller" | "a_verifier" | null} />}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={s.vide}>Aucune analyse pour l&apos;instant.</p>
        )}
      </section>

      <div className={s.deux}>
        <section className={`${cls.carte} ${s.section}`}>
          <h2 className="titre">Cultures</h2>
          <p className={s.vide}>Une culture désactivée n&apos;est plus proposée pour les nouvelles parcelles.</p>
          <div className={s.cultures}>
            {t.cultures.map((c) => (
              <form key={c.id} action={basculerCulture} className={`${s.culture} ${c.active ? "" : s.inactive}`}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="active" value={c.active ? "1" : "0"} />
                <span>
                  {c.nom} <span className={s.petit}>· {c.nbParcelles} parcelle(s)</span>
                </span>
                {c.id !== "autre" && <button className={s.interrupteur}>{c.active ? "Active" : "Désactivée"}</button>}
              </form>
            ))}
          </div>
        </section>
        <section className={`${cls.carte} ${s.section}`}>
          <h2 className="titre">Conseils par culture</h2>
          <p className={s.vide}>Le texte « Bon à savoir » affiché sur la fiche de chaque parcelle.</p>
          <div style={{ display: "grid", gap: 8 }}>
            {t.cultures.map((c) => (
              <ConseilCulture key={c.id} id={c.id} nom={c.nom} texte={c.informations} />
            ))}
          </div>
        </section>
        <section className={`${cls.carte} ${s.section}`}>
          <h2 className="titre">Échecs de l&apos;IA</h2>
          {t.echecs.length ? (
            <table className={s.table}>
              <tbody>
                {t.echecs.map((e) => (
                  <tr key={e.id}>
                    <td className={s.petit}>{fmtHeure.format(new Date(e.cree_le))}</td>
                    <td>{e.erreur ?? "Erreur inconnue"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={s.vide}>Aucun échec sur les 30 derniers jours.</p>
          )}
        </section>
      </div>
    </>
  );
}

export default function Admin() {
  return (
    <Suspense fallback={<EnTete titre="Administration" accroche="Chargement…" />}>
      <Contenu />
    </Suspense>
  );
}
