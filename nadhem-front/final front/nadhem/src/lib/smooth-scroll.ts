/**
 * Défilement fluide (Lenis) synchronisé avec le ticker GSAP et ScrollTrigger.
 * Réservé aux pages « spectacle » (landing) : dans l'application, le scroll natif reste prioritaire
 * (dialogues Radix, listes à défilement interne, glisser-déposer).
 */
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";
import { prefersReducedMotion } from "./motion";

let current: Lenis | null = null;

/** Démarre Lenis ; renvoie la fonction d'arrêt. Sans effet si l'utilisateur préfère réduire les animations. */
export function startSmoothScroll(): () => void {
  if (prefersReducedMotion() || current) return () => undefined;
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: false });
  current = lenis;
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
    if (current === lenis) current = null;
  };
}

/** Fait défiler jusqu'à un élément (animé avec Lenis, natif sinon). */
export function scrollToSelector(selector: string): void {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  if (current) current.scrollTo(el, { offset: -72, duration: 1.2 });
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  el.focus({ preventScroll: true });
}
