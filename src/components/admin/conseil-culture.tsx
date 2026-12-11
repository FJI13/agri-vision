"use client";

import { useActionState } from "react";
import { modifierConseilCulture } from "@/lib/admin-actions";

/** Édition du « Bon à savoir » d'une culture (affiché sur les fiches parcelles). */
export function ConseilCulture({ id, nom, texte }: { id: string; nom: string; texte: string }) {
  const [etat, envoyer, attente] = useActionState(modifierConseilCulture, null);
  return (
    <details style={{ border: "1px solid var(--bordure)", borderRadius: 12, padding: "10px 12px" }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>{nom}</summary>
      <form action={envoyer} style={{ display: "grid", gap: 8, marginTop: 10 }}>
        <input type="hidden" name="id" value={id} />
        <label htmlFor={`conseil-${id}`} style={{ fontSize: 14, color: "var(--gris)" }}>
          Conseil « Bon à savoir » affiché aux agriculteurs (1 200 caractères maximum)
        </label>
        <textarea
          id={`conseil-${id}`}
          name="informations"
          defaultValue={texte}
          maxLength={1200}
          rows={4}
          style={{ width: "100%", padding: 10, border: "1.5px solid var(--bordure)", borderRadius: 10, fontSize: 15, resize: "vertical" }}
        />
        <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap" }}>
          {etat?.message && (
            <span role="status" style={{ fontSize: 14, fontWeight: 600, color: etat.ok ? "var(--normal-texte)" : "var(--erreur)" }}>
              {etat.message}
            </span>
          )}
          <button className="btn btn-contour" disabled={attente}>
            {attente ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </details>
  );
}
