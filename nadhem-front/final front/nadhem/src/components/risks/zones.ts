import type { NiveauRisque } from "@/api/types";

/**
 * Zones de la matrice (présentation de la grille uniquement). Le niveau d'un risque affiché
 * dans les badges est TOUJOURS celui renvoyé par le serveur (`risque.niveau`).
 */
export function zoneOf(probabilite: number, impact: number): NiveauRisque {
  const score = probabilite * impact;
  return score >= 6 ? "FORTE" : score >= 3 ? "MOYENNE" : "FAIBLE";
}

export const ZONE_CLASS: Record<NiveauRisque, string> = {
  FAIBLE: "bg-sante-vert-soft/70",
  MOYENNE: "bg-sante-orange-soft/70",
  FORTE: "bg-sante-rouge-soft/80",
};

export const ZONE_LABEL: Record<NiveauRisque, string> = { FAIBLE: "zone faible", MOYENNE: "zone moyenne", FORTE: "zone forte" };
