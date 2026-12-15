# Hypothèses — frontend nadhem

Ce fichier recense chaque décision prise quand le brief ou le contrat d'API laissait un point ouvert. Il sera complété à chaque phase.

## Identité & logo

| # | Hypothèse | Raison |
|---|---|---|
| L1 | Le logo fourni (`public/brand/nadhem-original.jpg`, case cochée + calligraphie **نظّم**) est le logo principal. Il a été **vectorisé** (`nadhem-mark.svg`) et sa couleur ramenée exactement à la primaire `#7E3274` (le JPEG mesure ≈ `#9B3385`). | Le brief impose de ne pas changer les couleurs de marque ; la valeur hex du brief fait foi. |
| L2 | La **case cochée a été redessinée géométriquement** (traits de 17 u, extrémités arrondies) au lieu d'être tracée depuis le JPEG. La calligraphie, elle, est tracée fidèlement. | Netteté parfaite aux petites tailles et possibilité d'animer le trait (dessin du coche au chargement). |
| L3 | Variantes dérivées, toutes dans le même style : `nadhem-logo-light.svg` (primaire), `nadhem-logo-dark.svg` (`#F5DFEE`), `nadhem-tile.svg` (pastille fond doux, icônes d'app), `nadhem-check.svg` + `favicon.svg` (case seule, s'adapte au thème système), `nadhem-lockup-{light,dark}.svg` (horizontal : calligraphie + mot « nadhem »). | Le mot arabe est illisible sous ~24 px : la case cochée sert d'icône. |
| L4 | Dans l'app, le logo est rendu **inline** par `<Logo variant="mark|check|lockup" />` (couleur via `currentColor`) plutôt qu'en `<img>`. | Thème clair/sombre sans fichier séparé, et tracés accessibles à GSAP (`data-logo="box|tick|calligraphy|wordmark"`). |
| L5 | Translittération latine retenue : **nadhem** (nom du projet dans le brief). | — |

## Couleurs & thèmes

| # | Hypothèse |
|---|---|
| C1 | Une seule échelle « plum » 50→950 porte toute la marque, avec les couleurs exactes comme ancres : 50 = `#FDF9FC` (fond), 100 = `#F5DFEE` (surface douce), 500 = `#A85C98` (secondaire), 700 = `#7E3274` (primaire), 950 = `#1A0A17` (texte). Les autres paliers sont interpolés en OKLab (`scripts/generate-palette.mjs`). |
| C2 | Échelle « teal » ancrée sur 600 = `#0D9488` (accent) et 700 = `#0F766E` (version qui supporte le texte blanc). |
| C3 | `secondary` (token shadcn des boutons secondaires) = fond `#F5DFEE` + texte plum-800. La couleur secondaire de marque `#A85C98` est exposée à part (`brand-secondary`) et réservée au décor, aux survols, bordures et grands titres, jamais au petit texte (4,3:1). |
| C4 | `accent` (teal) est toujours associé à un texte foncé `#1A0A17` (5,1:1). Pour du texte blanc : `accent-strong` (`#0F766E`, 5,5:1). |
| C5 | Thème sombre : fond `#12060F` (plus profond que `#1A0A17`, qui sert de base aux surfaces), primaire éclaircie en plum-300 `#D09DC3` avec texte foncé. |
| C6 | Couleurs de santé accordées à la palette : vert `#117A58`, orange `#B04D12`, rouge framboise `#B4234A` (texte blanc AA) ; variantes « soft » pour les badges ; versions éclaircies en sombre (texte foncé). Les niveaux de risque FAIBLE / MOYENNE / FORTE réutilisent vert / orange / rouge. La couleur n'est jamais seule : libellé + icône systématiques. |
| C7 | Tous les couples texte/fond sont vérifiés par `npm run check:contrast` (33 couples × 2 thèmes, tous ≥ AA au moment de la Phase 0). |

## Typographie

