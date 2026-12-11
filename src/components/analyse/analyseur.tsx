"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowCounterClockwise, Camera, Check, Images, MapPin, Sparkle, WarningCircle } from "@phosphor-icons/react";
import { lancerAnalyse } from "@/lib/analyses/actions";
import { createBrowserSupabase } from "@/lib/supabase/navigateur";
import s from "./analyseur.module.css";

type Parcelle = { id: string; nom: string; culture: string | null; exploitation: string };
type Phase = "choix" | "envoi" | "analyse" | "fin" | "erreur";

const COTE_MAX = 1600; // pixels : assez pour l'IA, léger pour les réseaux mobiles
const ETAPES = ["Photo reçue", "Lecture de la feuille", "Préparation des conseils"];

/** Réduit la photo, vérifie une qualité minimale (taille, luminosité) et renvoie un JPEG. */
async function preparerPhoto(f: File): Promise<{ blob: Blob; apercu: string } | { erreur: string }> {
  if (!f.type.startsWith("image/")) return { erreur: "Ce fichier n'est pas une photo. Formats acceptés : JPG, PNG, WebP." };
  if (f.size > 25 * 1024 * 1024) return { erreur: "Photo trop lourde (25 Mo maximum avant réduction)." };
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(f);
  } catch {
    return { erreur: "Format de photo non reconnu. Utilisez une photo JPG, PNG ou WebP." };
  }
  if (Math.min(img.width, img.height) < 300) return { erreur: "Photo trop petite. Prenez la feuille de plus près, en pleine résolution." };
  const r = Math.min(1, COTE_MAX / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * r);
  c.height = Math.round(img.height * r);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  // Luminosité moyenne sur une petite grille : une photo trop sombre ne s'analyse pas bien
  const p = ctx.getImageData(0, 0, c.width, c.height).data;
  let somme = 0, n = 0;
  for (let i = 0; i < p.length; i += 4 * 97) {
    somme += 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
    n++;
  }
  if (somme / n < 35) return { erreur: "Photo trop sombre. Reprenez-la en pleine lumière, sans contre-jour." };
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86));
  if (!blob) return { erreur: "Impossible de préparer la photo. Réessayez." };
  return { blob, apercu: URL.createObjectURL(blob) };
}

