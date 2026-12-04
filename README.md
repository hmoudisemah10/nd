# Casse-Site : 2006 → 2027

Jeu web développé pour la **Nuit de l'Info** autour du sujet national (*les innovations de 2006 à 2026*) et du défi partenaire **Capgemini — « Casse-site »** : revisiter le casse-briques de manière créative à travers 22 années (15 mécaniques de mini-jeux + 1 boss final en 2027 qui détruit les éléments réels du site).

> **URL de production :** https://casse-site-pi.vercel.app

---

## Stack technique

- **Next.js 16** (App Router, TypeScript strict, Turbopack)
- **Tailwind CSS v4** (UI, HUD, popups thématiques, accessibilité `prefers-reduced-motion`)
- **Phaser 3** (Arcade Physics + **Matter.js** intégré, chargé uniquement côté client via `next/dynamic(..., { ssr: false })`)
- **Zustand** (`persist` dans `localStorage`)
- **Supabase** (`@supabase/supabase-js` + `@supabase/ssr`, connexion anonyme, RLS, vue `classement`)
- **Web Audio API** (synthétiseur sonore maison sans assets externes)
- **Node.js** `>= 20.9` (`.nvmrc` fixé à `24`)

---

## Installation locale

1. Vérifier Node.js (`>= 20.9`) :
   ```bash
   node -v
   ```
2. Installer les dépendances :
   ```bash
   npm install
   ```
3. Copier `.env.example` vers `.env.local` et renseigner vos clés publiques Supabase :
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```
4. Lancer le serveur de développement :
   ```bash
   npm run dev
   ```
   Ouvrir [http://localhost:3000](http://localhost:3000) (site national) ou [http://localhost:3000/casse-site](http://localhost:3000/casse-site) (menu du jeu).

---

## Configuration Supabase

- **Migration SQL :** [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) crée les tables `annees`, `innovations`, `joueurs`, `progression`, `parties`, `reponses`, active la **RLS** sur toutes les tables et crée la vue `classement` (Top 20, `security_invoker = true`).
- **Connexion anonyme :** activer *Anonymous Sign-Ins* dans Supabase (*Authentication → Providers → Anonymous*) ou via la Management API (`external_anonymous_users_enabled: true`).
- **Seed des données :** `data/innovations.json` reste intact et sert de source unique :
  ```bash
  npm run seed:generate
  ```
  Génère [`supabase/seed.sql`](supabase/seed.sql) (`22` années, `117` innovations) à appliquer dans Supabase.
- **Mode dégradé hors ligne & pause 7 jours :** si Supabase est inaccessible ou si un projet gratuit Supabase a été mis en pause après 7 jours d'inactivité (réactivation : *Supabase Dashboard → projet → Resume project*), le jeu bascule automatiquement sur `data/innovations.json` et `localStorage` sans jamais bloquer.

---

## Déploiement Vercel & Règles de compatibilité

1. Aucun `output: 'export'`, aucun serveur Node personnalisé, aucune route API Next.js (appels Supabase 100 % côté navigateur via RLS).
2. Phaser, Matter.js et Zustand restent strictement côté client (`"use client"` + `ssr: false`).
3. `next.config.ts` applique `turbopackPluginRuntimeStrategy: "workerThreads"` uniquement sous Windows local ; sur Vercel (Linux), le build standard s'exécute sans configuration spéciale.
4. Déploiement :
   ```bash
   npx vercel link --yes
   npx vercel --prod --yes
   ```
   Variables à configurer sur Vercel (`production` et `preview`) : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## Contrôles des 15 jeux + Boss 2027

### Raccourcis globaux
- **`P` / `Échap`** : Pause
- **`M`** : Couper / activer le son
- **`N`** *(mode démo uniquement)* : Casser instantanément la cible suivante
- **`↑ ↑ ↓ ↓ ← → ← → B A`** *(sur la page d'accueil)* : Easter egg Code Konami → lance le jeu !

### Contrôles par mécanique

| Année(s) | Jeu | Contrôles |
|---|---|---|
| **2006** | `casse-briques` | Souris ou `←` `→` pour la raquette, Clic / `Espace` pour lancer la balle |
| **2007, 2013** | `tranche-tout` | Maintenir clic / toucher et glisser pour trancher (éviter les bombes) |
| **2008, 2016** | `lance-pierre` | Cliquer-tirer vers l'arrière sur le lance-pierre puis relâcher |
| **2009, 2026** | `demolition` | `←` `→` ou Souris pour la grue, `Espace` pour lâcher/rattraper la boule |
| **2010, 2021** | `viseur` | Déplacer le cercle de visée à la souris, Clic pour déclencher/observer |
| **2011, 2025** | `crie-pour-casser` | Clic « Activer le micro » ou **maintenir `Espace`**, `←` `→` pour changer de cible (2025 : mot-clé au clavier) |
| **2012** | `laser-miroirs` | Cliquer sur les miroirs pour orienter le rayon laser vers les roches |
| **2014** | `pic-a-glace` | Cliquer un glaçon puis `Espace` ou Clic dans la zone verte/jaune |
| **2015, 2024** | `fusee` | `↑` poussée, `←` `→` rotation, puis atterrissage doux sur barge/tour |
| **2017** | `battle-royale` | `ZQSD` / `WASD` / Flèches pour bouger, Souris + Clic pour tirer |
| **2018** | `invasion-cookies` | `←` `→` ou Souris + `Espace` / Clic pour tirer (refuser la bannière RGPD !) |
| **2019** | `golf-gravitationnel` | Cliquer-glisser pour lancer un astéroïde autour du trou noir |
| **2020** | `defense-antivirus` | Cliquer une case libre pour poser une tour-vaccin (`50` crédits) |
| **2022** | `frappe-clavier` | Taper les mots des bulles au clavier (insensible à la casse et aux accents) |
| **2023** | `gestes-magiques` | Dessiner le symbole (`◯ △ ⚡ ∨ □`) à la souris ou utiliser les touches `1`–`5` |
| **2027** | `casse-briques-boss` | Souris ou `←` `→` + `Espace` : casser les briques du site DOM et le Cœur de l'IA |

---

## Mode démo (Jury — 5 min)
Accessible depuis `/casse-site` (raccourcis `2006`, `2014`, `2020`, `2027`) ou directement via `/casse-site/jouer?annee=2020&demo=1`. Offre les vies infinies et la touche `N` sans polluer le classement.

---

## Crédits
- **Polices :** Google Fonts via `next/font/google` (`Inter`, `Press Start 2P`, `Baloo 2`, `Poppins`, `Orbitron`).
- **Audio & Visuels :** synthétiseur Web Audio maison, formes géométriques Phaser, SVG originaux et emojis Unicode (aucune image ou marque protégée).