| # | Hypothèse |
|---|---|
| T1 | Aucune police de marque n'est indiquée : **Clash Display** (titres, expressive, géométrique comme la case cochée) + **Satoshi** (texte), via Fontshare (gratuites). **JetBrains Mono** pour dates/durées/chiffres tabulaires. **Noto Naskh Arabic** pour les rares mentions de « نظّم » en texte. |
| T2 | Les polices sont chargées depuis les CDN Fontshare / Google Fonts. Pour un déploiement hors ligne, il suffira de les auto-héberger dans `public/fonts` et de remplacer les `<link>` d'`index.html` par des `@font-face`. |

## Technique

| # | Hypothèse |
|---|---|
| S1 | Tailwind **v3.4** (le brief demande un `tailwind.config`, et shadcn/ui y est le plus stable). Les composants shadcn sont écrits à la main dans `src/components/ui` (personnalisés), le fichier `components.json` permet quand même d'utiliser la CLI plus tard. |
| S2 | React 18 → `@react-three/fiber` v8, `@react-three/drei` v9, `@react-three/rapier` v1 (les versions majeures suivantes exigent React 19). |
| S3 | GSAP ≥ 3.13 : tous les plugins (SplitText, Flip, ScrollTrigger) sont inclus gratuitement dans le paquet `gsap`. |
| S4 | Mode démo via **MSW** (`VITE_USE_MOCKS=true`, ou `npm run dev:mock` qui charge `.env.mock`). Le service worker est généré par `npx msw init public --save`. |
| S5 | Port de dev figé à **5173** (`strictPort`) car c'est l'origine autorisée par le CORS du backend. |
| S6 | Le jeton JWT est stocké dans `localStorage` sous la clé `nadhem-token`, uniquement lu/écrit par `src/store/auth.ts` (Phase 1). La préférence de thème : `nadhem-theme` (`light` / `dark` / `system`). |

## Phase 1 — couche API, état, routing, mocks

