import Link from "next/link";
import { Bell } from "@phosphor-icons/react/dist/ssr";
import { session } from "@/lib/donnees";
import s from "./notifications.module.css";

/** Cloche avec le nombre de notifications non lues (variante « rond » pour l'en-tête mobile, « ligne » pour la barre latérale). */
export async function Cloche({ variante }: { variante: "rond" | "ligne" }) {
  const { sb, userId } = await session();
  const { count } = await sb.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("lu", false);
  const n = count ?? 0;
  const libelle = n ? `Notifications : ${n} non lue${n > 1 ? "s" : ""}` : "Notifications";
  return (
    <Link href="/notifications" className={variante === "rond" ? s.rond : s.ligne} aria-label={libelle}>
      <span className={`${s.icone} ${n ? s.sonne : ""}`}>
        <Bell size={22} weight={n ? "fill" : "bold"} aria-hidden />
        {n > 0 && <span className={s.badge}>{n > 9 ? "9+" : n}</span>}
      </span>
      {variante === "ligne" && <span>Notifications</span>}
    </Link>
  );
}

/** Version sans données (pendant le chargement). */
export function ClocheVide({ variante }: { variante: "rond" | "ligne" }) {
  return (
    <Link href="/notifications" className={variante === "rond" ? s.rond : s.ligne} aria-label="Notifications">
      <span className={s.icone}>
        <Bell size={22} weight="bold" aria-hidden />
      </span>
      {variante === "ligne" && <span>Notifications</span>}
    </Link>
  );
}
