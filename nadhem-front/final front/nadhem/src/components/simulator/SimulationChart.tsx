import { differenceInCalendarDays } from "date-fns";
import { Flame } from "lucide-react";
import type { SimulationResultat } from "@/api/types";
import { formatDateShort, parseISODate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

/** Les marqueurs se déplacent avec la courbe de ressort des tokens (rebond léger) ; pas de transition en reduced-motion. */
const SPRING = "transition-[left,width] duration-slow ease-spring motion-reduce:transition-none";

interface Row {
  key: string;
  label: string;
  initiale: string;
  simulee: string;
  decalage: number;
  critique: boolean;
  projet?: boolean;
}

/**
 * « Avant / après » des fins de tâches : chaque ligne relie la fin initiale (cercle vide) à la fin simulée (cercle plein).
 * Le curseur de retard se répercute en direct ; la ligne rouge verticale est l'échéance de la charte.
 * Toutes les dates et décalages viennent du serveur.
 */
export function SimulationChart({ result }: { result: SimulationResultat }) {
  const rows: Row[] = [
    {
      key: "projet",
      label: "Fin du projet",
      initiale: result.finProjetInitiale,
      simulee: result.finProjetSimulee,
      decalage: result.differenceJoursOuvres,
      critique: result.differenceJoursOuvres > 0,
      projet: true,
    },
    ...[...result.taches]
      .sort((a, b) => b.decalageJoursOuvres - a.decalageJoursOuvres || a.finInitiale.localeCompare(b.finInitiale) || a.id - b.id)
      .map<Row>((t) => ({ key: String(t.id), label: t.titre, initiale: t.finInitiale, simulee: t.finSimulee, decalage: t.decalageJoursOuvres, critique: t.critiqueSimulee })),
  ];

  const all = [...rows.flatMap((r) => [r.initiale, r.simulee]), ...(result.echeance ? [result.echeance] : [])].map(parseISODate).filter((d) => !Number.isNaN(d.getTime()));
  if (all.length === 0) return null;
  const min = all.reduce((a, b) => (b < a ? b : a));
  const max = all.reduce((a, b) => (b > a ? b : a));
  const span = Math.max(1, differenceInCalendarDays(max, min));
  const PAD = 3; // % de marge de chaque côté
  const pos = (iso: string) => PAD + (differenceInCalendarDays(parseISODate(iso), min) / span) * (100 - 2 * PAD);

  const echeanceX = result.echeance ? pos(result.echeance) : null;
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const offset = Math.round((span / (tickCount - 1)) * i);
    const d = new Date(min);
    d.setDate(d.getDate() + offset);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { iso, x: pos(iso) };
  });

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[38rem]">
          {/* Axe */}
          <div className="grid grid-cols-[11rem_1fr] border-b text-xs text-muted-foreground">
            <div className="px-3 py-2 font-semibold uppercase tracking-wider">Tâche</div>
            <div className="relative h-8" aria-hidden>
              {ticks.map((t) => (
                <span key={t.iso} className="tabular absolute top-2 -translate-x-1/2" style={{ left: `${t.x}%` }}>
                  {formatDateShort(t.iso)}
                </span>
              ))}
              {echeanceX !== null && (
                <span className={cn("absolute -top-0.5 -translate-x-1/2 whitespace-nowrap rounded-b-md px-1.5 pb-0.5 pt-1 text-[10px] font-semibold", result.depasseEcheance ? "bg-sante-rouge text-sante-foreground" : "bg-primary text-primary-foreground")} style={{ left: `${echeanceX}%` }}>
                  Échéance
                </span>
              )}
            </div>
          </div>

          <ul>
            {rows.map((r) => {
              const a = pos(r.initiale);
              const b = pos(r.simulee);
              const moved = r.decalage > 0;
              return (
                <li key={r.key} className={cn("grid grid-cols-[11rem_1fr] items-center border-b last:border-b-0", r.projet && "bg-muted/40", !moved && !r.projet && "opacity-60")}>
                  <div className="flex min-w-0 items-center gap-2 px-3 py-2">
                    {r.critique && !r.projet && <Flame aria-hidden className="h-4 w-4 shrink-0 text-sante-rouge" />}
                    <span className={cn("min-w-0 flex-1 truncate text-sm", r.projet ? "font-semibold" : "font-medium")} title={r.label}>
                      {r.label}
                    </span>
                    {r.critique && !r.projet && <span className="sr-only">(critique après simulation)</span>}
                    {moved ? (
                      <Badge variant="rouge" size="sm" className="tabular shrink-0">+{r.decalage} j</Badge>
                    ) : (
                      <span className="shrink-0 text-xs text-muted-foreground">inchangée</span>
                    )}
                  </div>

                  <div className="relative h-11" aria-hidden>
                    {echeanceX !== null && result.depasseEcheance && <div className="absolute inset-y-0 bg-sante-rouge-soft/70" style={{ left: `${echeanceX}%`, right: 0 }} />}
                    {echeanceX !== null && <div className={cn("absolute inset-y-0 w-0.5", result.depasseEcheance ? "bg-sante-rouge" : "bg-primary/60")} style={{ left: `${echeanceX}%` }} />}
                    {/* Trait de décalage */}
                    <div
                      className={cn("absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full", SPRING, r.critique ? "bg-sante-rouge/50" : "bg-primary/40")}
                      style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }}
                    />
                    {/* Avant */}
                    <span className={cn("absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-muted-foreground bg-card", SPRING)} style={{ left: `${a}%` }} />
                    {/* Après */}
                    <span
                      className={cn(
                        "absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow-sm",
                        SPRING,
                        r.critique ? "bg-sante-rouge" : "bg-primary",
                      )}
                      style={{ left: `${b}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground" aria-label="Légende">
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-full border-2 border-muted-foreground bg-card" /> Fin initiale</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-3.5 w-3.5 rounded-full bg-primary" /> Fin simulée</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-sante-rouge text-sante-foreground"><Flame className="h-2 w-2" /></span> Critique après simulation</li>
        {result.echeance && <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-0.5 bg-primary/60" /> Échéance de la charte</li>}
      </ul>
    </div>
  );
}