export function Analyseur({ parcelles, parDefaut, userId }: { parcelles: Parcelle[]; parDefaut?: string; userId: string }) {
  const router = useRouter();
  const [parcelle, setParcelle] = useState(parDefaut ?? (parcelles.length === 1 ? parcelles[0].id : ""));
  const [photo, setPhoto] = useState<{ blob: Blob; apercu: string } | null>(null);
  const [phase, setPhase] = useState<Phase>("choix");
  const [etape, setEtape] = useState(0);
  const [message, setMessage] = useState("");
  const appareil = useRef<HTMLInputElement>(null);
  const galerie = useRef<HTMLInputElement>(null);
  const chemin = useRef<string | null>(null);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.apercu); }, [photo]);

  async function choisir(f: File | undefined) {
    if (!f) return;
    setMessage("");
    const r = await preparerPhoto(f);
    if ("erreur" in r) {
      setPhoto(null);
      setMessage(r.erreur);
      return;
    }
    chemin.current = null; // nouvelle photo : nouvel envoi
    setPhoto(r);
  }

  async function lancer() {
    if (!parcelle) return setMessage("Choisissez la parcelle de cette plante.");
    if (!photo) return setMessage("Prenez ou choisissez d'abord une photo.");
    setMessage("");
    setEtape(0);
    setPhase("envoi");
    try {
      // 1. Envoi direct vers Supabase Storage (une seule fois, même si on réessaie l'analyse)
      if (!chemin.current) {
        const nom = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await createBrowserSupabase().storage.from("photos").upload(nom, photo.blob, { contentType: "image/jpeg" });
        if (error) throw new Error("envoi");
        chemin.current = nom;
      }
      setEtape(1);
      setPhase("analyse");
      // L'étape 2 s'allume pendant que l'IA réfléchit
      const minuteur = setTimeout(() => setEtape(2), 2500);
      const r = await lancerAnalyse(parcelle, chemin.current);
      clearTimeout(minuteur);
      if (!r.ok) {
        setMessage(r.message);
        setPhase("erreur");
        return;
      }
      setEtape(3);
      setPhase("fin");
      setTimeout(() => router.push(`/analyses/${r.id}`), 700);
    } catch {
      setMessage("La photo n'a pas pu être envoyée. Vérifiez votre connexion internet et réessayez : votre saisie est gardée.");
      setPhase("erreur");
    }
  }

  const choixParcelle = parcelles.find((p) => p.id === parcelle);
  const plusieursExploitations = new Set(parcelles.map((p) => p.exploitation)).size > 1;
  const occupe = phase === "envoi" || phase === "analyse" || phase === "fin";

  // Le « moment spectacle » : la photo est scannée pendant l'analyse
  if (occupe && photo) {
    return (
      <div className={s.spectacle} role="status" aria-live="polite">
        <div className={s.scene}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.apercu} alt="Photo en cours d'analyse" />
          <span className={`${s.coin} ${s.c1}`} />
          <span className={`${s.coin} ${s.c2}`} />
          <span className={`${s.coin} ${s.c3}`} />
          <span className={`${s.coin} ${s.c4}`} />
          {phase !== "fin" && <span className={s.scan} />}
          {[...Array(9)].map((_, i) => (
            <span key={i} className={s.pixel} style={{ left: `${10 + ((i * 37) % 80)}%`, top: `${12 + ((i * 53) % 76)}%`, animationDelay: `${i * 0.27}s` } as React.CSSProperties} />
          ))}
          {phase === "fin" && <span className={s.flash} />}
        </div>
        <div className={s.texteSpectacle}>
          <p className={s.titreSpectacle}>
            {phase === "fin" ? "Analyse terminée" : "Analyse de la photo en cours"}
            {phase !== "fin" && <span className={s.points} aria-hidden><i>.</i><i>.</i><i>.</i></span>}
          </p>
          <p className={s.sousTitre}>{choixParcelle ? `${choixParcelle.nom}${choixParcelle.culture ? ` · ${choixParcelle.culture}` : ""}` : ""}</p>
        </div>
        <ol className={s.etapes}>
          {ETAPES.map((e, i) => (
            <li key={e} className={`${s.etape} ${etape > i ? s.faite : etape === i ? s.active : ""}`}>
              <span className={s.puce}>{etape > i ? <Check size={16} weight="bold" /> : <span className={s.mini} />}</span>
              {e}
            </li>
          ))}
        </ol>
        <p className={s.patience}>Quelques secondes, gardez l&apos;application ouverte.</p>
      </div>
    );
  }

  return (
    <div className={s.zone}>
      <div className={s.colonne}>
        <label className={s.etiquette} htmlFor="parcelle">
          Parcelle
        </label>
        <div className={s.selectBloc}>
          <MapPin size={20} weight="bold" className={s.selectIcone} aria-hidden />
          <select id="parcelle" value={parcelle} onChange={(e) => setParcelle(e.target.value)} className={s.select}>
            <option value="" disabled>
              Choisir la parcelle…
            </option>
            {parcelles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
                {p.culture ? ` · ${p.culture}` : ""}
                {plusieursExploitations ? ` (${p.exploitation})` : ""}
              </option>
            ))}
          </select>
        </div>

        <span className={s.etiquette}>Photo de la plante</span>
        <div className={s.boutonsPhoto}>
          <button type="button" className={s.prendre} onClick={() => appareil.current?.click()}>
            <Camera size={30} weight="bold" aria-hidden />
            Prendre une photo
          </button>
          <button type="button" className={s.galerie} onClick={() => galerie.current?.click()}>
            <Images size={30} weight="bold" aria-hidden />
            Choisir dans la galerie
          </button>
        </div>
        {/* capture="environment" : ouvre directement l'appareil photo arrière sur téléphone */}
        <input ref={appareil} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { choisir(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={galerie} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { choisir(e.target.files?.[0]); e.target.value = ""; }} />
        <p className={s.aide}>Une feuille, de près, en pleine lumière. JPG, PNG ou WebP.</p>

        {message && (
          <p className={s.erreur} role="alert">
            <WarningCircle size={20} weight="bold" aria-hidden /> {message}
          </p>
        )}

        <button type="button" className={`btn ${s.lancer}`} onClick={lancer} disabled={!photo || !parcelle}>
          {phase === "erreur" ? <ArrowCounterClockwise size={22} weight="bold" aria-hidden /> : <Sparkle size={22} weight="bold" aria-hidden />}
          {phase === "erreur" ? "Réessayer l'analyse" : "Lancer l'analyse"}
        </button>
        <p className={s.mention}>Le résultat est une estimation. Il ne remplace pas l&apos;avis d&apos;un agronome.</p>
      </div>

      <div className={`${s.apercu} ${photo ? s.apercuPlein : ""}`}>
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.apercu} alt="Aperçu de la photo à analyser" />
            <button type="button" className={s.changer} onClick={() => galerie.current?.click()}>
              Changer de photo
            </button>
          </>
        ) : (
          <span className={s.apercuVide}>
            <Camera size={40} aria-hidden />
            L&apos;aperçu de votre photo apparaîtra ici
          </span>
        )}
      </div>
    </div>
  );
}
