# AgriVision

**Plateforme web d'aide à la surveillance et au suivi des cultures par intelligence artificielle.**
L'agriculteur enregistre son exploitation et ses parcelles, photographie une plante et obtient une analyse par IA (culture, observation, anomalie estimée, niveau de confiance, conseils). Les analyses sont conservées pour suivre l'évolution dans le temps. Tout résultat reste une estimation : une vérification humaine est recommandée quand la confiance est faible.

- Site en ligne : https://agri-vision-woad.vercel.app

## Fonctionnalités

- Comptes, exploitations, parcelles et cultures
- Analyse d'image par IA (modèles de vision appelés côté serveur, réponse validée par schéma)
- Historique et évolution par parcelle
- Tableau de bord administrateur (statistiques, utilisateurs, échecs IA)

## Technologies

Next.js (App Router) · TypeScript · Supabase (PostgreSQL, Auth, Storage, RLS) · Zod · IA de vision · Vercel
## Lancer le projet en local

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés Supabase et IA
npm run dev
```

Les clés (Supabase, IA) ne sont jamais dans le dépôt : elles sont définies dans `.env.local` en local et dans les variables d'environnement Vercel en production.

## Auteur

**Fred Jean Isaac TOSSOU** · Étudiant en Licence 3 Génie Informatique, Institut Universitaire d'Abidjan