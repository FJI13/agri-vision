import { Suspense } from "react";
import type { Metadata } from "next";
import { Bell, CalendarCheck, CheckCircle, Checks, ShieldCheck, Trash, UserCircleCheck, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { EnTete, Vide, cls } from "@/components/ui/ui";
import { ilYA, session } from "@/lib/donnees";
import { ouvrirNotification, supprimerLues, toutMarquerLu } from "@/lib/notifications-actions";
import s from "@/components/notifications/notifications.module.css";

export const metadata: Metadata = { title: "Notifications" };

const ICONES = { analyse_terminee: CheckCircle, a_verifier: WarningCircle, avis_conseiller: UserCircleCheck, rappel_suivi: CalendarCheck, compte: ShieldCheck } as const;

async function Contenu() {
  const { sb, userId } = await session();
  const { data } = await sb
    .from("notifications")
    .select("id, type, titre, contenu, lu, cree_le")
    .eq("user_id", userId)
    .order("cree_le", { ascending: false })
    .limit(100);
  const liste = data ?? [];
  const nonLues = liste.filter((n) => !n.lu).length;

  return (
    <>
      <EnTete
        surTitre={nonLues ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est lu"}
        titre="Notifications"
        accroche="Ce qui demande votre attention"
        pousse
        action={
          liste.length > 0 && (
            <div className={s.actions}>
              {nonLues > 0 && (
                <form action={toutMarquerLu}>
                  <button className="btn btn-contour">
                    <Checks size={20} weight="bold" aria-hidden /> Tout marquer comme lu
                  </button>
                </form>
              )}
              {liste.length > nonLues && (
                <form action={supprimerLues}>
                  <button className="btn btn-contour">
                    <Trash size={20} weight="bold" aria-hidden /> Effacer les lues
                  </button>
                </form>
              )}
            </div>
          )
        }
      />
      {liste.length === 0 ? (
        <Vide
          icone={<Bell size={32} weight="duotone" />}
          titre="Aucune notification"
          texte="Vous serez prévenu ici quand une observation est à vérifier, quand un conseiller répond, ou quand il est temps de reprendre une photo."
        />
      ) : (
        <ul className={s.liste}>
          {liste.map((n, i) => {
            const Icone = ICONES[n.type as keyof typeof ICONES] ?? Bell;
            return (
              <li key={n.id} className={cls.monte} style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                <form action={ouvrirNotification}>
                  <input type="hidden" name="id" value={n.id} />
                  <button className={`${s.notif} ${n.lu ? s.lue : s.nonLue}`}>
                    <span className={`${s.pastille} ${s[`t_${n.type}` as keyof typeof s] ?? ""}`}>
                      <Icone size={22} weight="bold" aria-hidden />
                    </span>
                    <span className={s.texte}>
                      <strong>{n.titre}</strong>
                      {n.contenu && <span>{n.contenu}</span>}
                      <span className={s.date}>
                        {ilYA(n.cree_le)}
                        {n.lu ? "" : " · non lue"}
                      </span>
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function Notifications() {
  return (
    <Suspense fallback={<EnTete titre="Notifications" accroche="Chargement…" />}>
      <Contenu />
    </Suspense>
  );
}
