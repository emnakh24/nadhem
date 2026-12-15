import type { Charte, DecisionLabResultat, DecisionPrise, Jalon, PlanningResultat, Risque, Sante } from "@/api/types";
import { formatDate, pluralJoursOuvres, workdaysBetween } from "./dates";
import { METHODE_LABEL } from "./labels";

/**
 * Jury virtuel : les questions que le jury pourrait poser, construites à partir des données réelles du projet.
 * Ce sont des règles simples (pas d'IA) : toujours disponible, même sans internet, et chaque question
 * montre ce qui la provoque (le « constat »). Une IA facultative peut ensuite évaluer la réponse de l'étudiant.
 */

export type Gravite = "haute" | "moyenne" | "basse";

export interface QuestionJury {
  id: string;
  categorie: string;
  gravite: Gravite;
  question: string;
  /** Ce qui, dans le projet, provoque la question. */
  constat: string;
  /** Comment bien répondre. */
  piste: string;
}

export interface JuryData {
  charte: Charte | null;
  planning: PlanningResultat;
  sante: Sante | null;
  risques: Risque[];
  jalons: Jalon[];
  decisions: DecisionPrise[];
  /** Prévision Monte Carlo (absente si elle n'a pas pu être calculée). */
  prevision: DecisionLabResultat | null;
}

const pct = (n: number): string => `${n.toFixed(1).replace(".", ",")} %`;
const pluriel = (n: number, mot: string, pl: string = `${mot}s`): string => `${n} ${n > 1 ? pl : mot}`;
const vide = (s: string | null | undefined): boolean => !s || !s.trim();

const ORDRE: Record<Gravite, number> = { haute: 0, moyenne: 1, basse: 2 };

/** Contexte résumé envoyé à l'IA avec la réponse de l'étudiant (assez court pour rester léger). */
export function resumeContexte(d: JuryData): string {
  const p = d.prevision?.initial.probabiliteAvantEcheance;
  const parts: string[] = [];
  if (d.charte?.objectif) parts.push(`Objectif : ${d.charte.objectif.slice(0, 200)}`);
  if (d.charte?.dateDebut || d.charte?.echeance) parts.push(`Période : du ${formatDate(d.charte?.dateDebut)} au ${formatDate(d.charte?.echeance)}`);
  parts.push(`${d.planning.taches.length} tâches planifiées, fin prévue au Gantt : ${formatDate(d.planning.finProjet)}`);
  if (p !== null && p !== undefined) parts.push(`Chances de finir avant l'échéance (Monte Carlo) : ${pct(p)}`);
  if (d.prevision) parts.push(`Date à 80 % de sécurité : ${formatDate(d.prevision.initial.fin80)}`);
  if (d.sante) parts.push(`Santé du projet : ${d.sante.couleur}, retard cumulé ${pct(d.sante.retardCumulePourcent)}`);
  return parts.join(". ").slice(0, 1400);
}

