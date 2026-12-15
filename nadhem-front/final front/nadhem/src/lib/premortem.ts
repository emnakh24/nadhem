import type { Charte, DecisionLabResultat, Echelle3, Membre, PlanningResultat, Risque, RisqueIdee, RisqueRequest } from "@/api/types";
import { formatDate } from "./dates";

/**
 * Pré-mortem : « imagine que le projet a échoué, pourquoi ? »
 * Les idées de risques viennent de règles simples appliquées aux vraies données du projet (pas d'IA) : toujours
 * disponibles, et chacune explique ce qui la provoque. Une IA facultative peut en ajouter, propres au sujet du projet.
 * Rien n'est enregistré tant que l'étudiant n'ajoute pas l'idée au registre des risques.
 */

export interface PreMortemData {
  charte: Charte | null;
  planning: PlanningResultat;
  risques: Risque[];
  membres: Membre[];
  /** Prévision Monte Carlo (absente si elle n'a pas pu être calculée). */
  prevision: DecisionLabResultat | null;
}

export interface IdeeRisque {
  id: string;
  source: "donnees" | "ia";
  evenement: string;
  cause: string;
  effet: string;
  probabilite: Echelle3;
  impact: Echelle3;
  prevention: string;
  planSecours: string;
  /** Ce qui, dans le projet, provoque l'idée. */
  raison: string;
}

const NB_IDEES_MAX = 8;
const pct = (n: number): string => `${n.toFixed(1).replace(".", ",")} %`;

const ech = (n: number): Echelle3 => (n <= 1 ? 1 : n >= 3 ? 3 : 2);

export const scoreIdee = (i: Pick<IdeeRisque, "probabilite" | "impact">): number => i.probabilite * i.impact;

/** Niveau indicatif (le serveur calcule le niveau officiel quand le risque est ajouté). */
export function niveauIdee(score: number): "fort" | "moyen" | "faible" {
  return score >= 6 ? "fort" : score >= 3 ? "moyen" : "faible";
}

