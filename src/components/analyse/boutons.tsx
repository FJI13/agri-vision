"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowCounterClockwise, FloppyDisk } from "@phosphor-icons/react";
import { annoterAnalyse, reessayerAnalyse } from "@/lib/analyses/actions";
import s from "./resultat.module.css";

/** Relance une analyse en échec (même photo). */
export function Reessayer({ id }: { id: string }) {
  const router = useRouter();
  const [attente, setAttente] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className={s.reessai}>
      <button
        className="btn"
        disabled={attente}
        onClick={async () => {
          setAttente(true);
          setMessage("");
          const r = await reessayerAnalyse(id);
          if (r.ok) router.replace(`/analyses/${r.id}`);
          else {
            setMessage(r.message);
            setAttente(false);
          }
        }}
      >
        <ArrowCounterClockwise size={20} weight="bold" aria-hidden /> {attente ? "Analyse en cours…" : "Réessayer l'analyse"}
      </button>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}

/** Note personnelle de l'agriculteur (ex. « taches apparues après la pluie »). */
export function Note({ id, note }: { id: string; note: string | null }) {
  const [etat, envoyer, attente] = useActionState(annoterAnalyse, null);
  return (
    <form action={envoyer} className={s.note}>
      <input type="hidden" name="id" value={id} />
      <label htmlFor="note" className={s.etiquette}>
        Ma note
      </label>
      <textarea id="note" name="note" defaultValue={note ?? ""} maxLength={1000} rows={3} placeholder="Ce que vous avez remarqué : météo, traitement, évolution…" />
      <div className={s.noteBas}>
        {etat?.message && <span role="status" className={etat.ok ? s.ok : s.ko}>{etat.message}</span>}
        <button className="btn btn-contour" disabled={attente}>
          <FloppyDisk size={18} weight="bold" aria-hidden /> {attente ? "Enregistrement…" : "Enregistrer la note"}
        </button>
      </div>
    </form>
  );
}
