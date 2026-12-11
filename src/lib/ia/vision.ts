import "server-only";
import { z } from "zod";

/**
 * Analyse d'une photo de plante par des modèles de vision GRATUITS, en cascade (voir DECISIONS.md « Moteur IA »).
 * Si un modèle est saturé, en panne ou répond mal, on passe au suivant. Aucune clé n'est exposée au navigateur.
 */

type Modele = { fournisseur: "groq" | "openrouter"; id: string };

const CASCADE: Modele[] = [
  { fournisseur: "groq", id: "qwen/qwen3.8-27b" }, // testé le 2026-11-10 : 6 s, JSON propre
  { fournisseur: "openrouter", id: "google/gemma-4-31b-it:free" },
  { fournisseur: "openrouter", id: "google/gemma-4-26b-a4b-it:free" },
  { fournisseur: "openrouter", id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free" },
  { fournisseur: "openrouter", id: "nvidia/nemotron-3.5-super-vl:free" },
  { fournisseur: "openrouter", id: "dots-studio/dots-3-note-preview:free" },
];

const POINTS = {
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", cle: () => process.env.GROQ_API_KEY },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", cle: () => process.env.OPENROUTER_API_KEY },
};

// Modèle saturé (429) ou refusé (401/403/404) : mis de côté pendant un moment (mémoire de l'instance)
const deCote = new Map<string, number>();

/** Réponse attendue du modèle (validée strictement ; tout le reste est rejeté). */
const reponseSchema = z.object({
  est_une_plante: z.boolean(),
  qualite_photo: z.enum(["bonne", "moyenne", "mauvaise"]),
  culture_estimee: z.string().trim().max(60).nullable(),
  observation: z.string().trim().min(3).max(600),
  anomalie: z.string().trim().max(160).nullable(),
  confiance: z.coerce.number().min(0).max(1),
  zone: z
    .object({ x: z.coerce.number().min(0).max(1), y: z.coerce.number().min(0).max(1), rayon: z.coerce.number().min(0.03).max(0.5) })
    .nullable()
    .catch(null),
  conseils: z.array(z.string().trim().min(3).max(220)).max(6),
});

export type ResultatVision = {
  hors_perimetre: boolean;
  qualite_photo: "bonne" | "moyenne" | "mauvaise";
  culture_estimee: string | null;
  observation: string;
  anomalie: string | null;
  confiance: number;
  niveau_confiance: "faible" | "moyenne" | "elevee";
  zone: { x: number; y: number; rayon: number } | null;
  statut: "normal" | "a_surveiller" | "a_verifier" | null;
  conseils: string[];
  modele: string;
  duree_ms: number;
};

function consigne(culture: string | null) {
  return `Tu es l'assistant d'observation d'AGRI VISION, une application qui aide les agriculteurs de Côte d'Ivoire à surveiller leurs cultures.
Culture déclarée par l'agriculteur pour cette parcelle : ${culture ?? "non précisée"}.

Observe la photo et réponds UNIQUEMENT avec un objet JSON (sans texte autour, sans bloc de code), exactement de cette forme :
{
  "est_une_plante": true,
  "qualite_photo": "bonne" | "moyenne" | "mauvaise",
  "culture_estimee": "nom de la culture en français, ou null si impossible à dire",
  "observation": "ce que tu vois, en 1 à 3 phrases simples",
  "anomalie": "nom court du problème possible (ex. « Tache foliaire, mildiou possible »), ou null si la plante paraît saine",
  "confiance": 0.0 à 1.0,
  "zone": { "x": 0 à 1, "y": 0 à 1, "rayon": 0.03 à 0.5 } ou null,
  "conseils": ["3 à 5 conseils généraux, concrets et courts"]
}

Règles :
- Écris en français simple, sans jargon, pour un agriculteur. Pas d'emoji.
- Tu donnes une ESTIMATION, jamais une certitude, et jamais de prescription de produit chimique précis ni de dose.
- "zone" : la zone la plus touchée. x = position horizontale de SON CENTRE (0 = bord gauche, 1 = bord droit), y = position verticale de son centre (0 = haut, 1 = bas), rayon = moitié de sa taille en fraction de la largeur de l'image. Vérifie que le point (x, y) tombe bien SUR la tache ou la lésion, pas à côté. null si rien de localisé.
- "confiance" : honnête. Baisse-la si la photo est floue, sombre, lointaine, ou si plusieurs maladies se ressemblent.
- Si la photo ne montre pas de plante : "est_une_plante": false, et explique dans "observation" ce qu'il faut photographier.
- Si la photo est inutilisable (floue, trop sombre) : "qualite_photo": "mauvaise", et un conseil pour reprendre la photo.
- Les conseils : surveillance, prévention, gestes simples (retirer les feuilles atteintes, aérer, éviter d'arroser le feuillage…), et faire vérifier par un technicien si le doute est important.`;
}

