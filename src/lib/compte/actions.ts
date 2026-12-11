"use server";

import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { notifier } from "@/lib/notifications";
import { fonctionSuspendue } from "@/lib/reglages";
import {
  champsEnErreur,
  connexionSchema,
  inscriptionSchema,
  nouveauMotDePasseSchema,
  oubliSchema,
  profilSchema,
  changementMotDePasseSchema,
  suppressionCompteSchema,
  telephoneNormalise,
  suiteSure,
  type Resultat,
} from "./schema";

const INVALIDE = "Vérifiez les champs en rouge.";
const TROP = "Trop de tentatives. Réessayez dans quelques minutes.";
const OUPS = "Une erreur est survenue. Vérifiez votre connexion et réessayez.";
/** Même réponse si l'e-mail a déjà un compte : on ne révèle pas quelles adresses sont inscrites. */
const DEJA_PRIS: Resultat = {
  ok: false,
  message: "Impossible de créer un compte avec ces informations. Si vous avez déjà un compte, connectez-vous.",
};

/** Limites anti-robots, comptées en base (migration 1). Chaque règle : [clé, maximum, fenêtre en secondes]. */
async function permis(regles: [string, number, number][]) {
  const sb = createAdminClient();
  for (const [cle, max, fenetre] of regles) {
    const { data, error } = await sb.rpc("tentative_permise", { p_cle: cle, p_max: max, p_fenetre: fenetre });
    if (error) console.error("limite", error.message); // panne du compteur : on ne bloque pas les vrais utilisateurs
    else if (data === false) return false;
  }
  return true;
}

async function ip() {
  const h = await headers();
  // Sur Vercel, x-real-ip est posé par la plateforme (fiable) ; x-forwarded-for peut être complété par le client
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "inconnue";
}

async function origine() {
  const h = await headers();
  const hote = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "http";
  return process.env.SITE_URL || (hote ? `${proto}://${hote}` : "http://localhost:3000");
}

const lire = (f: FormData) => Object.fromEntries(f.entries());
// React 19 vide le formulaire après l'action : on renvoie ce qui a été saisi (sauf les mots de passe)
const saisies = (f: FormData) =>
  Object.fromEntries(
    [...f.entries()].filter(([k, v]) => !["motDePasse", "confirmation", "actuel"].includes(k) && typeof v === "string"),
  ) as Record<string, string>;

/** Une coupure réseau ne doit pas faire planter la page ; on laisse passer les redirections. */
async function protege(f: FormData, action: (f: FormData) => Promise<Resultat>): Promise<Resultat> {
  try {
    const r = await action(f);
    return r.ok ? r : { ...r, valeurs: saisies(f) };
  } catch (e) {
    unstable_rethrow(e);
    console.error("compte", e);
    return { ok: false, message: OUPS, valeurs: saisies(f) };
  }
}

/* Connexion · déconnexion ---------------------------------------------------- */

export async function connecter(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = connexionSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const adresse = await ip();
    if (
      !(await permis([
        [`connexion:ip:${adresse}`, 10, 900], // 10 essais par 15 min depuis une même adresse IP
        [`connexion:email:${a.data.email}`, 5, 900], // 5 essais par 15 min sur un même compte
        [`connexion:email-jour:${a.data.email}`, 20, 86_400],
      ]))
    )
      return { ok: false, message: TROP };
    const sb = await createClient();
    const { error } = await sb.auth.signInWithPassword({ email: a.data.email, password: a.data.motDePasse });
    if (error) return { ok: false, message: "E-mail ou mot de passe incorrect." };
    const suite = suiteSure(f.get("suite"));
    if (suite === "/tableau-de-bord") {
      // L'administrateur arrive directement sur son espace (lecture de son propre profil, autorisée par la RLS)
      const { data: u } = await sb.auth.getUser();
      const { data: p } = await sb.from("profils").select("role").eq("user_id", u.user?.id ?? "").maybeSingle();
      if (p?.role === "admin") redirect("/admin");
    }
    redirect(suite);
  });
}

export async function deconnecter() {
  await (await createClient()).auth.signOut();
  redirect("/connexion");
}

/* Inscription ------------------------------------------------------------------ */

export async function inscrire(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    if (f.get("site_web")) return { ok: false, message: OUPS }; // champ piège invisible (robots)
    const fermee = await fonctionSuspendue("inscriptions");
    if (fermee) return { ok: false, message: fermee };
    if (!(await permis([[`inscription:ip:${await ip()}`, 5, 3600]]))) return { ok: false, message: TROP };
    const a = inscriptionSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const v = a.data;

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: v.email,
      password: v.motDePasse,
      email_confirm: true, // pas de confirmation d'e-mail au lancement (comme AUTOZEN)
      user_metadata: { nom: v.nom },
    });
    if (error || !data.user) {
      if (error?.code === "email_exists") return DEJA_PRIS;
      if (error?.code === "weak_password")
        return { ok: false, message: INVALIDE, champs: { motDePasse: "Mot de passe trop faible." } };
      console.error("inscription", error?.code, error?.message);
      return { ok: false, message: OUPS };
    }
    const { error: e2 } = await admin.from("profils").insert({ user_id: data.user.id, nom: v.nom });
    if (e2) {
      await admin.auth.admin.deleteUser(data.user.id); // pas de compte sans profil
      console.error("profil", e2.message);
      return { ok: false, message: OUPS };
    }
    const sb = await createClient();
    const { error: e3 } = await sb.auth.signInWithPassword({ email: v.email, password: v.motDePasse });
    if (e3) return { ok: true, message: "Compte créé. Connectez-vous pour continuer." };
    redirect("/tableau-de-bord");
  });
}

