"use client";

import { useEffect, useRef, useState } from "react";

/** Chiffre qui défile de 0 jusqu'à sa valeur (sauf si l'appareil demande moins de mouvement). */
export function Compteur({ valeur, decimales = 0, duree = 900 }: { valeur: number; decimales?: number; duree?: number }) {
  const [affiche, setAffiche] = useState(valeur);
  const depart = useRef(false);

  useEffect(() => {
    if (depart.current) return;
    depart.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || valeur === 0) return;
    let image = 0;
    const t0 = performance.now();
    const pas = (t: number) => {
      const p = Math.min(1, (t - t0) / duree);
      setAffiche(valeur * (1 - Math.pow(1 - p, 3)));
      if (p < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas); // la 1re image part de ≈ 0

    return () => cancelAnimationFrame(image);
  }, [valeur, duree]);

  return <>{new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimales, minimumFractionDigits: 0 }).format(Number(affiche.toFixed(decimales)))}</>;
}
