import type { NiveauRisque, Risque } from "@/api/types";

/** Monde 2D rendu en orthographique : trois bacs de 4 unités, de x = -6 à x = 6. */
export const VIEW_W = 12.4;
export const FLOOR_Y = -4;
export const BAC_CENTRE: Record<NiveauRisque, number> = { FAIBLE: -4, MOYENNE: 0, FORTE: 4 };
export const NIVEAUX: NiveauRisque[] = ["FAIBLE", "MOYENNE", "FORTE"];

/** Rayon d'une bille : proportionnel au score (1 à 9). */
export function radiusFor(score: number): number {
  return 0.3 + Math.min(9, Math.max(1, score)) * 0.05;
}

export type Vec3 = [number, number, number];

/**
 * Positions de départ : chaque risque tombe dans le bac de son niveau **renvoyé par le serveur**,
 * les plus gros d'abord, en quinconce au-dessus de la zone visible (la chute fait partie de l'entrée en scène).
 */
export function spawnPositions(risques: Pick<Risque, "id" | "niveau" | "score">[]): Map<number, Vec3> {
  const out = new Map<number, Vec3>();
  for (const niveau of NIVEAUX) {
    const group = risques.filter((r) => r.niveau === niveau).sort((a, b) => b.score - a.score || a.id - b.id);
    group.forEach((r, k) => {
      const col = k % 3;
      const row = Math.floor(k / 3);
      const jitter = ((r.id * 37) % 10) / 100; // déterministe
      out.set(r.id, [BAC_CENTRE[niveau] + (col - 1) * 1.05 + jitter, 5 + row * 1.5 + col * 0.25, 0]);
    });
  }
  return out;
}

/** Vrai si le navigateur sait créer un contexte WebGL. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

export interface ScenePalette {
  FAIBLE: string;
  MOYENNE: string;
  FORTE: string;
  text: string;
  ring: string;
}

function cssRgb(name: string): string {
  const n = getComputedStyle(document.documentElement).getPropertyValue(name).match(/[\d.]+/g)?.slice(0, 3).map(Number);
  return n && n.length === 3 ? `rgb(${n[0]}, ${n[1]}, ${n[2]})` : "rgb(128, 128, 128)";
}

/** Couleurs de la scène lues sur les tokens du thème courant. */
export function readScenePalette(): ScenePalette {
  return { FAIBLE: cssRgb("--sante-vert"), MOYENNE: cssRgb("--sante-orange"), FORTE: cssRgb("--sante-rouge"), text: cssRgb("--sante-foreground"), ring: cssRgb("--foreground") };
}
