import { createElement, useRef, type ReactNode } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface RevealTextProps {
  as?: "h1" | "h2" | "h3" | "p";
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Écart entre les mots (s). */
  stagger?: number;
}

/**
 * Titre révélé mot à mot derrière un masque de ligne (SplitText). Le découpage est refait
 * au chargement des polices et au redimensionnement ; le texte reste lisible par les lecteurs d'écran.
 */
export function RevealText({ as = "h2", children, className, delay = 0, stagger = 0.05 }: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (reduced) {
        gsap.from(el, { opacity: 0, duration: 0.3, delay });
        return;
      }
      SplitText.create(el, {
        type: "lines,words",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) => gsap.from(self.words, { yPercent: 115, duration: 0.95, stagger, delay, ease: "expo.out" }),
      });
    },
    { scope: ref, dependencies: [reduced] },
  );

  return createElement(as, { ref, className }, children);
}
