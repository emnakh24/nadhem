import { Link } from "react-router-dom";
import { CalendarRange, Flame, KanbanSquare } from "lucide-react";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { usePlanning } from "@/hooks/usePlanning";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate, formatDateShort } from "@/lib/dates";
import { GanttChart } from "@/components/gantt/GanttChart";
import { ToPlanPanel } from "@/components/gantt/ToPlanPanel";
import { CountUp } from "@/components/fx/CountUp";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { workspacePath } from "@/components/layout/nav";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function Stat({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div data-reveal className="rounded-xl border bg-card px-5 py-4 shadow-xs">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-display text-display-sm tabular">{children}</dd>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function PlanningPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Planning", useWorkspaceStore((s) => s.nom));
  const { canWrite } = usePermissions();
  const planning = usePlanning(wsId);

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Suivi du projet"
        title="Planning"
        description="Les tâches, leurs dates calculées au plus tôt et le chemin critique : celui dont aucun retard n'est permis."
        actions={
          planning.data && (
            <Badge variant="soft">
              <CalendarRange aria-hidden /> {planning.data.taches.length} tâche{planning.data.taches.length > 1 ? "s" : ""} planifiée{planning.data.taches.length > 1 ? "s" : ""}
            </Badge>
          )
        }
      />

      <QueryState
        query={planning}
        isEmpty={(p) => p.taches.length === 0 && p.cartesSansDuree.length === 0}
        empty={
          <EmptyBlock
            title="Aucune tâche à planifier"
            description="Crée des cartes dans le Kanban, puis donne-leur une durée pour construire le planning."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={workspacePath(wsId, "kanban")}>
                  <KanbanSquare aria-hidden /> Aller au Kanban
                </Link>
              </Button>
            }
          />
        }
      >
        {(p) => (
          <RevealGroup className="space-y-8">
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Début du projet">{formatDate(p.debutProjet)}</Stat>
              <Stat label="Fin prévisionnelle">{formatDate(p.finProjet)}</Stat>
              <Stat label="Chemin critique" hint="tâches sans aucune marge">
                <span className="inline-flex items-center gap-2">
                  {p.cheminCritique.length > 0 && <Flame aria-hidden className="h-5 w-5 text-sante-rouge" />}
                  <CountUp value={p.cheminCritique.length} />
                </span>
              </Stat>
              <Stat label="À planifier" hint={p.cartesSansDuree.length > 0 ? "cartes sans durée" : "tout est planifié"}>
                <CountUp value={p.cartesSansDuree.length} />
              </Stat>
            </dl>

            {p.taches.length > 0 ? (
              <div data-reveal>
                <GanttChart wsId={wsId} taches={p.taches} debutProjet={p.debutProjet} finProjet={p.finProjet} />
              </div>
            ) : (
              <EmptyBlock title="Aucune tâche n'a encore de durée" description="Donne une durée aux cartes ci-dessous pour voir apparaître le diagramme." />
            )}

            <div data-reveal>
              <ToPlanPanel wsId={wsId} cartes={p.cartesSansDuree} canWrite={canWrite} />
            </div>

            {p.taches.length > 0 && (
              <section data-reveal aria-labelledby="detail-taches" className="space-y-3">
                <div>
                  <h2 id="detail-taches" className="font-display text-lg">Détail des tâches</h2>
                  <p className="text-sm text-muted-foreground">Version tableau du diagramme : mêmes données, lisibles au clavier et au lecteur d'écran.</p>
                </div>
                <div className="overflow-x-auto rounded-xl border bg-card">
                  <table className="w-full min-w-[44rem] text-sm">
                    <caption className="sr-only">Planning des tâches : dates au plus tôt et au plus tard, marge et dates réelles</caption>
                    <thead className="bg-muted/50 text-left text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Tâche</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Durée</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Au plus tôt</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Au plus tard</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Marge</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Réel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...p.taches]
                        .sort((a, b) => a.debutPlusTot.localeCompare(b.debutPlusTot) || a.id - b.id)
                        .map((t) => (
                          <tr key={t.id} className="border-t">
                            <th scope="row" className="px-4 py-3 text-left font-medium">
                              <Link to={`${workspacePath(wsId, "kanban")}?carte=${t.id}`} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                                {t.titre}
                              </Link>
                              {t.critique && (
                                <Badge variant="rouge" size="sm" className="ml-2 align-middle">
                                  <Flame aria-hidden /> Critique
                                </Badge>
                              )}
                            </th>
                            <td className="tabular px-4 py-3">{t.duree} j</td>
                            <td className="tabular px-4 py-3 whitespace-nowrap">{formatDateShort(t.debutPlusTot)} → {formatDateShort(t.finPlusTot)}</td>
                            <td className="tabular px-4 py-3 whitespace-nowrap">{formatDateShort(t.debutPlusTard)} → {formatDateShort(t.finPlusTard)}</td>
                            <td className="tabular px-4 py-3">{t.marge} j</td>
                            <td className="tabular px-4 py-3 whitespace-nowrap">
                              {t.dateDebutReelle ? `${formatDateShort(t.dateDebutReelle)} → ${t.dateFinReelle ? formatDateShort(t.dateFinReelle) : "en cours"}` : <span className="text-muted-foreground">—</span>}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </RevealGroup>
        )}
      </QueryState>
    </section>
  );
}

export default PlanningPage;
