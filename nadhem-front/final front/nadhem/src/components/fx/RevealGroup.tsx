import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/cn";

/**
 * Révèle en cascade (fondu + légère montée) les descendants marqués `data-reveal` au premier affichage.
 * Aucune animation en reduced-motion ; le contenu reste dans le DOM et lisible dans tous les cas.
 */
export function RevealGroup({ as, className, children }: { as?: ElementType; className?: string; children: ReactNode }) {
  const Tag = as ?? "div";
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const root = ref.current;
      if (!root || reduced) return;
      const items = root.querySelectorAll("[data-reveal]");
      if (!items.length) return;
      gsap.from(items, { opacity: 0, y: 18, duration: DURATION.slow, ease: EASE.outSoft, stagger: 0.07, clearProps: "opacity,transform" });
    },
    { scope: ref, dependencies: [reduced] },
  );

  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  );
}
