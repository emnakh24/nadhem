import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

const R = 52;
const C = 2 * Math.PI * R;
const GAP = 17; // espace entre segments, extrémités arrondies comprises

/** Jauge circulaire à 5 segments (un par critère SMART) + score animé au centre. */
export function SmartGauge({ points, conforme, className }: { points: number[]; conforme: boolean; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const score = points.reduce((s, p) => s + p, 0);
  const seg = C / 5;

  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      const arcs = svg.querySelectorAll<SVGCircleElement>("[data-arc]");
      arcs.forEach((arc, i) => {
        const on = (points[i] ?? 0) > 0;
        gsap.to(arc, { strokeDashoffset: on ? 0 : seg - GAP, duration: reduced ? 0 : 0.7, ease: "expo.out", delay: reduced ? 0 : i * 0.06 });
      });
      const num = svg.querySelector<SVGTextElement>("[data-score]");
      if (num) {
        const obj = { v: Number(num.textContent) || 0 };
        gsap.to(obj, { v: score, duration: reduced ? 0 : 0.6, ease: "power2.out", onUpdate: () => (num.textContent = String(Math.round(obj.v))) });
      }
      if (!reduced && conforme) gsap.fromTo(svg, { scale: 1 }, { scale: 1.06, yoyo: true, repeat: 1, duration: 0.25, ease: "power2.out", transformOrigin: "50% 50%" });
    },
    { scope: ref, dependencies: [points.join(","), conforme, reduced] },
  );

  return (
    <svg ref={ref} viewBox="0 0 128 128" role="img" aria-label={`Score SMART : ${score} sur 5${conforme ? ", conforme" : ""}`} className={cn("h-36 w-36", className)}>
      <g transform="rotate(-90 64 64)">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle
            key={`bg-${i}`}
            cx="64"
            cy="64"
            r={R}
            fill="none"
            strokeWidth="11"
            strokeLinecap="round"
            className="stroke-muted"
            strokeDasharray={`${seg - GAP} ${C}`}
            strokeDashoffset={-i * seg}
          />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={`fg-${i}`} transform={`rotate(${(i * 360) / 5} 64 64)`}>
            <circle
              data-arc
              cx="64"
              cy="64"
              r={R}
              fill="none"
              strokeWidth="11"
              strokeLinecap="round"
              className={conforme ? "stroke-accent" : "stroke-primary"}
              strokeDasharray={`${seg - GAP} ${C}`}
              strokeDashoffset={seg - GAP}
            />
          </g>
        ))}
      </g>
      <text data-score x="64" y="70" textAnchor="middle" className="fill-foreground font-display text-[34px] font-semibold">
        0
      </text>
      <text x="64" y="90" textAnchor="middle" className="fill-muted-foreground text-[11px] font-medium">
        sur 5
      </text>
    </svg>
  );
}
