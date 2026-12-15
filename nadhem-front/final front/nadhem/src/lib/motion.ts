/**
 * Tokens de mouvement côté JS (miroir de tokens.css) et utilitaires sans dépendance.
 * L'enregistrement des plugins GSAP et la synchro Lenis ↔ ticker arrivent en Phase 7 (lib/motion-gsap.ts).
 */

export const DURATION = {
  instant: 0.09,
  fast: 0.16,
  base: 0.26,
  slow: 0.48,
  slower: 0.9,
} as const;

/** Easings GSAP correspondant aux courbes CSS des tokens. */
export const EASE = {
  out: "expo.out",
  outSoft: "power3.out",
  inOut: "power2.inOut",
  spring: "back.out(1.6)",
  elastic: "elastic.out(1, 0.55)",
} as const;

export type DurationToken = keyof typeof DURATION;
export type EaseToken = keyof typeof EASE;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** Vrai si l'utilisateur a demandé à réduire les animations. Sûr côté serveur/tests. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCED_QUERY).matches;
}

/** S'abonne aux changements de la préférence ; renvoie la fonction de désabonnement. */
export function onReducedMotionChange(cb: (reduced: boolean) => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const mql = window.matchMedia(REDUCED_QUERY);
  const handler = (e: MediaQueryListEvent) => cb(e.matches);
  mql.addEventListener("change", handler);
  return () => mql.removeEventListener("change", handler);
}

/** Durée effective : quasi nulle en reduced-motion, sinon le token. */
export function duration(token: DurationToken): number {
  return prefersReducedMotion() ? 0.12 : DURATION[token];
}

/** Lit une couleur de token CSS (« R G B ») et la renvoie normalisée [0..1] — utilisé par le shader tissu. */
export function readCssColor(varName: string, el: Element = document.documentElement): [number, number, number] {
  const raw = getComputedStyle(el).getPropertyValue(varName).trim();
  const parts = raw.split(/\s+/).map(Number);
  const [r = 0, g = 0, b = 0] = parts.every((n) => Number.isFinite(n)) ? parts : [0, 0, 0];
  return [r / 255, g / 255, b / 255];
}
