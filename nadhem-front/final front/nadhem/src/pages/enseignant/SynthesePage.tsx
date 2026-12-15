import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock, Eye, Flag, AlertOctagon, Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { useSynthese } from "@/hooks/useEnseignant";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate, formatRelative } from "@/lib/dates";
import { METHODE_LABEL } from "@/lib/labels";
import { CountUp } from "@/components/fx/CountUp";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { SmartGauge } from "@/components/charter/SmartGauge";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { HBarList, StackedBar } from "@/components/teacher/SyntheseCharts";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { NotFoundPage } from "@/pages/NotFoundPage";

function Panel({ id, title, children, className }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section data-reveal aria-labelledby={id} className={`space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6 ${className ?? ""}`}>
      <h2 id={id} className="font-display text-lg">{title}</h2>
      {children}
    </section>
  );
}

export function SynthesePage() {
  const { id } = useParams<{ id: string }>();
  const wsId = id && /^\d+$/.test(id) ? Number(id) : null;
  const synthese = useSynthese(wsId);
  usePageTitle(synthese.data ? `Synthèse · ${synthese.data.nom}` : "Synthèse");
  if (wsId === null) return <NotFoundPage />;
  if (synthese.error instanceof ApiError && (synthese.error.status === 404 || synthese.error.status === 403)) return <NotFoundPage />;

  return (
    <main className="mx-auto w-full max-w-[1480px] space-y-6 px-5 py-10 sm:px-8 lg:px-10">
      <Link to="/app/enseignant" className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Espaces suivis
      </Link>

      <QueryState query={synthese}>
        {(s) => {
          const jalonsRestants = Math.max(0, s.jalons.total - s.jalons.atteints - s.jalons.enRetard);
          const risquesAutres = Math.max(0, s.risques.total - s.risques.ouverts);
          const risquesOuvertsNonForts = Math.max(0, s.risques.ouverts - s.risques.fortsOuverts);
          const totalCartes = s.colonnes.reduce((n, c) => n + c.nombreCartes, 0);
          return (
            <RevealGroup className="space-y-8">
              <div data-reveal>
                <PageHeader
                  eyebrow="Synthèse en lecture seule"
                  title={s.nom}
                  actions={
                    <>
                      <Badge variant="outline"><Eye aria-hidden /> Lecture seule</Badge>
                      <Badge variant="soft"><Users aria-hidden /> {s.nombreMembres} membre{s.nombreMembres > 1 ? "s" : ""}</Badge>
                    </>
                  }
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel id="syn-charte" title="Charte du projet">
                  {s.charte ? (
                    <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                      <div className="mx-auto text-center">
                        <SmartGauge points={Array.from({ length: 5 }, (_, i) => (i < s.charte!.scoreSmart ? 1 : 0))} conforme={s.charte.smartConforme} />
                        <p className="mt-1 text-sm font-medium">{s.charte.smartConforme ? "Objectif conforme SMART" : "Objectif à préciser"}</p>
                      </div>
                      <dl className="space-y-3 text-sm">
                        <div>
                          <dt className="text-muted-foreground">Objectif</dt>
                          <dd className="whitespace-pre-line font-medium">{s.charte.objectif || "Non renseigné"}</dd>
                        </div>
                        <div className="flex flex-wrap gap-x-8 gap-y-2">
                          <div>
                            <dt className="text-muted-foreground">Échéance</dt>
                            <dd className="flex items-center gap-1.5 font-medium">
                              <CalendarClock aria-hidden className="h-4 w-4 text-primary" />
                              {s.charte.echeance ? <>{formatDate(s.charte.echeance)} <span className="font-normal text-muted-foreground">· {formatRelative(s.charte.echeance)}</span></> : "Non définie"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Méthode recommandée</dt>
                            <dd className="font-medium">{s.charte.methodeRecommandee ? METHODE_LABEL[s.charte.methodeRecommandee] : "Questionnaire non rempli"}</dd>
                          </div>
                        </div>
                      </dl>
                    </div>
                  ) : (
                    <EmptyBlock title="Charte non renseignée" description="L'équipe n'a pas encore rempli la charte du projet." />
                  )}
                </Panel>

                <Panel id="syn-jalons" title="Jalons">
                  {s.jalons.total === 0 ? (
                    <EmptyBlock title="Aucun jalon défini" />
                  ) : (
                    <div className="space-y-4">
                      <StackedBar
                        total={s.jalons.total}
                        summary={`${s.jalons.atteints} jalons atteints, ${jalonsRestants} à venir, ${s.jalons.enRetard} en retard, sur ${s.jalons.total}`}
                        segments={[
                          { label: "atteints", value: s.jalons.atteints, className: "bg-sante-vert", icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-sante-vert" /> },
                          { label: "à venir", value: s.jalons.aVenir, className: "bg-primary", icon: <Clock aria-hidden className="h-3.5 w-3.5 text-primary" /> },
                          { label: "en retard", value: s.jalons.enRetard, className: "bg-sante-rouge", icon: <AlertOctagon aria-hidden className="h-3.5 w-3.5 text-sante-rouge" /> },
                        ]}
                      />
                      {s.jalons.enRetard > 0 && <Alert tone="warning" title={`${s.jalons.enRetard} jalon${s.jalons.enRetard > 1 ? "s" : ""} en retard`} />}
                      <p className="flex items-center gap-2 text-sm">
                        <Flag aria-hidden className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground">Prochain jalon :</span>
                        <span className="font-medium">{s.jalons.prochainJalon ? `${s.jalons.prochainJalon} · ${formatDate(s.jalons.prochaineDateCible)}` : "aucun"}</span>
                      </p>
                    </div>
                  )}
                </Panel>

                <Panel id="syn-risques" title="Risques">
                  {s.risques.total === 0 ? (
                    <EmptyBlock title="Aucun risque identifié" />
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-x-8 gap-y-2">
                        <p><span className="font-display text-display-sm tabular"><CountUp value={s.risques.ouverts} /></span> <span className="text-sm text-muted-foreground">ouverts sur {s.risques.total}</span></p>
                        <p className={s.risques.fortsOuverts > 0 ? "text-sante-rouge" : ""}><span className="font-display text-display-sm tabular"><CountUp value={s.risques.fortsOuverts} /></span> <span className="text-sm">forts ouverts</span></p>
                      </div>
                      <StackedBar
                        total={s.risques.total}
                        summary={`${s.risques.fortsOuverts} risques forts ouverts, ${risquesOuvertsNonForts} autres ouverts, ${risquesAutres} traités ou clos`}
                        segments={[
                          { label: "forts ouverts", value: s.risques.fortsOuverts, className: "bg-sante-rouge" },
                          { label: "autres ouverts", value: risquesOuvertsNonForts, className: "bg-sante-orange" },
                          { label: "traités ou clos", value: risquesAutres, className: "bg-muted-foreground/50" },
                        ]}
                      />
                    </div>
                  )}
                </Panel>

                <Panel id="syn-kanban" title="Avancement du tableau">
                  {s.colonnes.length === 0 ? (
                    <EmptyBlock title="Tableau vide" description="L'équipe n'a pas encore créé de colonnes." />
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground"><span className="tabular font-semibold text-foreground">{totalCartes}</span> carte{totalCartes > 1 ? "s" : ""} réparties en {s.colonnes.length} colonne{s.colonnes.length > 1 ? "s" : ""}.</p>
                      <HBarList items={s.colonnes.map((c) => ({ label: c.titre, value: c.nombreCartes }))} unit={(n) => `${n} carte${n > 1 ? "s" : ""}`} />
                    </div>
                  )}
                </Panel>
              </div>
            </RevealGroup>
          );
        }}
      </QueryState>
    </main>
  );
}

export default SynthesePage;
