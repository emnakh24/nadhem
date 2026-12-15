import { Fragment, useRef } from "react";
import { CheckCircle2, Clock, MoreHorizontal, OctagonAlert, Pencil, RotateCcw, Trash2 } from "lucide-react";
import type { Jalon, StatutJalon } from "@/api/types";
import { toJalonRequest } from "@/api/jalons";
import { useUpdateJalon } from "@/hooks/useJalons";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatDate, formatRelative, todayISO } from "@/lib/dates";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { StatutJalonBadge } from "@/components/domain/badges";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const NODE: Record<StatutJalon, { cls: string; Icon: typeof Clock }> = {
  A_VENIR: { cls: "border-plum-300 bg-card text-primary dark:border-plum-600", Icon: Clock },
  ATTEINT: { cls: "border-sante-vert bg-sante-vert text-sante-foreground", Icon: CheckCircle2 },
  EN_RETARD: { cls: "border-sante-rouge bg-sante-rouge text-sante-foreground", Icon: OctagonAlert },
};

interface TimelineProps {
  wsId: number;
  jalons: Jalon[];
  canWrite: boolean;
  onEdit: (j: Jalon) => void;
  onDelete: (j: Jalon) => void;
}

/** Frise verticale des jalons ; la ligne se dessine à l'entrée, un repère marque aujourd'hui. */
export function JalonTimeline({ wsId, jalons, canWrite, onEdit, onDelete }: TimelineProps) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const update = useUpdateJalon(wsId);
  const today = todayISO();
  const todayIndex = jalons.findIndex((j) => j.dateCible >= today);
  const nextId = jalons.find((j) => j.statut !== "ATTEINT")?.id;

  useGSAP(
    () => {
      if (!ref.current || reduced) return;
      gsap.from(ref.current.querySelector("[data-line]"), { scaleY: 0, transformOrigin: "50% 0%", duration: 1.1, ease: "expo.out" });
      gsap.from(ref.current.querySelectorAll("[data-item]"), { opacity: 0, x: 24, duration: 0.6, stagger: 0.08, delay: 0.15, clearProps: "opacity,transform" });
    },
    { scope: ref, dependencies: [jalons.length] },
  );

  const setAtteint = (j: Jalon, atteint: boolean) => update.mutate({ id: j.id, body: toJalonRequest(j, { dateAtteinte: atteint ? today : null }) });

  const todayMarker = (
    <li aria-label={`Aujourd'hui, ${formatDate(today)}`} className="relative flex items-center gap-4 py-1 pl-14">
      <span aria-hidden className="absolute left-[19px] h-3 w-3 -translate-x-1/2 rounded-full bg-accent ring-4 ring-accent/25" />
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">Aujourd'hui · {formatDate(today)}</span>
    </li>
  );

  return (
    <ol ref={ref} className="relative space-y-5">
      <span data-line aria-hidden className="absolute bottom-2 left-[19px] top-2 w-0.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-primary via-brand-secondary to-plum-200 dark:to-plum-800" />
      {jalons.map((j, i) => {
        const { cls, Icon } = NODE[j.statut];
        return (
          <Fragment key={j.id}>
            {i === todayIndex && todayMarker}
            <li data-item className="relative pl-14">
              <span aria-hidden className={cn("absolute left-0 top-4 grid h-10 w-10 place-items-center rounded-full border-2 shadow-sm", cls)}>
                <Icon className="h-5 w-5" />
              </span>
              <article
                aria-labelledby={`jalon-${j.id}`}
                className={cn("rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md", j.id === nextId && "border-primary/40 ring-1 ring-primary/20")}
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatutJalonBadge statut={j.statut} />
                      {j.id === nextId && <span className="text-xs font-semibold uppercase tracking-wider text-primary">Prochain jalon</span>}
                    </div>
                    <h3 id={`jalon-${j.id}`} className="font-display text-xl">
                      {j.nom}
                    </h3>
                    <p className="tabular text-sm text-muted-foreground">
                      Cible : {formatDate(j.dateCible)} ({formatRelative(j.dateCible)})
                      {j.dateAtteinte && ` · atteint le ${formatDate(j.dateAtteinte)}`}
                    </p>
                  </div>
                  {canWrite && (
                    <div className="flex items-center gap-1">
                      {j.statut === "ATTEINT" ? (
                        <Button variant="ghost" size="sm" onClick={() => setAtteint(j, false)}>
                          <RotateCcw aria-hidden /> Rouvrir
                        </Button>
                      ) : (
                        <Button variant="secondary" size="sm" onClick={() => setAtteint(j, true)}>
                          <CheckCircle2 aria-hidden /> Marquer atteint
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions pour « ${j.nom} »`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => onEdit(j)}>
                            <Pencil aria-hidden /> Modifier
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => onDelete(j)}>
                            <Trash2 aria-hidden /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </header>
                {(j.conditionPassage || j.livrablesLies) && (
                  <dl className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
                    {j.conditionPassage && (
                      <div>
                        <dt className="font-medium text-muted-foreground">Condition de passage</dt>
                        <dd className="mt-0.5 whitespace-pre-line">{j.conditionPassage}</dd>
                      </div>
                    )}
                    {j.livrablesLies && (
                      <div>
                        <dt className="font-medium text-muted-foreground">Livrables</dt>
                        <dd className="mt-0.5 whitespace-pre-line">{j.livrablesLies}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </article>
            </li>
          </Fragment>
        );
      })}
      {todayIndex === -1 && todayMarker}
    </ol>
  );
}
