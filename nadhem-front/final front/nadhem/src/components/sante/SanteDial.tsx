import { useRef } from "react";
import type { CouleurSante } from "@/api/types";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SANTE_META } from "@/components/domain/badges";
import { cn } from "@/lib/cn";

const CX = 120;
const CY = 120;
const R = 96;
/** Échelle du cadran : 0 à 40 % de retard cumulé (au-delà, l'aiguille reste en butée). */
const MAX = 40;
/** Seuils documentés du contrat (affichés comme repères ; la couleur, elle, vient du serveur). */
const T_ORANGE = 10;
const T_ROUGE = 25;

const point = (pct: number, radius = R): [number, number] => {
  const theta = Math.PI - (pct / MAX) * Math.PI;
  return [CX + radius * Math.cos(theta), CY - radius * Math.sin(theta)];
};

function arc(from: number, to: number): string {
  const [x0, y0] = point(from);
  const [x1, y1] = point(to);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const GAP = 0.45;
const SEGMENTS: { from: number; to: number; stroke: string }[] = [
  { from: 0, to: T_ORANGE - GAP, stroke: "stroke-sante-vert" },
  { from: T_ORANGE + GAP, to: T_ROUGE - GAP, stroke: "stroke-sante-orange" },
  { from: T_ROUGE + GAP, to: MAX, stroke: "stroke-sante-rouge" },
];

const NEEDLE_FILL: Record<CouleurSante, string> = {
  VERT: "fill-sante-vert stroke-sante-vert",
  ORANGE: "fill-sante-orange stroke-sante-orange",
  ROUGE: "fill-sante-rouge stroke-sante-rouge",
};

/**
 * Cadran demi-circulaire du retard cumulé. L'aiguille se place avec un ressort (GSAP).
 * Les trois zones sont dessinées d'après les seuils documentés ; la couleur de santé affichée est celle du serveur.
 */
export function SanteDial({ pourcent, couleur, className }: { pourcent: number; couleur: CouleurSante; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(MAX, pourcent));
  const angle = (clamped / MAX) * 180 - 90;
  const label = `Retard cumulé de ${pourcent.toFixed(1).replace(".", ",")} %, ${SANTE_META[couleur].label.toLowerCase()}`;

  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      const needle = svg.querySelector("[data-needle]");
      const segs = svg.querySelectorAll("[data-seg]");
      if (!needle) return;
      if (reduced) {
        gsap.set(needle, { rotation: angle, svgOrigin: `${CX} ${CY}` });
        return;
      }
      gsap.fromTo(segs, { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.12, ease: "power2.out" });
      gsap.fromTo(needle, { rotation: -90, svgOrigin: `${CX} ${CY}` }, { rotation: angle, svgOrigin: `${CX} ${CY}`, duration: 1.4, ease: "elastic.out(1, 0.55)", delay: 0.15 });
    },
    { scope: ref, dependencies: [angle, reduced] },
  );

  const ticks: { pct: number; text: string }[] = [
    { pct: 0, text: "0 %" },
    { pct: T_ORANGE, text: "10 %" },
    { pct: T_ROUGE, text: "25 %" },
  ];

  return (
    <svg ref={ref} viewBox="0 0 240 150" role="img" aria-label={label} className={cn("w-full max-w-[22rem]", className)}>
      {SEGMENTS.map((s) => (
        <path key={s.from} data-seg d={arc(s.from, s.to)} fill="none" strokeWidth="16" strokeLinecap="round" className={cn(s.stroke, "opacity-90")} />
      ))}
      {ticks.map((t) => {
        const [x, y] = point(t.pct, R + 20);
        return (
          <text key={t.pct} x={x} y={y + 4} textAnchor="middle" className="fill-muted-foreground text-[10px] font-medium" data-numeric>
            {t.text}
          </text>
        );
      })}
      <g data-needle>
        <line x1={CX} y1={CY} x2={CX} y2={CY - R + 22} strokeWidth="4" strokeLinecap="round" className={NEEDLE_FILL[couleur]} />
        <circle cx={CX} cy={CY} r="9" className={cn(NEEDLE_FILL[couleur], "stroke-card")} strokeWidth="3" />
      </g>
    </svg>
  );
}