/* Mot de passe oublié ------------------------------------------------------------ */

export async function demanderReinitialisation(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = oubliSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    if (!(await permis([[`oubli:ip:${await ip()}`, 5, 3600], [`oubli:email:${a.data.email}`, 3, 3600]])))
      return { ok: false, message: TROP };
    const sb = await createClient();
    const { error } = await sb.auth.resetPasswordForEmail(a.data.email, {
      redirectTo: `${await origine()}/auth/retour?suite=/reinitialiser`,
    });
    if (error) console.error("oubli", error.code, error.message);
    // Même message dans tous les cas : on ne révèle pas si l'adresse a un compte
    return {
      ok: true,
      message: "Si un compte existe avec cette adresse, un e-mail vient de partir. Ouvrez le lien qu'il contient (valable 1 heure).",
    };
  });
}

export async function changerMotDePasse(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = nouveauMotDePasseSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return { ok: false, message: "Le lien a expiré. Refaites une demande de nouveau mot de passe." };
    const { error } = await sb.auth.updateUser({ password: a.data.motDePasse });
    if (error) {
      if (error.code === "same_password")
        return { ok: false, message: INVALIDE, champs: { motDePasse: "Choisissez un mot de passe différent de l'ancien." } };
      if (error.code === "weak_password")
        return { ok: false, message: INVALIDE, champs: { motDePasse: "Mot de passe trop faible." } };
      console.error("nouveau mot de passe", error.code, error.message);
      return { ok: false, message: OUPS };
    }
    redirect("/tableau-de-bord");
  });
}

/* Profil (connecté) ------------------------------------------------------------------------------- */

export async function modifierProfil(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = profilSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) redirect("/connexion?suite=/profil");
    const { error } = await sb
      .from("profils")
      .update({ nom: a.data.nom, telephone: a.data.telephone ? telephoneNormalise(a.data.telephone) : null, region: a.data.region || null })
      .eq("user_id", data.user.id);
    if (error) {
      console.error("profil", error.message);
      return { ok: false, message: OUPS };
    }
    return { ok: true, message: "Profil enregistré.", valeurs: saisies(f) };
  });
}

export async function changerMotDePasseConnecte(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = changementMotDePasseSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user?.email) redirect("/connexion?suite=/profil");
    if (!(await permis([[`motdepasse:${data.user.id}`, 5, 900]]))) return { ok: false, message: TROP };
    // On redemande le mot de passe actuel : une session laissée ouverte ne suffit pas à le changer
    const { error: e1 } = await sb.auth.signInWithPassword({ email: data.user.email, password: a.data.actuel });
    if (e1) return { ok: false, message: INVALIDE, champs: { actuel: "Mot de passe actuel incorrect." } };
    const { error: e2 } = await sb.auth.updateUser({ password: a.data.motDePasse });
    if (e2) {
      if (e2.code === "same_password") return { ok: false, message: INVALIDE, champs: { motDePasse: "Choisissez un mot de passe différent de l'actuel." } };
      if (e2.code === "weak_password") return { ok: false, message: INVALIDE, champs: { motDePasse: "Mot de passe trop faible." } };
      console.error("mot de passe", e2.code, e2.message);
      return { ok: false, message: OUPS };
    }
    await notifier({
      userId: data.user.id,
      type: "compte",
      titre: "Mot de passe modifié",
      contenu: "Si ce n'était pas vous, changez-le tout de suite et prévenez l'administrateur.",
      lien: "/profil",
    });
    return { ok: true, message: "Mot de passe changé." };
  });
}

/** Suppression définitive du compte et de toutes ses données (§13 « suppression des données »). */
export async function supprimerCompte(_: Resultat | null, f: FormData) {
  return protege(f, async (f) => {
    const a = suppressionCompteSchema.safeParse(lire(f));
    if (!a.success) return { ok: false, message: INVALIDE, champs: champsEnErreur(a.error) };
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user?.email) redirect("/connexion?suite=/profil");
    const id = data.user.id;
    if (!(await permis([[`suppression:${id}`, 5, 900]]))) return { ok: false, message: TROP };
    const { error: e1 } = await sb.auth.signInWithPassword({ email: data.user.email, password: a.data.actuel });
    if (e1) return { ok: false, message: INVALIDE, champs: { actuel: "Mot de passe incorrect." } };
    const admin = createAdminClient();
    // 1. Les photos (le stockage ne suit pas la suppression en base) ; 2. le compte : exploitations, parcelles,
    // analyses, partages et notifications suivent par cascade.
    const { data: fichiers } = await admin.storage.from("photos").list(id, { limit: 1000 });
    if (fichiers?.length) await admin.storage.from("photos").remove(fichiers.map((x) => `${id}/${x.name}`));
    const { error: e2 } = await admin.auth.admin.deleteUser(id);
    if (e2) {
      console.error("suppression du compte", e2.message);
      return { ok: false, message: OUPS };
    }
    await sb.auth.signOut();
    redirect("/");
  });
}