| # | Hypothèse | Raison |
|---|---|---|
| A1 | L'interface `ApiError` du contrat est exposée sous le nom `ApiErrorBody` ; `ApiError` désigne la **classe** d'erreur levée par le client (status, message, champ). | Éviter le conflit de noms entre le type JSON et la classe. |
| A2 | Les messages d'erreur 400 de la forme `champ: message` sont rattachés au champ du formulaire correspondant ; les autres s'affichent en toast ou en alerte de formulaire. | Le contrat montre `"titre: Le titre de la carte est obligatoire"`. |
| A3 | Erreur réseau (backend arrêté, CORS) → `ApiError` avec `status = 0` et un message explicite. | Le contrat ne couvre pas ce cas. |
| A4 | Login : la réponse texte est acceptée comme JWT si elle a 3 segments ; l'expiration (`exp`) est lue côté client pour déconnecter en amont, mais la validation reste celle du serveur. | Éviter des appels voués au 401. |
| A5 | Sur 401 : jeton + cache + état vidés, puis redirection `/login?expired=1&next=<page>`. Les pages `/verify` et `/invitation` sont accessibles connecté ou non ; `/invitation` renvoie au login puis revient. | — |
| A6 | Réordonnancement de cartes : il n'existe que `PUT /move` (changement de colonne) et `PUT /cards/{id}` (qui porte `ordre`). Un glisser-déposer fait donc `move` si besoin, puis un `PUT` de chaque carte de la colonne d'arrivée dont l'ordre change, avec mise à jour optimiste et rollback. Idem pour les colonnes. | Le contrat n'a pas d'endpoint de réordonnancement groupé. |
| A7 | `PUT /api/planning/cards/{id}` remplaçant tout : l'état complet est **reconstitué depuis le dernier `PlanningResultat`** (durée, prédécesseurs, dates réelles) puis fusionné avec la modification (`buildPlanningRequest`). Pour effacer une valeur, on passe la clé à `undefined`. | Évite d'effacer silencieusement les prédécesseurs en changeant une durée. |
| A8 | Les mutations qui touchent cartes, colonnes, durées, prédécesseurs, risques, jalons ou dates de charte invalident `planning`, `sante`, `synthese` **et les simulations en cache**. | Règle 3.5 + cohérence du simulateur. |
| A9 | Le score SMART en direct est une **requête** (`POST /verification-smart`) avec debounce 500 ms et cache par contenu ; le résultat précédent reste affiché pendant le recalcul. La simulation est aussi traitée comme une requête (rien n'est enregistré). | Pas d'effet de bord côté serveur. |
| A10 | La liste des invitations n'est chargée que pour le RESPONSABLE (sinon 403 attendu). L'entrée « Suivi enseignant » n'apparaît que si `GET /api/enseignant/espaces` renvoie au moins un espace. | — |
| A11 | Assignation : seuls les membres non enseignants sont proposés (`useAssignableMembres`). | Un enseignant ne travaille pas sur les cartes. |
| A12 | Les écrans de la Phase 1 (`components/layout/Interim.tsx`) sont **provisoires mais fonctionnels** : ils servent à vérifier la couche API de bout en bout et seront remplacés phase par phase. | — |

### Mode démo (MSW)

| # | Hypothèse |
|---|---|
| M1 | Les handlers réimplémentent tout le contrat (URL, texte brut pour `/api/auth/*`, codes 400/401/403/404/409, droits par rôle). Les données sont persistées dans `localStorage` (`nadhem-mock-db-v1`) ; `window.nadhemDemo.reset()` restaure le jeu de démo. |
| M2 | Les calculs du mode démo (`src/mocks/compute.ts`) **imitent** le serveur : chemin critique (potentiels au plus tôt / au plus tard en jours ouvrés lun.–ven., sans jours fériés), santé (retard = jours ouvrés entre fin prévue au plus tôt et fin réelle, ou aujourd'hui si la tâche est échue et non terminée), simulation, SMART (5 critères, 1 point chacun), méthode (5 votes). En mode réel, l'interface affiche uniquement les valeurs du serveur. |
| M3 | Comptes de démo (mot de passe `demo1234`) : `yasmine@nadhem.tn` (responsable de l'espace 1, membre de l'espace 2, enseignante de l'espace 3), `karim@nadhem.tn`, `salma@nadhem.tn` (membres), `leila.haddad@nadhem.tn` (enseignante, lecture seule), `mehdi@nadhem.tn`. L'espace « Hackathon ENIT » n'a pas de colonnes pour tester le gabarit. Liens de vérification et d'invitation créés en démo : affichés dans la console. |
| M4 | Le jeu de démo est daté **relativement à aujourd'hui** : santé ORANGE (≈ 14 % de retard, 1 risque fort ouvert), SMART 4/5 (contraintes manquantes), un jalon en retard, une carte « à planifier ». |

## Phase 2 — système de design, authentification, espaces, coque

| # | Hypothèse | Raison |
|---|---|---|
| D1 | Composants shadcn **réécrits** (pas générés par la CLI) dans `components/ui` : boutons à ressort léger (`active:scale`), champs à halo de focus teinté, menus et dialogues sur fond flouté violet, onglets en pilule. Aucun style shadcn par défaut ne subsiste. | Identité propre + pas de réseau requis. |
| D2 | `Field` relie libellé, aide et erreur par `aria-describedby` / `aria-invalid` (render-prop), pour tous les formulaires. | Accessibilité systématique. |
| D3 | Badges métier (`components/domain/badges.tsx`) : rôle, santé, priorité, niveau et statut de risque, statut de jalon — **toujours icône + libellé**, jamais la couleur seule. | Critère d'accessibilité du brief. |
| D4 | **Splash** (apparition GSAP du logo) affiché **une fois par session d'onglet** (`sessionStorage`), au moins 1,4 s, et seulement jusqu'au chargement des polices. Fondu court en reduced-motion. | Spectacle au premier contact sans pénaliser la navigation. |
| D5 | Coque unique : barre latérale repliable (mémorisée) avec « Mes espaces », « Suivi enseignant » (si l'utilisateur suit au moins un espace), sélecteur d'espace et sections de l'espace courant ; tiroir sur mobile. Le changement d'espace conserve la section ouverte. | Navigation latérale demandée au §4. |
| D6 | Barre d'espace collante : nom, rôle, **pastille de santé** (lien vers la vue d'ensemble), bouton d'actualisation discret, menu responsable (renommer / supprimer). Suppression protégée par la saisie du nom de l'espace. | Action irréversible. |
| D7 | Inscription : indicateur de robustesse du mot de passe **informatif** ; seule la règle « 8 caractères minimum » est bloquante (le contrat n'impose rien d'autre). | — |
| D8 | Connexion : une erreur 400 mentionnant la vérification affiche un message dédié « Compte pas encore activé ». Pas de « mot de passe oublié » (aucun endpoint). | Contrat. |
| D9 | Le panneau de marque des écrans d'auth utilise pour l'instant le dégradé statique `fabric-fallback` ; il recevra le fond tissu WebGL en Phase 7. | Un seul contexte WebGL à la fois. |
| D10 | Titres d'onglet par page (`usePageTitle`) : « Section · Espace · nadhem ». | Repère pour les lecteurs d'écran et les onglets multiples. |

## Phase 3 — Kanban

| # | Hypothèse | Raison |
|---|---|---|
| K1 | Pendant un glisser-déposer, l'ordre est géré **localement** (`components/kanban/boardState.ts`, logique pure testée) ; au dépôt, un seul déplacement est envoyé (`PUT /move` si changement de colonne, puis `PUT` des cartes dont l'ordre change). L'ordre local reste affiché jusqu'à ce que le cache change (mise à jour optimiste ou rollback) : aucun saut visuel. | Pas d'endpoint de réordonnancement groupé (A6). |
| K2 | Clavier : **Espace** saisit / dépose une carte, flèches pour la déplacer (y compris entre colonnes), Échap annule ; **Entrée** ouvre le détail. Chaque carte a aussi un menu « Déplacer vers / Monter / Descendre / En haut ». Annonces lecteur d'écran en français. | Alternative clavier au drag & drop exigée. |
| K3 | Les déplacements sans souris (menus, réordonnancement des colonnes) sont animés par **GSAP Flip** ; le drag à la souris utilise les animations natives de dnd-kit + un calque incliné (« carte soulevée »). | Éviter deux systèmes d'animation concurrents sur le même geste. |
| K4 | Confettis aux couleurs de la marque quand une carte **entre** dans une colonne `finale` (pas quand elle s'y déplace). Désactivés en reduced-motion. | Brief §6. |
| K5 | Les colonnes se réordonnent via leur menu (gauche / droite) plutôt qu'en glisser-déposer. | Simplicité et accessibilité ; le contrat n'expose que `PUT /colonnes/{id}`. |
| K6 | Filtres (texte, personne, priorité) côté client ; **le glisser-déposer est suspendu pendant le filtrage** (les index affichés ne correspondraient plus aux index réels). | Éviter des ordres incohérents. |
| K7 | Le détail de carte est un panneau latéral piloté par l'URL (`?carte=42`) : lien partageable et bouton « retour » qui le ferme. | — |
| K8 | Dans le détail : colonne et assignation s'appliquent **immédiatement** ; titre, description, échéance, priorité et planning s'enregistrent par un bouton explicite (barre « Modifications non enregistrées »). | Mélange d'actions instantanées et de saisies longues. |
| K9 | Les cartes qui dépendent déjà (transitivement) de la carte ouverte sont proposées **désactivées** comme prédécesseurs (« créerait une boucle ») ; le serveur reste juge (message affiché sinon). | Prévenir l'erreur avant l'envoi. |
| K10 | Supprimer une colonne : l'interface prévient que **ses cartes seront supprimées** (comportement du mode démo ; à confirmer côté backend). | Le contrat ne précise pas la cascade. |
| K11 | Une carte en colonne finale est affichée barrée et n'est jamais « en retard » ; ailleurs, une échéance dépassée est signalée en rouge **avec le texte « en retard »**. | Pas d'information portée par la seule couleur. |

## Phase 4 — Charte, jalons, risques

| # | Hypothèse | Raison |
|---|---|---|
| C8 | Charte en **5 étapes** (problème · périmètre · objectif et indicateurs · moyens · calendrier), chacune une carte qui se retourne (GSAP, `rotateY`) ; fondu simple en reduced-motion. Le focus passe sur le titre de l'étape à chaque changement. | §6 « carte qui se retourne ». |
| C9 | Enregistrement **progressif** : bouton « Enregistrer », et sauvegarde silencieuse en changeant d'étape s'il y a des modifications. L'onglet Charte reste monté pour ne rien perdre en passant à « Méthode ». | « enregistrement progressif » du contrat. |
| C10 | Les dates de charte vides ne sont **pas envoyées** (le contrat ne prévoit pas `null`) : une date déjà enregistrée ne peut donc pas être effacée depuis l'interface, seulement modifiée. | Limite du contrat, à confirmer côté backend. |
| C11 | Le score SMART affiché est celui de `POST /verification-smart` (brouillon, avec délai de frappe) ; si l'appel échoue, le dernier score connu (celui de la charte enregistrée) reste affiché avec une mention discrète. | Aide non bloquante. |
| C12 | Les **votes** (`votesAgile/Planifiee/Mixte`) ne sont affichés que juste après le questionnaire : la charte ne conserve que la méthode, la justification et les réponses. Les réponses précédentes pré-remplissent le questionnaire. | Contrat. |
| J1 | « Marquer atteint » envoie `dateAtteinte = aujourd'hui` ; « Rouvrir » envoie `null`. Le reste du jalon est renvoyé tel quel (PUT complet). | Contrat (dateAtteinte). |
| J2 | Frise triée par date cible, repère « Aujourd'hui », « prochain jalon » = premier non atteint. | — |
| R1 | La **couleur des zones** de la matrice suit les seuils documentés (1-2 / 3-4 / 6-9) pour dessiner la grille ; les badges de niveau et l'indicateur « fort ouvert » sont **toujours ceux du serveur**. Le formulaire montre la position dans une mini-matrice, sans afficher de niveau calculé côté client. | Règle 3.5 : ne pas recalculer le niveau. |
| R2 | La matrice est un vrai `<table>` (en-têtes de lignes/colonnes) ; la liste en est l'équivalent détaillé. Un filtre masque les risques traités / clos. | Accessibilité. |
| R3 | Le responsable d'un risque est choisi parmi les membres non enseignants. | Le contrat exige seulement qu'il soit membre ; un enseignant ne pilote pas de risque. |

## Phase 5 — Planning (Gantt), santé, simulateur, vue d'ensemble

| # | Hypothèse | Raison |
|---|---|---|
| G1 | Le Gantt place chaque barre **du début au plus tôt à la fin au plus tôt** (jours calendaires affichés, week-ends grisés). La **marge** est la zone hachurée jusqu'à la fin au plus tard ; les tâches critiques n'en ont pas. Toutes les dates viennent du serveur (`components/gantt/ganttLayout.ts` ne fait que positionner). | Règle 3.5 : ne pas recalculer ce que le serveur calcule. |
| G2 | Les dépendances sont tracées à partir de `predecesseurIds` ; un lien est « critique » (rouge lumineux, dessiné en dernier par GSAP) quand ses deux extrémités sont `critique`. Les lignes sont des courbes de Bézier, pas des coudes. | Lisible même quand une tâche commence avant la fin de son prédécesseur. |
| G3 | Les lignes sont triées par date de début au plus tôt (puis fin, puis id), pas dans l'ordre renvoyé par le serveur. | Cascade lisible. |
| G4 | Chaque barre est un **bouton** qui ouvre la carte dans le Kanban (`/kanban?carte=ID`, cf. K7). Le tableau « Détail des tâches » est l'équivalent accessible du diagramme. L'info bulle (hover **et** focus) donne durée, dates au plus tôt / au plus tard, marge, dates réelles. | Alternative clavier / lecteur d'écran exigée. |
| G5 | La période réelle (`dateDebutReelle` → `dateFinReelle`, ou jusqu'à aujourd'hui si la fin manque) est un fin trait teal sous la barre. | Comparer prévu et réalisé sans surcharger. |
| G6 | L'animation d'entrée (barres, puis liens) ne joue qu'**au premier affichage**. Quand les données changent après une mutation, les barres sont simplement repositionnées, sans transition, pour rester alignées avec les liens. | Éviter un décalage barre / lien pendant une animation. |
| G7 | « À planifier » : durée en un clic (1, 2, 3, 5, 10 j) ou saisie libre (1–365). Envoie `PUT /planning/cards/{id}` avec `{ duree }` fusionné à l'état connu (A7) : les prédécesseurs sont conservés. Lecture seule pour l'enseignant. | « moyen rapide de leur donner une durée ». |
| S1 | Cadran de santé : échelle 0–40 % de retard cumulé, repères à 10 % et 25 % (seuils du contrat). **La couleur affichée est celle du serveur** ; les seuils ne servent qu'à dessiner les trois zones. Au-delà de 40 %, l'aiguille reste en butée. | Règle 3.5. |
| S2 | Il n'y a pas de page « Santé » dédiée : le détail (cadran, indicateurs, règle, tâches en retard) est dans la **Vue d'ensemble**, et la pastille de la barre d'espace y renvoie (D6). | Navigation inchangée (§4). |
| M5 | Simulateur : tâche par défaut = première **tâche critique** (sinon la première) ; curseur 1–30 jours + champ numérique jusqu'à 365 ; appel debounce 250 ms (A9). Les phrases de synthèse (« sans effet », « dépasse l'échéance de N j ») reposent uniquement sur `critique`, `differenceJoursOuvres`, `depasseEcheance`, `joursOuvresAuDelaEcheance`, `margeInitiale`. | Rien n'est recalculé côté client. |
| M6 | Le graphique du simulateur est un « avant / après » des **fins** (cercle vide → cercle plein) plutôt qu'un Gantt complet : `SimulationResultat` ne fournit pas les dates de début simulées, et les déduire côté client reviendrait à recalculer le planning. Les marqueurs bougent avec la courbe `--ease-spring` (CSS), sans effet en reduced-motion. | Fidélité au contrat. |
| M7 | « Le chemin critique change » compare les ids de `cheminCritiqueSimule` à ceux de `PlanningResultat.cheminCritique` (égalité d'ensembles). | — |
| V1 | `components/ui/slider.tsx` ajouté (Radix) ; `fx/CountUp` (compteur GSAP, valeur finale directe en reduced-motion) et `fx/RevealGroup` (cascade des éléments `data-reveal` au premier affichage) sont les briques de mouvement des pages de suivi. | Cohérence « l'app = fluidité, pas décoration ». |
| V2 | Le Gantt d'origine utilisait `hsl(var(--border))` : les tokens étant des canaux `R G B`, cela ne rendait rien. Remplacé par `rgb(var(--border))`. Texte des barres : `primary-foreground` / `sante-foreground` (AA) au lieu de `text-white`. | Cohérence avec C4 / C6. |

## Phase 6 — Membres, notes, vue enseignant, 404

| # | Hypothèse | Raison |
|---|---|---|
| B1 | Membres : seul le responsable voit les actions (changer le rôle, retirer) et les invitations. Le **propriétaire** (`Workspace.proprietaireId`) n'a pas de menu d'actions : le serveur refuse de le modifier ou de le retirer. Seuls « Membre » et « Enseignant » sont proposés (le rôle Responsable est réservé au propriétaire). | Règles du `WorkspaceMembreService`. |
| B2 | Invitations : seules les `EN_ATTENTE` peuvent être annulées (bouton avec confirmation) ; les autres statuts sont affichés avec icône + texte. Une erreur sur l'e-mail (400) s'affiche sous le champ. | Pas de couleur seule (§ accessibilité). |
| N1 | Notes : seul l'**auteur** peut modifier ; l'auteur **ou le responsable** peut supprimer (règles du `NoteService`). Les boutons sont masqués sinon, et pour l'enseignant (lecture seule). Ctrl/Cmd + Entrée publie. | Éviter des 403 prévisibles. |
| E1 | Vue enseignant : synthèse en lecture seule, barres qui « poussent » à l'entrée (GSAP, coupé en reduced-motion). Chaque graphique a sa légende chiffrée. Le score SMART de `SmartGauge` est reconstruit à partir de `scoreSmart` (critères non détaillés dans la synthèse). `SyntheseEnseignant.risques.total - ouverts` = « traités ou clos ». | Données limitées au contrat. |
| E2 | Une synthèse en 403/404 affiche la page 404 plutôt qu'une erreur technique. | Ne pas révéler l'existence d'un espace. |
| X1 | 404 dans l'application : version compacte (barre latérale conservée) avec retour à l'espace en cours si on y est ; plein écran hors application. | Garder le contexte. |

## Phase 7 — Landing, Lenis / GSAP, fond tissu WebGL

| # | Hypothèse | Raison |
|---|---|---|
| F1 | `FabricBackground` : WebGL **brut** (un grand triangle, shader de bruit fractal à déformation de domaine). Palette lue sur `--fabric-*` (relue au changement de thème), humeur (agitation + teinte teal / orange / rouge) interpolée par GSAP en 1,8 s. Le canvas est **recréé à chaque montage** et son contexte libéré (`loseContext`) au démontage : un seul contexte à la fois, et compatible StrictMode. | §6, règle « un seul contexte WebGL ». |
| F2 | Trois variantes : `hero` (landing, plein effet, 60 i/s), `calm` (application, opacité 0,6, résolution ×0,7, 30 i/s), `faint` (Kanban et Planning : opacité 0,38, résolution ×0,5, 20 i/s, sans réaction à la souris). Mobile ou ≤ 2 cœurs : 3 octaves de bruit, DPR 1. Rendu en pause quand l'onglet est caché ; reprise après perte de contexte. | « très discret et à faible coût » dans les écrans denses. |
| F3 | Reduced-motion, WebGL indisponible ou scène 3D active : seul reste le dégradé CSS `fabric-fallback`. La Phase 8 doit appeler `usePauseFabric(true)` quand sa scène R3F est affichée. | Un seul contexte à la fois. |
| F4 | Santé → tissu : `WorkspaceLayout` publie la couleur (même requête `useSante` que la pastille) dans `useUiStore.fabricMood`, lue par `AppShell`. Hors espace : ambiance neutre. | Découplage coque / espace. |
| F5 | **Lenis uniquement sur la landing** (synchronisé avec `gsap.ticker` et ScrollTrigger). Dans l'application, le scroll reste natif : dialogues Radix, listes à défilement interne et glisser-déposer s'en trouvent plus fiables. Inactif en reduced-motion. | « fluidité et clarté » dans l'app. |
| F6 | Sections épinglées : écran ≥ 900 px et animations autorisées → section épinglée, 4 panneaux qui se succèdent au scroll (scrub). Sinon (mobile ou reduced-motion) : liste verticale, contenu identique, simple apparition au scroll. | Accessibilité et mobile. |
| F7 | Chiffres clés de la landing = faits du produit (3 rôles, 5 critères SMART, matrice 3×3, 4 méthodes), pas de statistiques inventées. La démo « santé » utilise 6 %, 18 %, 33 % de retard, cohérents avec les seuils 10 % / 25 %. | Honnêteté. |

## Phase 8 — Vue physique des risques, accessibilité, optimisation

| # | Hypothèse | Raison |
|---|---|---|
| R1 | « Vue physique » = 3e onglet de la page Risques. Chaque risque est une bille (Rapier, 2D dans un monde 3D : translations XY et rotation Z seulement), de **rayon** et de **densité** liés au `score`, qui tombe dans le bac du `niveau` **renvoyé par le serveur** (jamais recalculé). Boutons « Secouer » et « Rejouer la chute » ; clic sur une bille ou sur sa pastille dans la liste = saut + fiche. | §6. |
| R2 | Équivalent accessible : la scène est un `role="img"` décrit en texte ; la **liste de boutons** sous la scène sélectionne n'importe quel risque au clavier, et la matrice / la liste classiques restent les vues par défaut. Fiche du risque sélectionné annoncée (`aria-live`). | « la 3D n'est jamais la seule façon ». |
| R3 | Les zones (bacs) sont dessinées en **DOM** sous un canvas transparent, avec les mêmes classes que la matrice (`ZONE_CLASS`) : thème, contrastes et libellés texte sont donc hérités. Caméra orthographique, conteneur à ratio 3:2 fixe pour que DOM et monde restent alignés. | Cohérence et lisibilité. |
| R4 | Un seul contexte WebGL : à l'ouverture de l'onglet, `usePauseFabric(true)` met le tissu au repos (F3) ; à la fermeture, il reprend. Le canvas R3F est démonté (et son contexte libéré) en quittant l'onglet. Physique et rendu sont stoppés quand l'onglet du navigateur est caché. | Règle « un seul contexte actif ». |
| R5 | Reduced-motion : la scène n'est pas lancée d'office ; un bouton « Lancer la scène quand même » laisse l'utilisateur choisir. Sans WebGL : message et repli sur matrice / liste. | Choix de l'utilisateur. |
| R6 | `three`, `@react-three/*` et Rapier ne sont importés que par `RiskPhysicsCanvas`, lui-même chargé en `React.lazy` depuis l'onglet : aucun octet 3D au chargement initial ni sur les autres pages (vérifié par `npm run audit`). | Performance. |
| Q1 | `npm run check` = typecheck + contrastes AA (2 thèmes) + `scripts/audit.mjs` (boutons icône sans nom, `<img>` sans alt, `onClick` sur éléments non interactifs, couleurs figées, `any`, `target=_blank`, focus, GSAP sans reduced-motion, imports 3D statiques). Exceptions documentées dans le script : poignée blanche du Switch, `theme-color` de `store/ui.ts`. | Garde-fous reproductibles. |

## Phase 9 — Démarrage guidé (charte SMART + méthode à la création de l'espace)

| # | Hypothèse | Raison |
|---|---|---|
| O1 | À la création d'un espace, le responsable est envoyé sur `/app/w/:id/demarrage` (et non plus sur le Kanban) : **Cadrage SMART → Méthode → Récapitulatif → « Commencer le travail »** (ouvre le Kanban). Les composants `CharteWizard` et `MethodeQuiz` existants sont réutilisés tels quels. | Idée du porteur du projet. |
| O2 | Pour démarrer il faut **un objectif, la date de début et une méthode** (`lib/charte.ts`). La date de début est exigée par le serveur pour le planning, la santé et le simulateur (« Renseigne la date de début du projet dans la charte »). Le score SMART reste une **aide non bloquante** (règle du dossier) : le récapitulatif affiche les conseils, sans empêcher de commencer. | Cohérent avec le backend. |
| O3 | Le démarrage est **réservé au responsable** (les autres rôles sont renvoyés vers la page Charte). On reprend là où on s'est arrêté (étape initiale calculée d'après la charte). Les étapes suivantes sont verrouillées tant que les précédentes sont incomplètes. | Un seul responsable cadre le projet. |
| O4 | Tant que le cadrage est incomplet, une **bannière** s'affiche dans l'espace : au responsable avec un bouton « Continuer le cadrage », aux autres rôles seulement si la date de début manque (le planning est alors indisponible). Rien n'est bloqué d'office. | Guider sans enfermer. |
