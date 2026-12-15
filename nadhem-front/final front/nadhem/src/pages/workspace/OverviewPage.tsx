import { Link } from "react-router-dom";
import { ArrowRight, CalendarRange, CheckCircle2, Flag, Flame, ShieldAlert } from "lucide-react";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { usePlanning, useSante } from "@/hooks/usePlanning";
import { useProchainsJalons } from "@/hooks/useJalons";
import { useRisquesFortsOuverts } from "@/hooks/useRisques";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate, formatRelative } from "@/lib/dates";
import { CountUp } from "@/components/fx/CountUp";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { NiveauBadge, StatutJalonBadge } from "@/components/domain/badges";
import { workspacePath } from "@/components/layout/nav";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { SantePanel } from "@/components/sante/SantePanel";
import { TachesRetardTable } from "@/components/sante/TachesRetardTable";
import { Alert } from "@/components/ui/alert";

function SectionTitle({ id, icon, title, to, linkLabel }: { id: string; icon: React.ReactNode; title: string; to: string; linkLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2 font-display text-lg">
        {icon} {title}
      </h2>
      <Link to={to} className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {linkLabel} <ArrowRight aria-hidden className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function Stat({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card px-5 py-4 shadow-xs">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-display text-display-sm tabular">{children}</dd>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function OverviewPage() {
  const wsId = useCurrentWorkspaceId();
  const nom = useWorkspaceStore((s) => s.nom);
  usePageTitle("Vue d'ensemble", nom);
  const sante = useSante(wsId);
  const planning = usePlanning(wsId);
  const jalons = useProchainsJalons(wsId);
  const risques = useRisquesFortsOuverts(wsId);

  return (
    <RevealGroup as="section" className="space-y-8">
      <div data-reveal>
        <PageHeader eyebrow="Vue d'ensemble" title={nom ?? "Mon espace"} description="Où en est le projet aujourd'hui : santé, calendrier, jalons à venir et risques à surveiller." />
      </div>

      <div data-reveal>
        <QueryState query={sante} loading={<div className="skeleton h-72 rounded-xl" role="status" aria-label="Chargement de la santé du projet" />}>
          {(s) => <SantePanel sante={s} />}
        </QueryState>
      </div>

      <div data-reveal>
        <QueryState query={planning} loading={<div className="skeleton h-24 rounded-xl" role="status" aria-label="Chargement du planning" />}>
          {(p) => (
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Début du projet">{formatDate(p.debutProjet)}</Stat>
              <Stat label="Fin prévisionnelle" hint={p.finProjet ? formatRelative(p.finProjet) : undefined}>
                {formatDate(p.finProjet)}
              </Stat>
              <Stat label="Tâches sur le chemin critique" hint="aucun retard permis">
                <span className="inline-flex items-center gap-2">
                  {p.cheminCritique.length > 0 && <Flame aria-hidden className="h-5 w-5 text-sante-rouge" />}
                  <CountUp value={p.cheminCritique.length} />
                </span>
              </Stat>
              <Stat label="Cartes à planifier" hint={p.cartesSansDuree.length > 0 ? "sans durée, hors Gantt" : "tout est planifié"}>
                <Link to={workspacePath(wsId, "planning")} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <CountUp value={p.cartesSansDuree.length} />
                </Link>
              </Stat>
            </dl>
          )}
        </QueryState>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section data-reveal aria-labelledby="ov-jalons" className="space-y-3">
          <SectionTitle id="ov-jalons" icon={<Flag aria-hidden className="h-5 w-5 text-primary" />} title="Prochains jalons" to={workspacePath(wsId, "jalons")} linkLabel="Tous les jalons" />
          <QueryState query={jalons} isEmpty={(d) => d.length === 0} empty={<EmptyBlock title="Aucun jalon à venir" description="Les jalons non atteints apparaîtront ici." />}>
            {(list) => (
              <ul className="space-y-2">
                {list.map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border bg-card px-4 py-3 shadow-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium" title={j.nom}>{j.nom}</p>
                      <p className="tabular text-sm text-muted-foreground">
                        <time dateTime={j.dateCible}>{formatDate(j.dateCible)}</time> · {formatRelative(j.dateCible)}
                      </p>
                    </div>
                    <StatutJalonBadge statut={j.statut} />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </section>

        <section data-reveal aria-labelledby="ov-risques" className="space-y-3">
          <SectionTitle id="ov-risques" icon={<ShieldAlert aria-hidden className="h-5 w-5 text-primary" />} title="Risques forts ouverts" to={workspacePath(wsId, "risques")} linkLabel="Tous les risques" />
          <QueryState
            query={risques}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyBlock title="Aucun risque fort ouvert" description="Bonne nouvelle : rien de menaçant pour l'instant." />}
          >
            {(list) => (
              <ul className="space-y-2">
                {list.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border bg-card px-4 py-3 shadow-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium" title={r.evenement}>{r.evenement}</p>
                      <p className="text-sm text-muted-foreground">
                        Score <span className="tabular">{r.score}</span> · {r.responsableNom ? `suivi par ${r.responsableNom}` : "sans responsable"}
                      </p>
                    </div>
                    <NiveauBadge niveau={r.niveau} />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </section>
      </div>

      <section data-reveal aria-labelledby="ov-retards" className="space-y-3">
        <SectionTitle id="ov-retards" icon={<CalendarRange aria-hidden className="h-5 w-5 text-primary" />} title="Où ça coince" to={workspacePath(wsId, "planning")} linkLabel="Voir le planning" />
        <QueryState query={sante}>
          {(s) => {
            const enRetard = s.tachesEvaluees.filter((t) => t.retardJours > 0);
            return enRetard.length === 0 ? (
              <Alert tone="success" title="Aucune tâche en retard">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 aria-hidden className="h-4 w-4" /> Les {s.tachesEvaluees.length} tâches évaluées sont dans les temps.</span>
              </Alert>
            ) : (
              <TachesRetardTable taches={enRetard} limit={5} />
            );
          }}
        </QueryState>
      </section>
    </RevealGroup>
  );
}

export default OverviewPage;
