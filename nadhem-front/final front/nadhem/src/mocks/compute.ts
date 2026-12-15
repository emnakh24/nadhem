/**
 * Calculs « côté serveur » du mode démo : chemin critique, santé, simulation, SMART, méthode.
 * Autonome (aucune dépendance) pour pouvoir être testé seul. Ces règles imitent le backend ;
 * en mode réel, c'est TOUJOURS le serveur qui calcule (voir ASSUMPTIONS.md).
 */
import type {
  CharteRequest,
  CouleurSante,
  ISODate,
  MethodeResultat,
  NiveauRisque,
  PlanningResultat,
  ReponsesMethode,
  SimulationResultat,
  SmartResultat,
  StatutJalon,
  TachePlanning,
  TacheRetard,
} from "../api/types";

/* ── Jours ouvrés (dates ISO manipulées en UTC pour éviter tout décalage de fuseau) */

const DAY = 86_400_000;
const toDate = (iso: ISODate) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date): ISODate => d.toISOString().slice(0, 10);
const isWeekend = (d: Date) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

export function todayIso(): ISODate {
  const n = new Date();
  return toIso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
}

export function addCalendarDays(iso: ISODate, n: number): ISODate {
  return toIso(new Date(toDate(iso).getTime() + n * DAY));
}

/** Premier jour ouvré ≥ iso. */
export function nextWorkday(iso: ISODate): ISODate {
  let d = toDate(iso);
  while (isWeekend(d)) d = new Date(d.getTime() + DAY);
  return toIso(d);
}

/** Ajoute n jours ouvrés (n ≥ 0 ou < 0) à un jour ouvré. */
export function addWorkdays(iso: ISODate, n: number): ISODate {
  let d = toDate(iso);
  const step = n >= 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    d = new Date(d.getTime() + step * DAY);
    if (!isWeekend(d)) left--;
  }
  return toIso(d);
}

/** Jours ouvrés de a (exclu) à b (inclus), signé. */
export function workdaysBetween(a: ISODate, b: ISODate): number {
  const start = toDate(a);
  const end = toDate(b);
  const sign = end >= start ? 1 : -1;
  let count = 0;
  let d = start;
  while (sign > 0 ? d < end : d > end) {
    d = new Date(d.getTime() + sign * DAY);
    if (!isWeekend(d)) count++;
  }
  return count * sign;
}

/* ── Chemin critique (méthode des potentiels, unités = jours ouvrés) */

export interface CpmInput {
  id: number;
  titre: string;
  duree: number | null;
  predecesseurIds: number[];
  dateDebutReelle: ISODate | null;
  dateFinReelle: ISODate | null;
}

interface CpmNode {
  es: number;
  ef: number;
  ls: number;
  lf: number;
}

function cpmCore(tasks: { id: number; duree: number; preds: number[] }[]): { nodes: Map<number, CpmNode>; duration: number; order: number[] } {
  const ids = new Set(tasks.map((t) => t.id));
  const byId = new Map(tasks.map((t) => [t.id, { ...t, preds: t.preds.filter((p) => ids.has(p) && p !== t.id) }]));
  // Tri topologique (Kahn) ; les cycles éventuels sont ignorés (tâches restantes ajoutées à la fin)
  const indeg = new Map<number, number>();
  const succ = new Map<number, number[]>();
  for (const t of byId.values()) {
    indeg.set(t.id, t.preds.length);
    for (const p of t.preds) succ.set(p, [...(succ.get(p) ?? []), t.id]);
  }
  const queue = [...byId.keys()].filter((id) => indeg.get(id) === 0).sort((a, b) => a - b);
  const order: number[] = [];
  while (queue.length) {
    const id = queue.shift() as number;
    order.push(id);
    for (const s of succ.get(id) ?? []) {
      indeg.set(s, (indeg.get(s) ?? 0) - 1);
      if (indeg.get(s) === 0) queue.push(s);
    }
  }
  for (const id of byId.keys()) if (!order.includes(id)) order.push(id);

  const nodes = new Map<number, CpmNode>();
  for (const id of order) {
    const t = byId.get(id);
    if (!t) continue;
    const es = Math.max(0, ...t.preds.map((p) => nodes.get(p)?.ef ?? 0));
    nodes.set(id, { es, ef: es + t.duree, ls: 0, lf: 0 });
  }
  const duration = Math.max(0, ...[...nodes.values()].map((n) => n.ef));
  for (const id of [...order].reverse()) {
    const t = byId.get(id);
    const n = nodes.get(id);
    if (!t || !n) continue;
    const succs = succ.get(id) ?? [];
    n.lf = succs.length ? Math.min(...succs.map((s) => nodes.get(s)?.ls ?? duration)) : duration;
    n.ls = n.lf - t.duree;
  }
  return { nodes, duration, order };
}

