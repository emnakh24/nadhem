import { CheckCircle2, CircleDashed, Loader2 } from "lucide-react";
import type { CharteRequest, SmartResultat } from "@/api/types";
import { useSmartCheck } from "@/hooks/useCharte";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartGauge } from "./SmartGauge";

const LETTRE: Record<string, string> = { Spécifique: "S", Mesurable: "M", Atteignable: "A", Réaliste: "R", Temporel: "T" };

/**
 * Vérification SMART en direct (aide non bloquante) : rien n'est enregistré, le serveur
 * évalue le brouillon après un court délai de frappe.
 */
export function SmartPanel({ draft, fallback }: { draft: CharteRequest; fallback: SmartResultat }) {
  const smart = useSmartCheck(draft);
  const data = smart.data ?? fallback;

  return (
    <aside aria-labelledby="smart-title" className="space-y-5 rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="smart-title" className="font-display text-xl">
            Vérification SMART
          </h2>
          <p className="text-sm text-muted-foreground">Mise à jour pendant que tu écris.</p>
        </div>
        <span aria-live="polite" className="text-xs text-muted-foreground">
          {smart.isFetching ? (
            <span className="inline-flex items-center gap-1">
              <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> Analyse…
            </span>
          ) : null}
        </span>
      </div>

      <div className="flex items-center gap-5">
        <SmartGauge points={data.criteres.map((c) => c.points)} conforme={data.conforme} />
        <div className="space-y-2" aria-live="polite">
          {data.conforme ? (
            <Badge variant="vert">
              <CheckCircle2 aria-hidden /> Objectif conforme
            </Badge>
          ) : (
            <Badge variant="orange">
              {5 - data.score} critère{5 - data.score > 1 ? "s" : ""} à renforcer
            </Badge>
          )}
          <p className="text-sm text-muted-foreground">Un objectif SMART est Spécifique, Mesurable, Atteignable, Réaliste et Temporel.</p>
        </div>
      </div>

      {smart.isError && <p className="text-xs text-muted-foreground">Vérification momentanément indisponible : le dernier résultat connu est affiché.</p>}

      <ul className="space-y-2.5">
        {data.criteres.length === 0
          ? [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)
          : data.criteres.map((c) => {
              const ok = c.points > 0;
              return (
                <li key={c.critere} className={cn("flex gap-3 rounded-lg border p-3", ok ? "border-sante-vert/25 bg-sante-vert-soft/50" : "bg-muted/60")}>
                  <span
                    aria-hidden
                    className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md font-display text-base", ok ? "bg-sante-vert text-sante-foreground" : "bg-card text-muted-foreground")}
                  >
                    {LETTRE[c.critere] ?? c.critere.charAt(0)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      {c.critere}
                      {ok ? <CheckCircle2 aria-label="validé" className="h-4 w-4 text-sante-vert" /> : <CircleDashed aria-label="à améliorer" className="h-4 w-4 text-muted-foreground" />}
                    </p>
                    <p className="text-sm text-muted-foreground">{c.conseil}</p>
                  </div>
                </li>
              );
            })}
      </ul>
    </aside>
  );
}