export function construireQuestions(d: JuryData): QuestionJury[] {
  const qs: QuestionJury[] = [];
  const ajouter = (q: QuestionJury) => qs.push(q);
  const echeance = d.charte?.echeance ?? null;
  const fin = d.planning.finProjet;
  const proba = d.prevision?.initial.probabiliteAvantEcheance ?? null;

  /* ── Délai ─────────────────────────────────────────────────────────── */
  if (echeance && fin && fin > echeance) {
    const n = workdaysBetween(echeance, fin);
    ajouter({
      id: "delai-depasse",
      categorie: "Délai",
      gravite: "haute",
      question: `Ton planning se termine le ${formatDate(fin)}, après l'échéance du ${formatDate(echeance)}. Comment comptes-tu tenir le délai ?`,
      constat: `Le Gantt dépasse l'échéance de ${pluralJoursOuvres(n)}.`,
      piste:
        "Propose des décisions concrètes : réduire le périmètre, ajouter des ressources, raccourcir les tâches critiques. " +
        "Montre le Copilot (Meilleur levier) pour chiffrer l'effet de chaque décision.",
    });
  }

  if (proba !== null && proba < 80) {
    const haute = proba < 50;
    ajouter({
      id: "proba-faible",
      categorie: "Délai",
      gravite: haute ? "haute" : "moyenne",
      question: haute
        ? `Ton outil indique seulement ${pct(proba)} de chances de finir à temps. Pourquoi maintenir cette échéance ?`
        : `Tu as ${pct(proba)} de chances de finir à temps. Est-ce suffisant, et quelle marge de sécurité proposes-tu ?`,
      constat: `Prévision Monte Carlo : ${pct(proba)} avant l'échéance${d.prevision ? ` ; date à 80 % : ${formatDate(d.prevision.initial.fin80)}` : ""}.`,
      piste:
        "Explique ce que tu as testé (décisions, leviers) et leur effet. Tu peux aussi proposer une date plus sûre : " +
        `la date à 80 % de sécurité${d.prevision ? ` est le ${formatDate(d.prevision.initial.fin80)}` : ""}.`,
    });
  }

  const sensible = d.prevision?.initial.tachesSensibles[0];
  if (sensible && sensible.criticitePourcent >= 50) {
    ajouter({
      id: "tache-critique",
      categorie: "Chemin critique",
      gravite: "haute",
      question: `« ${sensible.titre} » décide de ta date de fin. Que fais-tu si elle prend du retard ?`,
      constat: `Cette tâche est sur le chemin critique dans ${pct(sensible.criticitePourcent)} des simulations (durées ${sensible.dureeOptimiste}–${sensible.dureeProbable}–${sensible.dureePessimiste} jours).`,
      piste:
        "Parle du suivi de cette tâche en priorité, d'un plan de secours (renfort, simplification) et du risque associé dans ton registre.",
    });
  }

  /* ── Risques ───────────────────────────────────────────────────────── */
  const sansPlan = d.risques.filter((r) => r.fortOuvert && vide(r.planSecours));
  const premier = sansPlan[0];
  if (premier) {
    ajouter({
      id: "risque-sans-plan",
      categorie: "Risques",
      gravite: "haute",
      question: `Le risque fort « ${premier.evenement} » n'a pas de plan de secours. Que fais-tu s'il se réalise ?`,
      constat: `${pluriel(sansPlan.length, "risque fort ouvert", "risques forts ouverts")} sans plan de secours.`,
      piste: "Donne une action de prévention (avant) et un plan de secours (après), avec un responsable. Complète ton registre des risques.",
    });
  }

  const sansResponsable = d.risques.filter((r) => r.statut === "OUVERT" && r.responsableId === null);
  if (sansResponsable.length > 0) {
    ajouter({
      id: "risque-sans-responsable",
      categorie: "Risques",
      gravite: "moyenne",
      question: "Qui surveille tes risques ? Certains n'ont pas de responsable.",
      constat: `${pluriel(sansResponsable.length, "risque ouvert", "risques ouverts")} sans responsable.`,
      piste: "Un risque sans responsable n'est pas suivi : attribue chaque risque à un membre et explique comment il le suit.",
    });
  }

  /* ── Charte ────────────────────────────────────────────────────────── */
  if (!d.charte) {
    ajouter({
      id: "charte-absente",
      categorie: "Charte",
      gravite: "haute",
      question: "Où est la charte de ton projet ? Comment as-tu défini l'objectif et le périmètre ?",
      constat: "La charte n'est pas renseignée.",
      piste: "Renseigne la charte : problème, périmètre inclus et exclu, objectif, indicateurs, ressources, contraintes, dates.",
    });
  } else {
    const faibles = d.charte.verificationSmart.criteres.filter((c) => c.points === 0);
    const critere = faibles[0];
    if (critere) {
      ajouter({
        id: "objectif-smart",
        categorie: "Charte",
        gravite: d.charte.verificationSmart.score <= 3 ? "haute" : "moyenne",
        question: `Ton objectif est-il vraiment SMART ? Le critère « ${critere.critere} » semble faible.`,
        constat: `Score SMART : ${d.charte.verificationSmart.score} sur 5. ${critere.conseil}`,
        piste: `Reformule l'objectif avec un chiffre, une échéance et un résultat mesurable. Conseil de l'outil : ${critere.conseil}`,
      });
    }
    if (vide(d.charte.perimetreExclus)) {
      ajouter({
        id: "perimetre-exclu",
        categorie: "Charte",
        gravite: "moyenne",
        question: "Qu'est-ce qui n'est PAS dans ton projet ? Comment évites-tu que le périmètre grossisse ?",
        constat: "Le périmètre exclu n'est pas renseigné.",
        piste: "Liste ce que tu exclus volontairement (fonctions, cas d'usage) : c'est ce qui protège le délai.",
      });
    }
    if (d.charte.methodeRecommandee === null || vide(d.charte.justificationMethode)) {
      ajouter({
        id: "methode-non-justifiee",
        categorie: "Méthode",
        gravite: "moyenne",
        question: "Quelle méthode de gestion de projet as-tu choisie, et pourquoi ?",
        constat: d.charte.methodeRecommandee === null ? "Aucune méthode n'a été recommandée dans la charte." : "Le choix de la méthode n'est pas justifié.",
        piste: "Utilise le questionnaire de la page Méthode : stabilité des besoins, niveau de risque, intégrations, disponibilité, périmètre.",
      });
    } else {
      ajouter({
        id: "methode-choisie",
        categorie: "Méthode",
        gravite: "basse",
        question: `Pourquoi la méthode « ${METHODE_LABEL[d.charte.methodeRecommandee]} » et pas une autre ?`,
        constat: `Méthode recommandée : ${METHODE_LABEL[d.charte.methodeRecommandee]}.`,
        piste: `Appuie-toi sur ta justification : ${d.charte.justificationMethode ?? ""}. Cite une méthode écartée et pourquoi.`,
      });
    }
  }

  /* ── Planning et estimations ───────────────────────────────────────── */
  if (d.planning.cartesSansDuree.length > 0) {
    ajouter({
      id: "taches-sans-duree",
      categorie: "Planning",
      gravite: "moyenne",
      question: "Comment peux-tu planifier le projet alors que certaines tâches n'ont pas de durée ?",
      constat: `${pluriel(d.planning.cartesSansDuree.length, "carte")} sans durée, donc hors du planning et des prévisions.`,
      piste: "Estime toutes les tâches, même grossièrement : une estimation imparfaite vaut mieux que pas d'estimation.",
    });
  }

  const parDefaut = d.planning.taches.filter((t) => !t.dateFinReelle && t.dureeOptimiste == null && t.dureePessimiste == null);
  if (d.prevision && parDefaut.length > 0) {
    ajouter({
      id: "estimations-par-defaut",
      categorie: "Estimations",
      gravite: "basse",
      question: "Comment as-tu choisi les durées optimiste et pessimiste de tes tâches ? Sur quelle base ?",
      constat: `${pluriel(parDefaut.length, "tâche")} utilise${parDefaut.length > 1 ? "nt" : ""} les valeurs par défaut (−20 % et +50 %).`,
      piste: "Explique ta source : expérience passée, avis du binôme, tâches similaires. Les valeurs par défaut sont une hypothèse à affiner.",
    });
  }

  /* ── Suivi : santé, jalons, décisions ──────────────────────────────── */
  if (d.sante && d.sante.couleur !== "VERT") {
    const rouge = d.sante.couleur === "ROUGE";
    ajouter({
      id: "sante",
      categorie: "Suivi",
      gravite: rouge ? "haute" : "moyenne",
      question: `Ton indicateur de santé est ${rouge ? "rouge" : "orange"}. Quelles actions as-tu prises ?`,
      constat: `Retard cumulé : ${pct(d.sante.retardCumulePourcent)} (${pluralJoursOuvres(d.sante.sommeRetardsJours)}) ; ${pluriel(d.sante.risquesFortsOuverts, "risque fort ouvert", "risques forts ouverts")}.`,
      piste: "Cite les décisions appliquées (historique Decision Lab), les tâches en retard et ce que tu as changé pour rattraper.",
    });
  }

  const retards = d.jalons.filter((j) => j.statut === "EN_RETARD");
  const jalonRetard = retards[0];
  if (jalonRetard) {
    ajouter({
      id: "jalon-retard",
      categorie: "Suivi",
      gravite: "moyenne",
      question: `Le jalon « ${jalonRetard.nom} » est en retard. Quelles conséquences sur la suite du projet ?`,
      constat: `${pluriel(retards.length, "jalon")} en retard.`,
      piste: "Explique l'impact sur les tâches liées, ce que tu replanifies et comment tu préviens l'équipe ou le client.",
    });
  } else if (d.jalons.length === 0) {
    ajouter({
      id: "aucun-jalon",
      categorie: "Suivi",
      gravite: "basse",
      question: "Comment sais-tu que le projet avance dans la bonne direction ? Tu n'as défini aucun jalon.",
      constat: "Aucun jalon n'est défini.",
      piste: "Un jalon est un point de contrôle sans durée (validation, livraison). Ajoute-en 2 ou 3 à des moments clés.",
    });
  }

  const decision = d.decisions[0];
  if (decision) {
    ajouter({
      id: "decision-appliquee",
      categorie: "Décisions",
      gravite: "basse",
      question: `Tu as appliqué ${pluriel(d.decisions.length, "décision")} avec Decision Lab, par exemple « ${decision.titreCarte} » de ${decision.ancienneDuree} à ${decision.nouvelleDuree} jours. Était-ce réaliste ?`,
      constat: `${pluriel(d.decisions.length, "décision appliquée", "décisions appliquées")}.`,
      piste: "L'effet affiché est une prévision au moment du choix. Justifie la faisabilité : renfort, simplification du périmètre, meilleure organisation.",
    });
  }

  /* ── Ton innovation : toujours posées ─────────────────────────────── */
  const pTexte = proba !== null ? pct(proba) : "47 %";
  ajouter({
    id: "inno-probabilite",
    categorie: "Ton innovation",
    gravite: "moyenne",
    question: `Que signifie « ${pTexte} de chances de finir à temps » ?`,
    constat: "Question sur Decision Lab : le jury voudra vérifier que tu comprends ta propre fonctionnalité.",
    piste:
      "Le projet est rejoué 1000 fois avec des durées tirées au hasard entre l'optimiste et le pessimiste. " +
      `${pTexte} des simulations finissent à l'échéance ou avant. Ce n'est pas une promesse, c'est une probabilité.`,
  });
  ajouter({
    id: "inno-gantt",
    categorie: "Ton innovation",
    gravite: "moyenne",
    question: "Pourquoi ton Gantt donne une date, alors que ton outil donne une probabilité ?",
    constat: "Question sur la différence entre planning classique et simulation.",
    piste:
      "Le Gantt suppose chaque tâche exactement à sa durée probable. Or plusieurs chemins se rejoignent et un retard est plus grand qu'un gain " +
      "(le pessimiste est plus loin que l'optimiste) : le Gantt est presque toujours trop optimiste. Dans mon projet de test, il annonçait le 2 mars avec environ 9 % de chances d'y arriver.",
  });
  ajouter({
    id: "inno-estimations",
    categorie: "Ton innovation",
    gravite: "moyenne",
    question: "Si tes durées optimiste et pessimiste sont fausses, que valent tes prévisions ?",
    constat: "Question sur la fiabilité du modèle.",
    piste:
      "Le résultat dépend des estimations : de mauvaises entrées donnent une mauvaise prévision. Par défaut −20 % et +50 %, à affiner avec l'expérience, " +
      "et la prévision se relance à chaque changement.",
  });
  ajouter({
    id: "inno-graine",
    categorie: "Ton innovation",
    gravite: "basse",
    question: "Pourquoi comparer deux décisions avec les mêmes tirages au hasard ?",
    constat: "Question sur la méthode de comparaison de Decision Lab.",
    piste:
      "Pour que la différence vienne uniquement de la décision, pas de la chance. Avec des tirages différents, deux lancements donneraient quelques points d'écart même sans rien changer.",
  });
  ajouter({
    id: "inno-ia",
    categorie: "Ton innovation",
    gravite: "basse",
    question: "Ton copilote invente-t-il des chiffres ?",
    constat: "Question sur la fiabilité du Copilot.",
    piste:
      "Non : les chiffres viennent du moteur de simulation, et chaque réponse montre ses preuves (nombre de simulations, tirages). Le mode Meilleur levier marche sans IA ; " +
      "l'IA, quand elle est activée, sert seulement à évaluer ta réponse d'entraînement.",
  });
  ajouter({
    id: "inno-limites",
    categorie: "Ton innovation",
    gravite: "moyenne",
    question: "Quelles sont les limites de ton modèle ?",
    constat: "Une question très fréquente : sois honnête sur les limites.",
    piste:
      "Les durées des tâches sont tirées indépendamment (pas de corrélation) ; il n'y a pas de capacité par membre (réaffecter une tâche n'est pas simulé) ; " +
      "seuls les week-ends sont exclus (pas les jours fériés) ; le résultat est une estimation qui varie de quelques points d'un lancement à l'autre.",
  });

  /* ── Cours ─────────────────────────────────────────────────────────── */
  ajouter({
    id: "cours-chemin-critique",
    categorie: "Cours",
    gravite: "basse",
    question: "Quelle est la différence entre le chemin critique et la marge d'une tâche ?",
    constat: "Question de cours, liée à ton Gantt.",
    piste:
      "Le chemin critique est la suite de tâches qui détermine la date de fin : marge nulle, tout retard retarde le projet. " +
      "La marge est le retard qu'une tâche peut prendre sans décaler la fin.",
  });
  ajouter({
    id: "cours-jalon",
    categorie: "Cours",
    gravite: "basse",
    question: "Quelle différence entre un jalon et une tâche ?",
    constat: "Question de cours.",
    piste: "Une tâche a une durée et du travail ; un jalon est un point de contrôle sans durée (validation, livraison) qui marque un cap.",
  });

  // Plus grave d'abord ; à gravité égale, l'ordre d'écriture est conservé.
  return qs.map((q, i) => ({ q, i })).sort((a, b) => ORDRE[a.q.gravite] - ORDRE[b.q.gravite] || a.i - b.i).map((x) => x.q);
}