/** Minuscules sans accents, pour comparer des textes. */
export function normaliser(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Vrai si un risque du registre parle déjà de l'un de ces mots. */
function couvert(risques: Risque[], ...mots: string[]): boolean {
  const texte = normaliser(risques.map((r) => `${r.evenement} ${r.cause} ${r.effet}`).join(" "));
  return mots.some((m) => {
    const mot = normaliser(m);
    // Un mot très court (« git ») doit être un mot entier : sinon « digital » le contiendrait.
    return mot.length <= 3 ? new RegExp(`(^|[^a-z0-9])${mot}($|[^a-z0-9])`).test(texte) : texte.includes(mot);
  });
}

export function construireIdees(d: PreMortemData): IdeeRisque[] {
  const idees: IdeeRisque[] = [];
  const proba = d.prevision?.initial.probabiliteAvantEcheance ?? null;
  const echeance = d.charte?.echeance ?? null;
  const taches = d.planning.taches;

  /* 1. Les tâches qui décident de la date de fin */
  const sensibles = (d.prevision?.initial.tachesSensibles ?? [])
    .filter((t) => t.criticitePourcent >= 40)
    .filter((t) => !taches.find((x) => x.id === t.id)?.dateFinReelle)
    .slice(0, 3);
  for (const t of sensibles) {
    if (couvert(d.risques, t.titre)) continue;
    const ecart = t.dureeProbable > 0 ? t.dureePessimiste / t.dureeProbable : 1;
    idees.push({
      id: `tache-${t.id}`,
      source: "donnees",
      evenement: `Retard sur « ${t.titre} »`,
      cause: `Durée très incertaine : de ${t.dureeOptimiste} à ${t.dureePessimiste} jours pour une durée probable de ${t.dureeProbable}.`,
      effet: "La date de fin recule : cette tâche est sur le chemin critique.",
      probabilite: ecart >= 1.8 ? 3 : ecart >= 1.4 ? 2 : 1,
      impact: t.criticitePourcent >= 90 ? 3 : t.criticitePourcent >= 60 ? 2 : 1,
      prevention: "Découper la tâche en petites étapes et la suivre chaque jour.",
      planSecours: "Ajouter un renfort ou réduire le périmètre de cette tâche.",
      raison: `« ${t.titre} » décide de la date de fin dans ${pct(t.criticitePourcent)} des simulations.`,
    });
  }

  /* 2. Les points où plusieurs chemins se rejoignent */
  for (const t of taches.filter((x) => !x.dateFinReelle && x.predecesseurIds.length >= 3).slice(0, 2)) {
    if (couvert(d.risques, t.titre)) continue;
    idees.push({
      id: `convergence-${t.id}`,
      source: "donnees",
      evenement: `Une tâche en amont retarde « ${t.titre} »`,
      cause: `${t.predecesseurIds.length} tâches doivent toutes être terminées avant de commencer.`,
      effet: "Le plus en retard de toutes décale la tâche, puis la fin du projet.",
      probabilite: t.predecesseurIds.length >= 4 ? 3 : 2,
      impact: 2,
      prevention: "Terminer d'abord les tâches amont les plus incertaines et intégrer au fil de l'eau.",
      planSecours: "Livrer une version partielle et finir le reste après.",
      raison: "Quand plusieurs chemins se rejoignent, le moindre retard se propage : c'est pour cela que le Gantt est presque toujours trop optimiste.",
    });
  }

  /* 3. Une échéance trop optimiste */
  if (proba !== null && proba < 80 && !couvert(d.risques, "echeance", "delai")) {
    idees.push({
      id: "echeance",
      source: "donnees",
      evenement: "L'échéance n'est pas tenue",
      cause: "Les durées réelles dépassent les estimations.",
      effet: `Seulement ${pct(proba)} de chances de finir avant le ${formatDate(echeance)}.`,
      probabilite: proba < 50 ? 3 : 2,
      impact: 3,
      prevention: "Tester des décisions avec le Copilot (Meilleur levier) et réduire le périmètre si besoin.",
      planSecours: `Négocier une date plus sûre${d.prevision ? ` (date à 80 % : ${formatDate(d.prevision.initial.fin80)})` : ""}.`,
      raison: `La prévision Monte Carlo donne ${pct(proba)} de chances de finir à temps.`,
    });
  }

  /* 4. Une petite équipe, sans doublure */
  const equipe = d.membres.filter((m) => m.role !== "ENSEIGNANT").length;
  if (equipe > 0 && equipe <= 2 && !couvert(d.risques, "indisponib", "absence", "absent", "malad", "examen")) {
    idees.push({
      id: "equipe",
      source: "donnees",
      evenement: "Un membre est indisponible (examens, maladie, autre cours)",
      cause: `Équipe de ${equipe} personne${equipe > 1 ? "s" : ""} : personne ne peut remplacer l'autre.`,
      effet: "Une tâche critique se retrouve sans personne pour la faire.",
      probabilite: 2,
      impact: 3,
      prevention: "Documenter son travail, faire des revues croisées et planifier autour des examens.",
      planSecours: "Redistribuer les tâches non critiques et prévenir l'enseignant tôt.",
      raison: `Ton équipe compte ${equipe} personne${equipe > 1 ? "s" : ""} : une absence pèse très lourd.`,
    });
  }

  /* 5. Des tâches non estimées */
  if (d.planning.cartesSansDuree.length > 0 && !couvert(d.risques, "estimation", "non estim")) {
    const n = d.planning.cartesSansDuree.length;
    idees.push({
      id: "estimations",
      source: "donnees",
      evenement: "Des tâches non estimées font déraper le planning",
      cause: `${n} carte${n > 1 ? "s" : ""} sans durée : ${n > 1 ? "elles sont invisibles" : "elle est invisible"} dans le planning et les prévisions.`,
      effet: "La vraie date de fin est plus tardive que celle annoncée.",
      probabilite: 2,
      impact: 2,
      prevention: "Estimer toutes les cartes, même grossièrement.",
      planSecours: "Replanifier dès qu'une tâche non estimée démarre.",
      raison: `${n} carte${n > 1 ? "s" : ""} n'ont pas de durée.`,
    });
  }

  /* 6. Un périmètre qui grossit */
  if (d.charte && !d.charte.perimetreExclus.trim() && !couvert(d.risques, "perimetre")) {
    idees.push({
      id: "perimetre",
      source: "donnees",
      evenement: "Le périmètre grossit en cours de route",
      cause: "Rien n'est écrit sur ce qui est exclu du projet.",
      effet: "Des fonctions s'ajoutent sans que le délai bouge.",
      probabilite: 2,
      impact: 2,
      prevention: "Écrire le périmètre exclu dans la charte ; toute demande nouvelle passe par une décision testée.",
      planSecours: "Reporter les ajouts à une version 2.",
      raison: "Le périmètre exclu n'est pas renseigné dans la charte.",
    });
  }

  /* 7. Un classique : perdre son travail */
  if (!couvert(d.risques, "sauvegarde", "perte", "git", "version")) {
    idees.push({
      id: "sauvegarde",
      source: "donnees",
      evenement: "Perte de travail (pas de sauvegarde ni de gestion de versions)",
      cause: "Code et documents dispersés sur des ordinateurs.",
      effet: "Plusieurs jours de travail perdus.",
      probabilite: 1,
      impact: 3,
      prevention: "Utiliser Git avec des commits réguliers et une copie distante.",
      planSecours: "Restaurer depuis le dernier commit et refaire d'abord le plus critique.",
      raison: "Aucun risque de ton registre ne parle de sauvegarde : c'est un grand classique des projets d'étudiants.",
    });
  }

  return idees
    .map((idee, index) => ({ idee, index }))
    .sort((a, b) => scoreIdee(b.idee) - scoreIdee(a.idee) || a.index - b.index)
    .slice(0, NB_IDEES_MAX)
    .map((x) => x.idee);
}

/* ── IA facultative ────────────────────────────────────────────────────── */

/** Résumé du projet envoyé à l'IA : de quoi trouver des causes d'échec propres au sujet. */
export function contextePreMortem(d: PreMortemData): string {
  const c = d.charte;
  const parts: string[] = [];
  if (c?.objectif) parts.push(`Objectif : ${c.objectif.slice(0, 250)}`);
  if (c?.probleme) parts.push(`Problème : ${c.probleme.slice(0, 200)}`);
  if (c?.perimetreInclus) parts.push(`Périmètre inclus : ${c.perimetreInclus.slice(0, 250)}`);
  if (c?.perimetreExclus) parts.push(`Périmètre exclu : ${c.perimetreExclus.slice(0, 150)}`);
  if (c?.contraintes) parts.push(`Contraintes : ${c.contraintes.slice(0, 250)}`);
  if (c?.ressources) parts.push(`Ressources : ${c.ressources.slice(0, 150)}`);
  if (c?.dateDebut || c?.echeance) parts.push(`Période : du ${formatDate(c?.dateDebut)} au ${formatDate(c?.echeance)}`);
  const equipe = d.membres.filter((m) => m.role !== "ENSEIGNANT").length;
  if (equipe > 0) parts.push(`Équipe : ${equipe} personne${equipe > 1 ? "s" : ""}`);
  const titres = d.planning.taches.slice(0, 12).map((t) => t.titre).join(", ");
  if (titres) parts.push(`Tâches : ${titres}`);
  return parts.join(". ").slice(0, 1700);
}

/** Les risques déjà connus (registre + idées affichées), pour que l'IA ne les répète pas. */
export function risquesConnus(d: PreMortemData, idees: IdeeRisque[]): string[] {
  return [...d.risques.map((r) => r.evenement), ...idees.map((i) => i.evenement)].slice(0, 40).map((t) => t.slice(0, 280));
}

/** Transforme les idées de l'IA en idées affichables, sans doublon avec le registre ni avec les idées déjà là. */
export function ideesDeLIa(reponses: RisqueIdee[], d: PreMortemData, deja: IdeeRisque[]): IdeeRisque[] {
  const connus = [...d.risques.map((r) => normaliser(r.evenement)), ...deja.map((i) => normaliser(i.evenement))];
  const out: IdeeRisque[] = [];
  reponses.forEach((r, index) => {
    const cle = normaliser(r.evenement);
    if (!cle || connus.some((k) => k.includes(cle) || cle.includes(k))) return;
    connus.push(cle);
    out.push({
      id: `ia-${Date.now()}-${index}`,
      source: "ia",
      evenement: r.evenement,
      cause: r.cause,
      effet: r.effet,
      probabilite: ech(r.probabilite),
      impact: ech(r.impact),
      prevention: r.prevention,
      planSecours: r.planSecours,
      raison: "Idée proposée par l'IA à partir du résumé de ton projet. À vérifier : c'est à toi de juger si elle est pertinente.",
    });
  });
  return out;
}

/** La demande de création d'un risque dans le registre à partir d'une idée. */
export function versRisqueRequest(i: IdeeRisque): RisqueRequest {
  return {
    evenement: i.evenement,
    cause: i.cause,
    effet: i.effet,
    probabilite: i.probabilite,
    impact: i.impact,
    prevention: i.prevention,
    planSecours: i.planSecours,
  };
}
