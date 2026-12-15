import { useRef } from "react";
import type { Risque } from "@/api/types";
import { ECHELLE_LABEL } from "@/lib/labels";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import { ZONE_CLASS, ZONE_LABEL, zoneOf } from "./zones";

const LEVELS = [3, 2, 1] as const;
const IMPACTS = [1, 2, 3] as const;

/**
 * Matrice probabilité × impact sous forme de vrai tableau (en-têtes de lignes et de colonnes) :
 * chaque risque est un bouton qui ouvre sa fiche.
 */
export function RiskMatrix({ risques, onSelect }: { risques: Risque[]; onSelect?: (r: Risque) => void }) {
  const ref = useRef<HTMLTableElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (!ref.current || reduced) return;
      gsap.from(ref.current.querySelectorAll("[data-cell]"), { opacity: 0, scale: 0.94, duration: 0.5, stagger: { each: 0.04, from: "end" }, clearProps: "opacity,transform" });
      gsap.from(ref.current.querySelectorAll("[data-chip]"), { opacity: 0, y: 8, duration: 0.4, stagger: 0.03, delay: 0.35, clearProps: "opacity,transform" });
    },
    { scope: ref, dependencies: [risques.length] },
  );

  return (
    <div className="overflow-x-auto">
      <table ref={ref} className="w-full min-w-[640px] border-separate border-spacing-2">
        <caption className="sr-only">Matrice des risques : probabilité en lignes, impact en colonnes</caption>
        <thead>
          <tr>
            <td className="w-28" />
            {IMPACTS.map((i) => (
              <th key={i} scope="col" className="pb-1 text-left text-sm font-semibold">
                Impact {ECHELLE_LABEL[i].toLowerCase()} <span className="tabular text-muted-foreground">({i})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LEVELS.map((p) => (
            <tr key={p}>
              <th scope="row" className="pr-2 text-left align-middle text-sm font-semibold">
                Probabilité {ECHELLE_LABEL[p].toLowerCase()} <span className="tabular text-muted-foreground">({p})</span>
              </th>
              {IMPACTS.map((i) => {
                const zone = zoneOf(p, i);
                const inCell = risques.filter((r) => r.probabilite === p && r.impact === i);
                return (
                  <td key={i} data-cell className={cn("h-40 w-1/3 rounded-xl border border-border/50 p-2.5 align-top", ZONE_CLASS[zone])}>
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span className="tabular">
                        {p} × {i} = {p * i}
                      </span>
                      <span className="sr-only">{ZONE_LABEL[zone]}</span>
                      {inCell.length > 0 && (
                        <span className="tabular rounded-full bg-card px-2 py-0.5">
                          {inCell.length} risque{inCell.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <ul className="space-y-1.5">
                      {inCell.map((r) => {
                        const inactif = r.statut === "CLOS" || r.statut === "TRAITE";
                        const chipClass = cn(
                          "block w-full rounded-md border bg-card px-2.5 py-1.5 text-left text-sm shadow-xs",
                          onSelect && "transition-[box-shadow,transform] duration-fast hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          inactif && "opacity-70",
                          r.fortOuvert && "border-sante-rouge/50",
                        );
                        const content = (
                          <>
                            <span className="line-clamp-2 font-medium">{r.evenement}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {r.statut === "OUVERT" ? "Ouvert" : r.statut === "TRAITE" ? "Traité" : r.statut === "SURVENU" ? "Survenu" : "Clos"}
                              {r.responsableNom ? ` · ${r.responsableNom}` : ""}
                            </span>
                          </>
                        );
                        return (
                          <li key={r.id} data-chip>
                            {onSelect ? (
                              <button type="button" onClick={() => onSelect(r)} className={chipClass}>
                                {content}
                              </button>
                            ) : (
                              <span className={chipClass}>{content}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
