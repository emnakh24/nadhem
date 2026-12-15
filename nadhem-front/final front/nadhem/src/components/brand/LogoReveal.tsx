import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { EASE } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Logo, type LogoProps } from "./Logo";

interface LogoRevealProps extends LogoProps {
  /** Délai avant l'animation (s). */
  delay?: number;
  /** Appelé à la fin de l'apparition. */
  onRevealed?: () => void;
}

/**
 * Apparition signature du logo : la case se trace, le coche se dessine, puis la calligraphie
 * نظّم monte en fondu (et le mot « nadhem » pour la version horizontale).
 */
export function LogoReveal({ delay = 0, onRevealed, ...logoProps }: LogoRevealProps) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      if (reduced) {
        gsap.to(svg, { opacity: 1, duration: 0.3, delay, onComplete: onRevealed });
        return;
      }
      const q = <T extends Element>(name: string) => svg.querySelector<T>(`[data-logo="${name}"]`);
      const box = q<SVGPathElement>("box");
      const tick = q<SVGPathElement>("tick");
      const calli = q<SVGPathElement>("calligraphy");
      const word = q<SVGTextElement>("wordmark");

      for (const p of [box, tick]) {
        if (!p) continue;
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      }
      const tl = gsap.timeline({ delay, onComplete: onRevealed });
      tl.set(svg, { opacity: 1 });
      if (box) tl.to(box, { strokeDashoffset: 0, duration: 0.85, ease: "power2.inOut" });
      if (tick) tl.to(tick, { strokeDashoffset: 0, duration: 0.42, ease: "power3.out" }, "-=0.12");
      if (calli) tl.from(calli, { opacity: 0, y: 26, scaleY: 0.92, transformOrigin: "50% 0%", duration: 0.95, ease: EASE.out }, "-=0.2");
      if (word) tl.from(word, { opacity: 0, x: -14, duration: 0.7, ease: EASE.out }, "-=0.6");
    },
    { scope: ref, dependencies: [reduced] },
  );

  return <Logo ref={ref} style={{ opacity: 0 }} {...logoProps} />;
}
