import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DURATION } from "@/lib/motion";
import { cn } from "@/lib/cn";

/** Fait « pousser » les éléments [data-grow] de gauche à droite au premier affichage (aucune animation en reduced-motion). */
function useGrow(ref: React.RefObject<HTMLElement>, deps: unknown[]) {
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      const root = ref.current;
      if (!root || reduced) return;
      gsap.from(root.querySelectorAll("[data-grow]"), { scaleX: 0, transformOrigin: "left center", duration: DURATION.slower, ease: "expo.out", stagger: 0.08, clearProps: "transform" });
    },
    { scope: ref, dependencies: [reduced, ...deps] },
  );
}

export interface Segment {
  label: string;
  value: number;
  /** Classes de fond du segment. */
  className: string;
  icon?: ReactNode;
}

/** Barre empilée + légende chiffrée (le sens ne repose jamais sur la couleur seule). */
export function StackedBar({ segments, total, summary }: { segments: Segment[]; total: number; summary: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGrow(ref, [segments.map((s) => s.value).join(",")]);
  return (
    <div ref={ref} className="space-y-3">
      <div role="img" aria-label={summary} className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div key={s.label} data-grow className={cn("h-full first:rounded-l-full last:rounded-r-full", s.className)} style={{ width: `${(s.value / total) * 100}%` }} />
            ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("inline-block h-2.5 w-2.5 rounded-full", s.className)} />
            {s.icon}
            <span className="tabular font-semibold">{s.value}</span>
            <span className="text-muted-foreground">{s.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barres horizontales proportionnelles au maximum (ex. cartes par colonne). */
export function HBarList({ items, unit }: { items: { label: string; value: number }[]; unit: (n: number) => string }) {
  const ref = useRef<HTMLUListElement>(null);
  useGrow(ref as React.RefObject<HTMLElement>, [items.map((i) => i.value).join(",")]);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul ref={ref} className="space-y-3">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate font-medium" title={i.label}>{i.label}</span>
          <span aria-hidden className="h-3 overflow-hidden rounded-full bg-muted">
            <span data-grow className="block h-full rounded-full bg-primary" style={{ width: `${(i.value / max) * 100}%` }} />
          </span>
          <span className="tabular w-24 text-right text-muted-foreground">{unit(i.value)}</span>
        </li>
      ))}
    </ul>
  );
}
