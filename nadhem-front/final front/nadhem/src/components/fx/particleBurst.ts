import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";

const PALETTE = ["--teal-400", "--teal-600", "--plum-300", "--plum-500", "--plum-700", "--sante-vert"];

/**
 * Petite explosion de confettis aux couleurs de la marque autour d'un élément (carte terminée).
 * Couche DOM éphémère, aucune dépendance, ignorée en reduced-motion.
 */
export function particleBurst(target: Element, count = 30): void {
  if (prefersReducedMotion()) return;
  const rect = target.getBoundingClientRect();
  if (rect.width === 0) return;

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden";
  document.body.appendChild(layer);

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const parts = Array.from({ length: count }, (_, i) => {
    const s = document.createElement("span");
    const size = gsap.utils.random(4, 9, 1);
    const color = PALETTE[i % PALETTE.length] ?? "--plum-500";
    s.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${size}px;height:${i % 3 === 0 ? size * 1.8 : size}px;margin:-${size / 2}px;border-radius:${i % 3 === 0 ? "2px" : "50%"};background:rgb(var(${color}))`;
    layer.appendChild(s);
    return s;
  });

  gsap
    .timeline({ onComplete: () => layer.remove() })
    .fromTo(
      parts,
      { x: 0, y: 0, scale: 0.4, opacity: 1 },
      {
        x: () => gsap.utils.random(-1, 1) * (rect.width * 0.75 + 40),
        y: () => gsap.utils.random(-1.3, 0.3) * (rect.height + 70),
        rotation: () => gsap.utils.random(-220, 220),
        scale: 1,
        duration: 0.75,
        ease: "expo.out",
      },
    )
    .to(parts, { y: "+=70", opacity: 0, duration: 0.65, ease: "power2.in", stagger: { amount: 0.15, from: "random" } }, "-=0.25");

  // Pulsation de la carte elle-même
  gsap.fromTo(target, { scale: 1 }, { scale: 1.035, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "scale" });
}