/** k-ième jour ouvré à partir de start (k = 0 → start). */
const workdayAt = (start: ISODate, k: number) => addWorkdays(start, k);

export function computePlanning(inputs: CpmInput[], projectStart: ISODate | null): PlanningResultat {
  const planned = inputs.filter((t): t is CpmInput & { duree: number } => typeof t.duree === "number" && t.duree > 0);
  const cartesSansDuree = inputs.filter((t) => !(typeof t.duree === "number" && t.duree > 0)).map((t) => ({ id: t.id, titre: t.titre, predecesseurIds: t.predecesseurIds }));
  if (planned.length === 0 || !projectStart) {
    return { debutProjet: projectStart, finProjet: null, cheminCritique: [], taches: [], cartesSansDuree };
  }
  const start = nextWorkday(projectStart);
  const { nodes, duration, order } = cpmCore(planned.map((t) => ({ id: t.id, duree: t.duree, preds: t.predecesseurIds })));
  const byId = new Map(planned.map((t) => [t.id, t]));
  const taches: TachePlanning[] = order.flatMap((id) => {
    const t = byId.get(id);
    const n = nodes.get(id);
    if (!t || !n) return [];
    const marge = n.ls - n.es;
    return [
      {
        id: t.id,
        titre: t.titre,
        duree: t.duree,
        predecesseurIds: t.predecesseurIds.filter((p) => byId.has(p)),
        debutPlusTot: workdayAt(start, n.es),
        finPlusTot: workdayAt(start, n.ef - 1),
        debutPlusTard: workdayAt(start, n.ls),
        finPlusTard: workdayAt(start, n.lf - 1),
        marge,
        critique: marge === 0,
        dateDebutReelle: t.dateDebutReelle,
        dateFinReelle: t.dateFinReelle,
      },
    ];
  });
  taches.sort((a, b) => a.debutPlusTot.localeCompare(b.debutPlusTot) || a.id - b.id);
  return {
    debutProjet: start,
    finProjet: workdayAt(start, duration - 1),
    cheminCritique: taches.filter((t) => t.critique).map((t) => t.id),
    taches,
    cartesSansDuree,
  };
}

/* ── Santé */

export function computeSante(planning: PlanningResultat, risquesFortsOuverts: number, today: ISODate = todayIso()) {
  const tachesEvaluees: TacheRetard[] = [];
  for (const t of planning.taches) {
    const finPrevue = t.finPlusTot;
    const terminee = t.dateFinReelle !== null;
    const echue = finPrevue < today;
    if (!terminee && !echue) continue;
    const reference = t.dateFinReelle ?? today;
    const retardJours = Math.max(0, workdaysBetween(finPrevue, reference));
    tachesEvaluees.push({ id: t.id, titre: t.titre, duree: t.duree, finPrevue, finReelle: t.dateFinReelle, retardJours });
  }
  const sommeRetardsJours = tachesEvaluees.reduce((s, t) => s + t.retardJours, 0);
  const sommeDureesJours = tachesEvaluees.reduce((s, t) => s + t.duree, 0);
  const retardCumulePourcent = sommeDureesJours === 0 ? 0 : Math.round((sommeRetardsJours / sommeDureesJours) * 1000) / 10;
  let couleur: CouleurSante = "ORANGE";
  if (retardCumulePourcent > 25 || risquesFortsOuverts >= 2) couleur = "ROUGE";
  else if (retardCumulePourcent < 10 && risquesFortsOuverts === 0) couleur = "VERT";
  return { couleur, retardCumulePourcent, sommeRetardsJours, sommeDureesJours, risquesFortsOuverts, calculeLe: today, tachesEvaluees };
}

/* ── Simulation */

export function computeSimulation(
  inputs: CpmInput[],
  projectStart: ISODate | null,
  cardId: number,
  retardJours: number,
  echeance: ISODate | null,
): SimulationResultat | { error: string } {
  const initial = computePlanning(inputs, projectStart);
  const cible = initial.taches.find((t) => t.id === cardId);
  if (!cible || !initial.finProjet) return { error: "Cette carte n'a pas de durée : elle ne fait pas partie du planning" };
  const simule = computePlanning(
    inputs.map((t) => (t.id === cardId && t.duree ? { ...t, duree: t.duree + retardJours } : t)),
    projectStart,
  );
  const finSimulee = simule.finProjet ?? initial.finProjet;
  const simById = new Map(simule.taches.map((t) => [t.id, t]));
  const depasse = echeance !== null && finSimulee > echeance;
  return {
    cardId,
    titre: cible.titre,
    retardJours,
    critique: cible.critique,
    margeInitiale: cible.marge,
    finProjetInitiale: initial.finProjet,
    finProjetSimulee: finSimulee,
    differenceJoursOuvres: workdaysBetween(initial.finProjet, finSimulee),
    echeance,
    depasseEcheance: depasse,
    joursOuvresAuDelaEcheance: depasse && echeance ? workdaysBetween(echeance, finSimulee) : 0,
    cheminCritiqueSimule: simule.cheminCritique,
    taches: initial.taches.map((t) => {
      const s = simById.get(t.id) ?? t;
      return {
        id: t.id,
        titre: t.titre,
        finInitiale: t.finPlusTot,
        finSimulee: s.finPlusTot,
        decalageJoursOuvres: workdaysBetween(t.finPlusTot, s.finPlusTot),
        margeSimulee: s.marge,
        critiqueSimulee: s.critique,
      };
    }),
  };
}

