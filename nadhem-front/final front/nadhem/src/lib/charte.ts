import type { Charte } from "@/api/types";

export interface CadrageManque {
  key: "objectif" | "dateDebut" | "methode";
  label: string;
}

/**
 * Ce qu'il faut absolument avoir pour démarrer : un objectif, la date de début (sans elle le serveur refuse
 * planning, santé et simulateur) et une méthode choisie. Le score SMART, lui, reste une aide non bloquante.
 */
export function cadrageManque(c: Charte | undefined): CadrageManque[] {
  if (!c) return [];
  const manque: CadrageManque[] = [];
  if (!c.objectif?.trim()) manque.push({ key: "objectif", label: "L'objectif du projet" });
  if (!c.dateDebut) manque.push({ key: "dateDebut", label: "La date de début" });
  if (!c.methodeRecommandee) manque.push({ key: "methode", label: "La méthode de travail" });
  return manque;
}

export const isCadrageComplet = (c: Charte | undefined): boolean => cadrageManque(c).length === 0;
