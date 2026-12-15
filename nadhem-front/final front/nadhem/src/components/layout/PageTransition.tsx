import { useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

/** Entrée douce de chaque page (fondu + légère montée ; fondu seul en reduced-motion). */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (!ref.current) return;
      gsap.fromTo(
        ref.current,
        reduced ? { opacity: 0 } : { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: reduced ? 0.15 : 0.5, clearProps: "transform" },
      );
    },
    { dependencies: [pathname, reduced], scope: ref },
  );

  return (
    <div ref={ref} className={cn("min-w-0", className)}>
      {children}
    </div>
  );
}