/** Extrait le premier objet JSON d'une réponse (le modèle ajoute parfois ```json ou <think>…</think>). */
function extraireJson(texte: string) {
  const net = texte.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(?:json)?/g, "");
  const debut = net.indexOf("{");
  const fin = net.lastIndexOf("}");
  if (debut < 0 || fin <= debut) throw new Error("pas de JSON");
  return JSON.parse(net.slice(debut, fin + 1));
}

/** Règles produit appliquées APRÈS le modèle : c'est l'application qui décide du statut, pas l'IA. */
function finaliser(r: z.infer<typeof reponseSchema>, modele: string, duree_ms: number): ResultatVision {
  const confiance = Math.round(r.confiance * 100) / 100;
  const niveau_confiance = confiance < 0.5 ? "faible" : confiance < 0.75 ? "moyenne" : "elevee";
  let statut: ResultatVision["statut"];
  if (!r.est_une_plante) statut = null;
  else if (r.qualite_photo === "mauvaise" || confiance < 0.6) statut = "a_verifier";
  else if (r.anomalie) statut = "a_surveiller";
  else statut = "normal";
  return {
    hors_perimetre: !r.est_une_plante,
    qualite_photo: r.qualite_photo,
    culture_estimee: r.culture_estimee,
    observation: r.observation,
    anomalie: r.est_une_plante ? r.anomalie : null,
    confiance,
    niveau_confiance,
    zone: r.est_une_plante && r.anomalie ? r.zone : null,
    statut,
    conseils: r.conseils.slice(0, 5),
    modele,
    duree_ms,
  };
}

async function essayer(m: Modele, imageDataUrl: string, culture: string | null, delaiMs: number) {
  const point = POINTS[m.fournisseur];
  const cle = point.cle();
  if (!cle) throw new Error(`clé ${m.fournisseur} absente`);
  const r = await fetch(point.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cle}`,
      "Content-Type": "application/json",
      ...(m.fournisseur === "openrouter" ? { "HTTP-Referer": process.env.SITE_URL ?? "http://localhost:3000", "X-Title": "AGRI VISION" } : {}),
    },
    body: JSON.stringify({
      model: m.id,
      temperature: 0.2,
      max_tokens: 1200,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: consigne(culture) },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(delaiMs),
  });
  if (r.status === 429) {
    const attente = Number(r.headers.get("retry-after")) || 60;
    deCote.set(m.id, Date.now() + Math.min(attente, 3600) * 1000);
    throw new Error("saturé (429)");
  }
  if ([401, 403, 404].includes(r.status)) {
    deCote.set(m.id, Date.now() + 6 * 3600 * 1000);
    throw new Error(`refusé (${r.status})`);
  }
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  const texte: string = j.choices?.[0]?.message?.content ?? "";
  return reponseSchema.parse(extraireJson(texte));
}

/**
 * Lance la cascade. Budget total ~50 s (au-delà, l'agriculteur décroche) : chaque modèle a au plus 25 s.
 * Renvoie le résultat, ou lève une erreur si aucun modèle n'a répondu correctement.
 */
export async function analyserPhoto(image: Buffer, typeMime: string, culture: string | null): Promise<ResultatVision> {
  const dataUrl = `data:${typeMime};base64,${image.toString("base64")}`;
  const debut = Date.now();
  const echecs: string[] = [];
  for (const m of CASCADE) {
    if ((deCote.get(m.id) ?? 0) > Date.now()) continue;
    const reste = 50_000 - (Date.now() - debut);
    if (reste < 5_000) break;
    const t0 = Date.now();
    try {
      const brut = await essayer(m, dataUrl, culture, Math.min(25_000, reste));
      return finaliser(brut, m.id, Date.now() - t0);
    } catch (e) {
      echecs.push(`${m.id} : ${e instanceof Error ? e.message.slice(0, 120) : "erreur"}`);
    }
  }
  console.error("vision : tous les modèles ont échoué", echecs);
  throw new Error("IA_INDISPONIBLE");
}
