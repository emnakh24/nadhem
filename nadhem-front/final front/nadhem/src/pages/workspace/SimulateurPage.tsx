import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FlaskConical, Flame, Info, Route, Table2 } from "lucide-react";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { usePlanning, useSimulation } from "@/hooks/usePlanning";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate, formatDateShort, pluralJoursOuvres } from "@/lib/dates";
import { CountUp } from "@/components/fx/CountUp";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { workspacePath } from "@/components/layout/nav";
import { EmptyBlock, ErrorBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { SimulationChart } from "@/components/simulator/SimulationChart";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";

const SLIDER_MAX = 30;

function Kpi({ label, children, tone }: { label: string; children: React.ReactNode; tone?: "rouge" | "vert" }) {
  return (
    <div className="rounded-xl border bg-card px-5 py-4 shadow-xs">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`font-display text-display-sm tabular ${tone === "rouge" ? "text-sante-rouge" : tone === "vert" ? "text-sante-vert" : ""}`}>{children}</dd>
    </div>
  );
}

export function SimulateurPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Simulateur", useWorkspaceStore((s) => s.nom));
  const planning = usePlanning(wsId);
  const [cardId, setCardId] = useState<number | null>(null);
  const [retard, setRetard] = useState(3);
  const debounced = useDebouncedValue(retard, 250);

  const taches = planning.data?.taches ?? [];
  const selected = cardId !== null && taches.some((t) => t.id === cardId) ? cardId : (taches.find((t) => t.critique) ?? taches[0])?.id ?? null;
  const sim = useSimulation(wsId, selected === null ? null : { cardId: selected, retardJours: debounced });
  const result = sim.data;

  const titres = useMemo(() => {
    const m = new Map<number, string>();
    for (const t of taches) m.set(t.id, t.titre);
    for (const t of result?.taches ?? []) m.set(t.id, t.titre);
    return m;
  }, [taches, result]);

  const critiqueActuel = planning.data?.cheminCritique ?? [];
  const critiqueChange = result ? result.cheminCritiqueSimule.length !== critiqueActuel.length || result.cheminCritiqueSimule.some((id) => !critiqueActuel.includes(id)) : false;

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Et si…"
        title="Simulateur de retard"
        description="Que se passe-t-il si une tâche prend plus de temps que prévu ? Essaie : rien n'est enregistré."
        actions={
          <Badge variant="soft">
            <Info aria-hidden /> Simulation, aucune donnée modifiée
          </Badge>
        }
      />

      <QueryState
        query={planning}
        isEmpty={(p) => p.taches.length === 0}
        empty={
          <EmptyBlock
            title="Rien à simuler pour l'instant"
            description="Le simulateur a besoin de tâches planifiées (avec une durée). Ajoute des durées depuis le planning."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={workspacePath(wsId, "planning")}>Aller au planning</Link>
              </Button>
            }
          />
        }
      >
        {(p) => (
          <RevealGroup className="grid items-start gap-6 lg:grid-cols-[21rem_1fr]">
            {/* Commandes */}
            <div data-reveal className="space-y-5 rounded-xl border bg-card p-5 shadow-sm lg:sticky lg:top-24">
              <div className="flex items-center gap-2 font-display text-lg">
                <FlaskConical aria-hidden className="h-5 w-5 text-primary" /> Hypothèse
              </div>

              <Field label="Tâche en retard">
                {(a) => (
                  <Select value={String(selected ?? "")} onValueChange={(v) => setCardId(Number(v))}>
                    <SelectTrigger {...a}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {p.taches.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.titre}
                          <span className="text-muted-foreground"> · {t.critique ? "critique" : `marge ${t.marge} j`}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>

              <div className="space-y-3">
                <Field label="Retard (jours ouvrés)" hint="Entre 1 et 365.">
                  {(a) => (
                    <Input
                      {...a}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={365}
                      step={1}
                      value={retard}
                      onChange={(e) => {
                        const n = Math.round(Number(e.target.value));
                        if (Number.isFinite(n)) setRetard(Math.max(1, Math.min(365, n)));
                      }}
                      className="tabular"
                    />
                  )}
                </Field>
                <Slider thumbLabel="Retard en jours ouvrés" min={1} max={SLIDER_MAX} step={1} value={[Math.min(retard, SLIDER_MAX)]} onValueChange={([v]) => setRetard(v ?? 1)} />
                <div className="flex justify-between text-xs text-muted-foreground tabular" aria-hidden>
                  <span>1 j</span>
                  <span>{SLIDER_MAX} j</span>
                </div>
              </div>
            </div>

            {/* Résultat */}
            <div className="space-y-6" aria-busy={sim.isFetching}>
              {sim.error && !result && <ErrorBlock error={sim.error} onRetry={() => void sim.refetch()} />}
              {!result && !sim.error && (
                <div className="space-y-3" role="status">
                  <span className="sr-only">Calcul de la simulation…</span>
                  <Skeleton className="h-20" />
                  <Skeleton className="h-64" />
                </div>
              )}

              {result && (
                <>
                  <div data-reveal aria-live="polite" className="space-y-3">
                    {result.depasseEcheance ? (
                      <Alert tone="error" title={`Dépasse l'échéance de ${pluralJoursOuvres(result.joursOuvresAuDelaEcheance)}`}>
                        La fin simulée ({formatDate(result.finProjetSimulee)}) tombe après l'échéance de la charte ({formatDate(result.echeance)}).
                      </Alert>
                    ) : result.differenceJoursOuvres === 0 ? (
                      <Alert tone="success" title="Sans effet sur la fin du projet">
                        {result.critique
                          ? `« ${result.titre} » n'allonge pas le projet.`
                          : `La marge de ${result.margeInitiale} j de « ${result.titre} » absorbe ce retard de ${pluralJoursOuvres(result.retardJours)}.`}
                      </Alert>
                    ) : (
                      <Alert tone="warning" title={`Le projet se termine ${pluralJoursOuvres(result.differenceJoursOuvres)} plus tard`}>
                        {result.echeance ? `L'échéance du ${formatDate(result.echeance)} reste respectée.` : "Aucune échéance n'est définie dans la charte pour la comparer."}
                      </Alert>
                    )}
                  </div>

                  <dl data-reveal className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Kpi label="Fin initiale">{formatDateShort(result.finProjetInitiale)}</Kpi>
                    <Kpi label="Fin simulée" tone={result.differenceJoursOuvres > 0 ? "rouge" : undefined}>{formatDateShort(result.finProjetSimulee)}</Kpi>
                    <Kpi label="Décalage" tone={result.differenceJoursOuvres > 0 ? "rouge" : "vert"}>
                      <CountUp value={result.differenceJoursOuvres} signed suffix="j ouvrés" />
                    </Kpi>
                    <Kpi label="Marge de la tâche">
                      {result.critique ? (
                        <span className="inline-flex items-center gap-1.5 text-sante-rouge">
                          <Flame aria-hidden className="h-5 w-5" /> critique
                        </span>
                      ) : (
                        <CountUp value={result.margeInitiale} suffix="j" />
                      )}
                    </Kpi>
                  </dl>

                  <section data-reveal aria-labelledby="sim-avant-apres" className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
                      <div>
                        <h2 id="sim-avant-apres" className="font-display text-lg">Avant / après</h2>
                        <p className="text-sm text-muted-foreground">Fin de chaque tâche si « {result.titre} » prend {pluralJoursOuvres(result.retardJours)} de plus.</p>
                      </div>
                      {sim.isFetching && <span className="text-xs text-muted-foreground">Calcul…</span>}
                    </div>
                    <SimulationChart result={result} />
                  </section>

                  <section data-reveal aria-labelledby="sim-critique" className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 id="sim-critique" className="flex items-center gap-2 font-display text-lg">
                        <Route aria-hidden className="h-5 w-5 text-primary" /> Chemin critique simulé
                      </h2>
                      {critiqueChange ? (
                        <Badge variant="orange" size="sm"><Info aria-hidden /> Le chemin critique change</Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">Inchangé</Badge>
                      )}
                    </div>
                    {result.cheminCritiqueSimule.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Aucune tâche critique.</p>
                    ) : (
                      <ol className="flex flex-wrap items-center gap-2">
                        {result.cheminCritiqueSimule.map((id, i) => (
                          <li key={id} className="flex items-center gap-2">
                            <Badge variant={critiqueActuel.includes(id) ? "rouge" : "orange"} size="md">
                              <Flame aria-hidden /> {titres.get(id) ?? `Carte ${id}`}
                              {!critiqueActuel.includes(id) && <span className="font-semibold"> · nouvelle</span>}
                            </Badge>
                            {i < result.cheminCritiqueSimule.length - 1 && <span aria-hidden className="text-muted-foreground">→</span>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  <details data-reveal className="group rounded-xl border bg-card shadow-xs">
                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <Table2 aria-hidden className="h-4 w-4 text-primary" /> Voir le détail en tableau
                    </summary>
                    <div className="overflow-x-auto border-t">
                      <table className="w-full min-w-[34rem] text-sm">
                        <caption className="sr-only">Fins initiales et simulées de chaque tâche</caption>
                        <thead className="bg-muted/50 text-left text-muted-foreground">
                          <tr>
                            <th scope="col" className="px-4 py-3 font-semibold">Tâche</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Fin initiale</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Fin simulée</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Décalage</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Marge simulée</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Critique</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.taches.map((t) => (
                            <tr key={t.id} className="border-t">
                              <th scope="row" className="px-4 py-3 text-left font-medium">{t.titre}</th>
                              <td className="tabular px-4 py-3">{formatDateShort(t.finInitiale)}</td>
                              <td className="tabular px-4 py-3">{formatDateShort(t.finSimulee)}</td>
                              <td className="tabular px-4 py-3">{t.decalageJoursOuvres > 0 ? `+${t.decalageJoursOuvres} j` : "—"}</td>
                              <td className="tabular px-4 py-3">{t.margeSimulee} j</td>
                              <td className="px-4 py-3">{t.critiqueSimulee ? "Oui" : "Non"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </>
              )}
            </div>
          </RevealGroup>
        )}
      </QueryState>
    </section>
  );
}

export default SimulateurPage;
