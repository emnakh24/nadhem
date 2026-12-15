import { ArrowRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { Risque } from "@/api/types";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { NiveauBadge, StatutRisqueBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Liste détaillée (équivalent accessible de la matrice), triée par score. */
export function RiskList({ risques, canWrite, onEdit, onDelete }: { risques: Risque[]; canWrite: boolean; onEdit: (r: Risque) => void; onDelete: (r: Risque) => void }) {
  return (
    <ul className="space-y-3">
      {risques.map((r) => (
        <li key={r.id}>
          <article aria-labelledby={`risque-${r.id}`} className={cn("rounded-xl border bg-card p-5 shadow-xs", r.fortOuvert && "border-sante-rouge/40")}>
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <NiveauBadge niveau={r.niveau} size="sm" />
                  <StatutRisqueBadge statut={r.statut} />
                  <span className="tabular text-xs text-muted-foreground">
                    Probabilité {r.probabilite} × impact {r.impact} = <strong className="text-foreground">{r.score}</strong>
                  </span>
                </div>
                <h3 id={`risque-${r.id}`} className="font-display text-lg leading-snug">
                  {r.evenement}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {r.responsableNom && (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Avatar nom={r.responsableNom} size="xs" decorative /> {r.responsableNom}
                  </span>
                )}
                {canWrite && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions pour « ${r.evenement} »`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => onEdit(r)}>
                        <Pencil aria-hidden /> Modifier
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => onDelete(r)}>
                        <Trash2 aria-hidden /> Supprimer
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </header>

            {(r.cause || r.effet) && (
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                {r.cause && <span>Cause : {r.cause}</span>}
                {r.cause && r.effet && <ArrowRight aria-hidden className="h-3.5 w-3.5" />}
                {r.effet && <span>Effet : {r.effet}</span>}
              </p>
            )}

            {(r.prevention || r.planSecours) && (
              <details className="group mt-4 rounded-lg bg-muted/60 px-4 py-3 text-sm">
                <summary className="cursor-pointer font-medium marker:text-primary">Plans de prévention et de secours</summary>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold">Prévention</dt>
                    <dd className="mt-0.5 whitespace-pre-line text-muted-foreground">{r.prevention || "—"}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Plan de secours</dt>
                    <dd className="mt-0.5 whitespace-pre-line text-muted-foreground">{r.planSecours || "—"}</dd>
                  </div>
                </dl>
              </details>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Identifié le {formatDate(r.dateCreation)}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
