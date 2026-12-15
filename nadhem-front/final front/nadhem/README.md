# nadhem — نظّم · frontend

Application de gestion de projet étudiant (React 18 + Vite + TypeScript strict). Backend Spring Boot séparé.

## Installation

Prérequis : Node.js ≥ 20 et npm ≥ 10.

```bash
npm install
npx msw init public --save   # génère public/mockServiceWorker.js (mode démo)
cp .env.example .env         # puis ajuster VITE_API_URL si besoin
```

## Lancer

```bash
npm run dev         # mode réel → backend sur VITE_API_URL (défaut http://localhost:8080), app sur http://localhost:5173
npm run dev:mock    # mode démo : données simulées, aucun backend nécessaire
npm run build       # vérification TypeScript + build de production
npm run check:contrast   # vérifie les contrastes WCAG AA des tokens dans les deux thèmes
```

> Le port 5173 est imposé : c'est l'origine autorisée par le CORS du backend.

### Mode démo

`npm run dev:mock` démarre l'app avec un faux backend (MSW) qui respecte le contrat d'API.
Comptes (mot de passe **demo1234**) :

| E-mail | Rôle |
|---|---|
| `yasmine@nadhem.tn` | Responsable « PFE — Covoiturage », membre « Bibliothèque », enseignante « Hackathon » |
| `karim@nadhem.tn` / `salma@nadhem.tn` | Membres |
| `leila.haddad@nadhem.tn` | Enseignante (lecture seule) |

Les données sont conservées entre rechargements ; `nadhemDemo.reset()` dans la console remet le jeu de démo.

## Structure

```
public/
  favicon.svg, apple-touch-icon.png, icon-192/512.png, site.webmanifest
  brand/            logo officiel vectorisé + variantes (clair, sombre, pastille, case seule, horizontal)
scripts/
  generate-palette.mjs   échelles 50→950 ancrées sur les couleurs de marque (OKLab)
  check-contrast.mjs     contrôle AA de tous les couples texte/fond
src/
  api/          client.ts (Bearer, 401, ApiError), types.ts, un module par ressource
  hooks/        queryClient, keys, invalidate, un hook par ressource
  store/        auth.ts (jeton), workspace.ts (rôle, canWrite, canManage), ui.ts (thème, panneaux)
  mocks/        handlers MSW, base de démo, calculs (CPM, santé, SMART…)
  router.tsx    routes paresseuses + gardes (RequireAuth, WorkspaceGate)
  components/
    brand/      Logo, LogoReveal (apparition GSAP), Splash
    ui/         button, input, field, card, badge, alert, dialog, sheet, confirm-dialog,
                dropdown-menu, select, slider, tabs, tooltip, checkbox, switch, avatar, skeleton, toaster
    domain/     badges métier (rôle, santé, priorité, risque, jalon)
    workspace/  dialogues créer / renommer / supprimer un espace
    layout/     AppShell, Sidebar, WorkspaceSwitcher, UserMenu, AuthLayout, PageHeader, PageTransition, guards
    fx/         RevealText (SplitText), AnimatedResult, CountUp, RevealGroup, ScrollReveal, FabricBackground (+ fabricShader)
    kanban/     KanbanBoard (dnd-kit + Flip), colonnes, cartes, composers, CardDetailSheet,
                SubtaskList, PlanningSection, PredecessorPicker, boardState (logique pure)
    charter/    CharteWizard (étapes qui se retournent), SmartPanel + SmartGauge, MethodeQuiz, MethodeResult
    milestones/ JalonTimeline, JalonDialog
    risks/      RiskMatrix (tableau 3×3), RiskList, RisqueDialog
    gantt/      GanttChart (barres, marges, liens, chemin critique), ganttLayout (géométrie pure), ToPlanPanel
    sante/      SanteDial (cadran), SantePanel, TachesRetardTable
    landing/    LandingNav, FeatureStory (sections épinglées), HealthDemo
    simulator/  SimulationChart (avant / après des fins de tâches)
  pages/        une page par route
  lib/          cn, motion, dates (jours ouvrés, fr), guards (droits), schemas (zod), session, env
  styles/       tokens.css (source de vérité), globals.css
```

## Design tokens

- Couleurs : `src/styles/tokens.css` (canaux `R G B`), exposées dans Tailwind (`bg-primary`, `text-muted-foreground`, `bg-sante-rouge`, `plum-50…950`, `teal-50…950`, opacités `bg-primary/20`).
- Thème : classe `.dark` sur `<html>`, préférence `nadhem-theme` = `light | dark | system` appliquée avant le premier rendu.
- Mouvement : `--ease-*`, `--dur-*` en CSS ; `DURATION` / `EASE` dans `src/lib/motion.ts` pour GSAP.
- Règles d'usage de la marque : voir `ASSUMPTIONS.md` (C3, C4 en particulier).


## Vérifications

```bash
npm run check            # typecheck + contrastes AA + audit statique
npm run check:contrast   # couples texte / fond, thèmes clair et sombre
npm run audit            # accessibilité, mouvement, typage, chargement 3D
```

Voir `CHECKLIST.md` pour la recette complète à dérouler dans le navigateur.