/* ── Risques & jalons */

export function niveauRisque(score: number): NiveauRisque {
  if (score >= 6) return "FORTE";
  if (score >= 3) return "MOYENNE";
  return "FAIBLE";
}

export function statutJalon(dateCible: ISODate, dateAtteinte: ISODate | null, today: ISODate = todayIso()): StatutJalon {
  if (dateAtteinte) return "ATTEINT";
  return dateCible < today ? "EN_RETARD" : "A_VENIR";
}

/* ── SMART */

const filled = (s: string | undefined, min = 1) => typeof s === "string" && s.trim().length >= min;

export function computeSmart(c: CharteRequest): SmartResultat {
  const criteres = [
    {
      critere: "Spécifique",
      ok: filled(c.objectif, 25) && filled(c.probleme, 15) && filled(c.perimetreInclus),
      conseil: "Formule un objectif précis (qui, quoi, pour qui) appuyé sur un problème clairement décrit et un périmètre inclus.",
      bravo: "Objectif clair, ancré dans le problème et le périmètre.",
    },
    {
      critere: "Mesurable",
      ok: filled(c.indicateurs) && /\d/.test(c.indicateurs ?? ""),
      conseil: "Ajoute au moins un indicateur chiffré (ex. « 90 % des tests passent », « 50 utilisateurs pilotes »).",
      bravo: "Les indicateurs sont chiffrés.",
    },
    {
      critere: "Atteignable",
      ok: filled(c.ressources, 10),
      conseil: "Décris les ressources disponibles (membres, compétences, outils, budget) pour montrer que l'objectif est à portée.",
      bravo: "Les ressources rendent l'objectif atteignable.",
    },
    {
      critere: "Réaliste",
      ok: filled(c.contraintes, 10) && filled(c.perimetreExclus),
      conseil: "Précise les contraintes et ce qui est exclu du périmètre : c'est ce qui rend le projet réaliste.",
      bravo: "Contraintes et exclusions sont explicites.",
    },
    {
      critere: "Temporel",
      ok: Boolean(c.dateDebut && c.echeance && c.echeance > c.dateDebut),
      conseil: "Renseigne une date de début et une échéance postérieure.",
      bravo: "Le projet est borné dans le temps.",
    },
  ];
  const score = criteres.filter((k) => k.ok).length;
  return {
    score,
    conforme: score === 5,
    criteres: criteres.map((k) => ({ critere: k.critere, points: k.ok ? 1 : 0, conseil: k.ok ? k.bravo : k.conseil })),
  };
}

/* ── Recommandation de méthode */

export function computeMethode(r: ReponsesMethode): MethodeResultat {
  let agile = 0;
  let planif = 0;
  let mixte = 0;
  const vote = (v: "A" | "P" | "M") => (v === "A" ? agile++ : v === "P" ? planif++ : mixte++);
  vote(r.besoins === "EVOLUTIFS" ? "A" : r.besoins === "STABLES" ? "P" : "M");
  vote(r.risque === "ELEVE" ? "A" : r.risque === "FAIBLE" ? "P" : "M");
  vote(r.integrations === "PLUSIEURS_COMPLEXES" ? "P" : "A");
  vote(r.disponibilite === "CONTINUE" ? "A" : r.disponibilite === "FIN_SEULEMENT" ? "P" : "M");
  vote(r.perimetre === "FLEXIBLE" ? "A" : "P");

  let methode: MethodeResultat["methode"];
  let justification: string;
  if (agile >= 3) {
    methode = "AGILE";
    justification = "Besoins évolutifs et client disponible : des itérations courtes avec démonstrations régulières réduiront le risque.";
  } else if (planif >= 3) {
    if (r.integrations === "PLUSIEURS_COMPLEXES") {
      methode = "MODELE_EN_V";
      justification = "Périmètre fixe et intégrations complexes : chaque phase de conception doit avoir sa phase de validation correspondante.";
    } else {
      methode = "PLANIFIEE";
      justification = "Besoins stables et périmètre fixe : un plan séquentiel avec jalons de validation est le plus efficace.";
    }
  } else {
    methode = "HYBRIDE";
    justification = "Les réponses sont partagées : cadre planifié pour les jalons, itérations agiles pour le développement.";
  }
  return { methode, justification, votesAgile: agile, votesPlanifiee: planif, votesMixte: mixte };
}
