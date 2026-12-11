import { z } from "zod";

// Validation des formulaires de compte (règles côté serveur, seule source de vérité).

/** valeurs : ce que la personne avait saisi (jamais le mot de passe), pour remplir à nouveau le formulaire. */
export type Resultat = { ok: boolean; message?: string; champs?: Record<string, string>; valeurs?: Record<string, string> };

const email = z.string().trim().toLowerCase().email("Adresse e-mail invalide.");
const motDePasse = z.string().min(8, "8 caractères minimum.").max(72, "72 caractères maximum.");

export const connexionSchema = z.object({
  email,
  motDePasse: z.string().min(1, "Saisissez votre mot de passe."),
});

export const inscriptionSchema = z.object({
  nom: z.string().trim().min(2, "Nom trop court.").max(80, "Nom trop long."),
  email,
  motDePasse,
});

export const oubliSchema = z.object({ email });

export const nouveauMotDePasseSchema = z
  .object({ motDePasse, confirmation: z.string() })
  .refine((v) => v.motDePasse === v.confirmation, { path: ["confirmation"], message: "Les deux mots de passe sont différents." });

export function champsEnErreur(e: z.ZodError) {
  const champs: Record<string, string> = {};
  for (const i of e.issues) {
    const cle = String(i.path[0] ?? "");
    if (cle && !champs[cle]) champs[cle] = i.message;
  }
  return champs;
}

/** N'accepte qu'un chemin interne (« /… ») pour la redirection après connexion : pas d'adresse externe. */
export function suiteSure(brut: FormDataEntryValue | string | null | undefined) {
  const s = typeof brut === "string" ? brut : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/tableau-de-bord";
}

export const REGIONS = [
  "Abidjan", "Bouaké", "Daloa", "Yamoussoukro", "San-Pédro", "Korhogo", "Man", "Gagnoa", "Divo", "Abengourou",
  "Soubré", "Bondoukou", "Odienné", "Séguéla", "Agboville", "Dimbokro", "Ferkessédougou", "Sassandra", "Autre",
];

/** Numéro ivoirien à 10 chiffres (01, 05, 07, 21, 25, 27), avec ou sans +225 et espaces. Rend « +225XXXXXXXXXX ». */
export function telephoneNormalise(brut: string) {
  return `+225${brut.replace(/\D/g, "").replace(/^00225|^225/, "")}`;
}

export const profilSchema = z.object({
  nom: z.string().trim().min(2, "Nom trop court.").max(80, "Nom trop long."),
  telephone: z
    .string()
    .default("")
    .transform((t) => t.trim())
    .refine((t) => t === "" || /^(01|05|07|21|25|27)\d{8}$/.test(t.replace(/\D/g, "").replace(/^00225|^225/, "")), "Numéro à 10 chiffres, par exemple 07 00 00 00 00."),
  region: z.string().default("").refine((r) => r === "" || REGIONS.includes(r), "Région inconnue."),
});

export const changementMotDePasseSchema = z
  .object({ actuel: z.string().min(1, "Saisissez votre mot de passe actuel."), motDePasse, confirmation: z.string() })
  .refine((v) => v.motDePasse === v.confirmation, { path: ["confirmation"], message: "Les deux mots de passe sont différents." });

export const suppressionCompteSchema = z.object({
  confirmation: z.literal("SUPPRIMER", { message: "Tapez SUPPRIMER en majuscules pour confirmer." }),
  actuel: z.string().min(1, "Saisissez votre mot de passe."),
});
