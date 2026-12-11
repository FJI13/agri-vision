import { CheckCircle, Question, UserCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/server";
import { revoquerPartage } from "@/lib/partages/actions";
import { Partager } from "./partager";
import s from "./partages.module.css";

const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
export const VERDICTS = {
  confirme: { mot: "Le conseiller confirme l'analyse", Icone: CheckCircle },
  a_corriger: { mot: "Le conseiller corrige l'analyse", Icone: WarningCircle },
  inconclusif: { mot: "Le conseiller ne peut pas conclure", Icone: Question },
} as const;

/** Bloc « Faire vérifier par un conseiller » de la page résultat : création de lien, liens existants, avis reçus. */
export async function BlocPartages({ analyseId, resume }: { analyseId: string; resume: string }) {
  const sb = await createClient();
  const { data: partages } = await sb
    .from("partages")
    .select("id, destinataire, expire_le, revoque, avis_verdict, avis_nom, avis_texte, avis_le, cree_le")
    .eq("analyse_id", analyseId)
    .order("cree_le", { ascending: false });
  const maintenant = Date.now();

  return (
    <section className={s.bloc} aria-labelledby="titre-partage">
      <h2 id="titre-partage" className={`titre ${s.titre}`}>
        Faire vérifier par un conseiller
      </h2>
      <p className={s.intro}>
        Envoyez cette analyse à un technicien agricole : il voit la photo et le résultat, sans créer de compte, et vous donne son avis
        ici. Vous gardez le contrôle : le lien expire après 7 jours et vous pouvez le couper à tout moment.
      </p>
      <Partager analyseId={analyseId} resume={resume} />

      {!!partages?.length && (
        <ul className={s.liste}>
          {partages.map((p) => {
            const expire = new Date(p.expire_le).getTime() < maintenant;
            const etat = p.avis_verdict ? "Avis reçu" : p.revoque ? "Lien coupé" : expire ? "Expiré" : "En attente de l'avis";
            const V = p.avis_verdict ? VERDICTS[p.avis_verdict as keyof typeof VERDICTS] : null;
            return (
              <li key={p.id} className={s.partage}>
                <div className={s.partageTete}>
                  <span>
                    <UserCircle size={18} weight="bold" aria-hidden style={{ verticalAlign: "-3px" }} /> {p.destinataire || "Conseiller"} ·{" "}
                    {fmt.format(new Date(p.cree_le))}
                  </span>
                  <span className={`${s.etat} ${p.revoque || expire ? s.etatFini : ""}`}>{etat}</span>
                </div>
                {V && (
                  <div className={`${s.avis} ${s[`avis_${p.avis_verdict}` as keyof typeof s] ?? ""}`}>
                    <span className={s.avisTitre}>
                      <V.Icone size={20} weight="bold" aria-hidden /> {V.mot}
                    </span>
                    {p.avis_texte && <p>« {p.avis_texte} »</p>}
                    <span style={{ fontSize: 13, color: "var(--gris)" }}>
                      {p.avis_nom} · {fmt.format(new Date(p.avis_le!))}
                    </span>
                  </div>
                )}
                {!p.revoque && !expire && !p.avis_verdict && (
                  <form action={revoquerPartage}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className={s.revoquer}>Couper l&apos;accès à ce lien</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
