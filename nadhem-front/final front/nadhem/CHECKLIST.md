# Checklist finale — nadhem (frontend)

Légende : ✅ vérifié automatiquement (`npm run check`) · 🔎 à vérifier dans le navigateur (le rendu n'a pas pu être exécuté dans l'environnement de génération).

## 0. Avant tout
- [ ] `npm install` puis `npm run check` → typecheck, contrastes et audit sans échec. ✅
- [ ] `npm run dev:mock` (démo sans backend) puis `npm run dev` avec `VITE_API_URL` (backend sur le port autorisé par le CORS, 5173). 🔎
- [ ] `npm run build` : aucune erreur ; dans `dist/assets`, les chunks `three-*` et `rapier-*` existent. 🔎

## 1. Parcours fonctionnels
| Zone | À vérifier | État |
|---|---|---|
| Démarrage | création d'un espace → arrivée sur le démarrage ; cadrage SMART, méthode, récapitulatif, « Commencer le travail » → Kanban ; bannière si le cadrage est incomplet ; membre / enseignant renvoyés vers Charte | 🔎 |
| Auth | inscription, vérification e-mail, connexion, 401 → retour à la connexion, messages d'erreur du serveur | 🔎 |
| Espaces | liste, création, renommage, suppression (confirmation), rôle affiché | 🔎 |
| Kanban | colonnes, cartes, sous-tâches, glisser-déposer **et** alternative clavier, particules à l'arrivée en colonne finale, panneau de détail (durée, prédécesseurs, dates réelles) | 🔎 |
| Charte | score SMART en direct, conseils par critère, questionnaire de méthode, résultat | 🔎 |
| Jalons / Risques | CRUD, matrice 3×3, liste, indicateur « fort ouvert » du serveur | 🔎 |
| Planning | Gantt (barres, marges, dépendances, chemin critique), « À planifier » (durée en un clic), tableau équivalent | 🔎 |
| Simulateur | curseur + champ, bandeau d'échéance, avant/après, chemin critique simulé, rien d'enregistré | 🔎 |
| Vue d'ensemble | santé (cadran), planning, jalons, risques, tâches en retard | 🔎 |
| Membres / Notes | invitations, rôles, retrait ; notes (auteur modifie, auteur ou responsable supprime) | 🔎 |
| Enseignant | liste des espaces suivis, synthèse en lecture seule, 403/404 → page 404 | 🔎 |
| Vue physique | onglet « Vue physique » des risques : chute, secousse, sélection par clic **et** par la liste | 🔎 |

## 2. Rôles et permissions
- [ ] Responsable : tout, y compris membres et invitations. 🔎
- [ ] Membre : écriture sans gestion d'équipe. 🔎
- [ ] Enseignant : lecture seule partout (aucun bouton d'écriture, bandeau « lecture seule »). 🔎

## 3. Accessibilité
- [ ] Contrastes AA dans les deux thèmes. ✅ (`check:contrast`)
- [ ] Boutons icône nommés, images avec alt, aucun `onClick` sur élément non interactif, `any` interdit. ✅ (`audit`)
- [ ] Parcours clavier complet : Tab / Maj+Tab, Entrée / Espace, Échap dans les dialogues, focus visible partout, lien d'évitement « Aller au contenu ». 🔎
- [ ] Lecteur d'écran (NVDA / VoiceOver) sur : matrice des risques, Gantt (tableau équivalent), Vue physique (liste), cadran de santé (`role="img"` + libellé). 🔎
- [ ] Aucun contenu porté par la seule couleur : badges avec icône + texte, légendes chiffrées, critique = icône flamme. 🔎

## 4. Mouvement et reduced-motion
- [ ] Règle CSS globale `prefers-reduced-motion`. ✅
- [ ] Chaque usage GSAP prend en compte la préférence (ou `gsap.matchMedia`). ✅ (`audit`, « à relire » vide)
- [ ] Avec « réduire les animations » activé (OS) : Lenis coupé, tissu = dégradé statique, sections épinglées = liste verticale, Vue physique = bouton d'activation volontaire, compteurs affichés directement. 🔎
- [ ] Thème clair / sombre / système : tissu, cadran, Gantt et scène 3D suivent les tokens. 🔎

## 5. Performance
- [ ] Pages en chunks séparés ; 3D (`three`, drei, Rapier) uniquement via l'onglet « Vue physique ». ✅ (`audit`) puis 🔎 onglet Réseau : aucun fichier `three-*` / `rapier-*` avant l'ouverture de l'onglet.
- [ ] Un seul contexte WebGL actif : sur la page Risques → Vue physique, le tissu passe en dégradé ; à la fermeture il reprend. 🔎
- [ ] Onglet caché : plus de rendu ni de physique (CPU ≈ 0 dans le gestionnaire de tâches). 🔎
- [ ] Kanban / Planning : tissu « faint » (20 i/s, basse résolution) ; 60 i/s tenus au glisser-déposer. 🔎
- [ ] Mobile : tissu allégé (3 octaves, DPR 1), sections non épinglées, tout utilisable. 🔎
- [ ] Lighthouse (mode navigation, mobile) sur `/` et `/app` : viser Accessibilité ≥ 95. 🔎

## 6. Limites connues
- Le shader du tissu et la scène Rapier n'ont pas pu être exécutés sur un vrai GPU lors de la génération : si le fond reste un dégradé fixe, ouvrir la console (message `[fabric] shader …`).
- Lenis n'est actif que sur la landing (choix assumé, voir F5).
- Le graphique du simulateur compare les **fins** de tâches (le contrat ne fournit pas les débuts simulés, voir M6).
