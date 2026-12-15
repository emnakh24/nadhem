import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

type Tone = "success" | "error" | "mail";

const ICON: Record<Tone, string[]> = {
  success: ["M38 62 L54 77 L84 46"],
  error: ["M44 44 L76 76", "M76 44 L44 76"],
  mail: ["M36 46 H84 V76 H36 Z", "M36 46 L60 64 L84 46"],
};
const COLOR: Record<Tone, string> = {
  success: "text-sante-vert",
  error: "text-sante-rouge",
  mail: "text-primary",
};

/**
 * Pictogramme de résultat dessiné au trait (cercle puis icône) avec une gerbe de particules
 * pour un succès. Décoratif : le texte voisin porte le message.
 */
export function AnimatedResult({ tone, className }: { tone: Tone; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      const strokes = svg.querySelectorAll<SVGGeometryElement>("[data-draw]");
      if (reduced) {
        gsap.from(svg, { opacity: 0, duration: 0.25 });
        return;
      }
      strokes.forEach((el) => {
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
      });
      const tl = gsap.timeline();
      tl.from(svg, { scale: 0.6, opacity: 0, duration: 0.5, ease: "back.out(1.8)", transformOrigin: "50% 50%" });
      tl.to(strokes, { strokeDashoffset: 0, duration: 0.55, stagger: 0.18, ease: "power2.inOut" }, "-=0.25");
      const sparks = svg.querySelectorAll<SVGCircleElement>("[data-spark]");
      if (sparks.length) {
        tl.fromTo(
          sparks,
          { attr: { r: 0 }, x: 0, y: 0, opacity: 1 },
          {
            attr: { r: 3.5 },
            x: (i: number) => Math.cos((i / sparks.length) * Math.PI * 2) * gsap.utils.random(34, 50),
            y: (i: number) => Math.sin((i / sparks.length) * Math.PI * 2) * gsap.utils.random(34, 50),
            opacity: 0,
            duration: 0.9,
            ease: "expo.out",
          },
          "-=0.35",
        );
      }
    },
    { scope: ref, dependencies: [tone, reduced] },
  );

  return (
    <svg ref={ref} viewBox="0 0 120 120" aria-hidden className={cn("h-28 w-28 overflow-visible", COLOR[tone], className)}>
      <circle cx="60" cy="60" r="46" className="fill-current opacity-10" />
      <circle data-draw cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" transform="rotate(-90 60 60)" />
      {ICON[tone].map((d) => (
        <path key={d} data-draw d={d} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {tone === "success" &&
        Array.from({ length: 12 }, (_, i) => <circle key={i} data-spark cx="60" cy="60" r="0" className={i % 2 ? "fill-accent" : "fill-current"} />)}
    </svg>
  );
}
