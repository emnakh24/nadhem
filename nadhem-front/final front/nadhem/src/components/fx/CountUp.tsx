import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DURATION } from "@/lib/motion";

interface CountUpProps {
  value: number;
  /** Nombre de décimales affichées. */
  decimals?: number;
  /** Texte accolé au nombre (« j », « % »…), séparé par une espace insécable. */
  suffix?: string;
  /** Affiche « + » devant les valeurs strictement positives. */
  signed?: boolean;
  className?: string;
}

/**
 * Compteur animé (GSAP). Le texte réel est toujours présent dans le DOM ;
 * en reduced-motion la valeur finale s'affiche directement. Repart de la valeur précédente quand elle change.
 */
export function CountUp({ value, decimals = 0, suffix, signed = false, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const nf = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      const render = (n: number) => {
        const rounded = Number(n.toFixed(decimals));
        el.textContent = `${signed && rounded > 0 ? "+" : ""}${nf.format(rounded)}${suffix ? `\u00A0${suffix}` : ""}`;
      };
      if (reduced) {
        render(value);
        previous.current = value;
        return;
      }
      const state = { v: previous.current };
      gsap.to(state, {
        v: value,
        duration: DURATION.slower,
        ease: "power2.out",
        onUpdate: () => render(state.v),
        onComplete: () => {
          render(value);
          previous.current = value;
        },
      });
    },
    { scope: ref, dependencies: [value, decimals, suffix, signed, reduced] },
  );

  return <span ref={ref} className={className} data-numeric />;
}
