import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/cn";

/** Révèle les descendants `data-reveal` quand le bloc entre dans l'écran (une seule fois). Sans effet en reduced-motion. */
export function ScrollReveal({ as, className, children }: { as?: ElementType; className?: string; children: ReactNode }) {
  const Tag = as ?? "div";
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const root = ref.current;
      if (!root || reduced) return;
      const items = root.querySelectorAll("[data-reveal]");
      if (!items.length) return;
      gsap.from(items, {
        opacity: 0,
        y: 28,
        duration: DURATION.slower,
        ease: EASE.outSoft,
        stagger: 0.1,
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: root, start: "top 82%", once: true },
      });
    },
    { scope: ref, dependencies: [reduced] },
  );

  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  );
}
