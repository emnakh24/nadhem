import { useState } from "react";
import { toast } from "sonner";
import { Info, Sparkles } from "lucide-react";
import { errorMessage } from "@/api/client";
import type { Levier, LeviersResultat, OptionLevier } from "@/api/types";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { useAppliquerDecision, useLeviers } from "@/hooks/useDecisionLab";
import { usePageTitle } from "@/hooks/usePageTitle";
import { libelleGain, meilleureOption, redigerLevier } from "@/lib/copilot";
import { formatDate } from "@/lib/dates";
import { ErrorBlock } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JuryTab } from "@/components/copilot/JuryTab";
import { PreMortemTab } from "@/components/copilot/PreMortemTab";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const pct = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;

interface Choix {
  cardId: number;
  titre: string;
  ancienne: number;
  nouvelle: number;
  gain: string;
}

const versChoix = (l: Levier, o: OptionLevier): Choix => ({
  cardId: l.cardId,
  titre: l.titre,
  ancienne: l.dureeActuelle,
  nouvelle: o.nouvelleDuree,
  gain: libelleGain(o),
});

export function CopilotPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Copilot", useWorkspaceStore((s) => s.nom));
  const canWrite = useWorkspaceStore((s) => s.canWrite);

  const leviers = useLeviers(wsId);
  const appliquer = useAppliquerDecision(wsId);
  const [choix, setChoix] = useState<Choix | null>(null);

  const result: LeviersResultat | undefined = leviers.data;
  const meilleur = result?.leviers[0];
  const meilleureOpt = meilleur ? meilleureOption(meilleur) : null;

  function confirmer() {
    if (!choix || !result) return;
    appliquer.mutate(
      { cardId: choix.cardId, nouvelleDuree: choix.nouvelle, nbSimulations: result.nbSimulations, graine: result.graine },
      {
        onSuccess: () => {
          setChoix(null);
          leviers.reset(); // le planning a changé : les leviers affichés ne sont plus à jour
        },
        onError: (e) => {
          setChoix(null);
          toast.error(errorMessage(e));
        },
      },
    );
  }

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Assistant"
        title="Copilot Nadhem"
        description="Un copilote qui prouve ses chiffres : tout est calculé par le moteur de simulation, jamais inventé."
        actions={
          <Badge variant="soft">
            <Info aria-hidden /> Lecture seule jusqu'à ce que tu appliques
          </Badge>
        }
      />

      <Tabs defaultValue="levier" className="space-y-6">
        <TabsList>
          <TabsTrigger value="levier">Meilleur levier</TabsTrigger>
          <TabsTrigger value="jury">Jury virtuel</TabsTrigger>
          <TabsTrigger value="premortem">Pré-mortem</TabsTrigger>
        </TabsList>

        <TabsContent value="levier" className="space-y-6">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5 shadow-sm">
            <Button loading={leviers.isPending} onClick={() => leviers.mutate({ nbSimulations: 1000 })}>
              <Sparkles aria-hidden className="h-4 w-4" /> Chercher mon meilleur levier
            </Button>
            <span className="text-sm text-muted-foreground">
              Le copilote essaie de raccourcir chaque tâche utile de 1 puis 2 jours et compare l'effet sur ta date de fin. Compte quelques secondes.
            </span>
          </div>

          <div aria-live="polite" aria-busy={leviers.isPending} className="space-y-6">
            {leviers.error && <ErrorBlock error={leviers.error} onRetry={() => leviers.mutate({ nbSimulations: 1000 })} />}

            {result && (
              <>
                {result.echeance === null && (
                  <Alert tone="info">Aucune échéance dans la charte : les gains sont mesurés en jours sur la date à 80 % de sécurité.</Alert>
                )}

                {/* Réponse du copilote */}
                <section aria-labelledby="cp-reponse" className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
                  <h2 id="cp-reponse" className="flex items-center gap-2 font-display text-lg">
                    <Sparkles aria-hidden className="h-5 w-5 text-primary" /> Réponse du copilote
                  </h2>
                  {result.probabiliteActuelle !== null && (
                    <p className="text-sm text-muted-foreground">
                      Situation actuelle : {pct(result.probabiliteActuelle)} de chances de finir avant le {formatDate(result.echeance)}.
                    </p>
                  )}
                  {redigerLevier(result).map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  {canWrite && meilleur && meilleureOpt && (
                    <div className="pt-1">
                      <Button onClick={() => setChoix(versChoix(meilleur, meilleureOpt))}>
                        Appliquer : « {meilleur.titre} » {meilleur.dureeActuelle} → {meilleureOpt.nouvelleDuree} jour{meilleureOpt.nouvelleDuree > 1 ? "s" : ""}
                      </Button>
                    </div>
                  )}
                </section>

                {/* Tableau des leviers */}
                {result.leviers.length > 0 && (
                  <section aria-labelledby="cp-leviers" className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
                    <div>
                      <h2 id="cp-leviers" className="font-display text-lg">Les décisions testées</h2>
                      <p className="text-sm text-muted-foreground">
                        Gain sur tes chances de finir à temps (en points) si tu raccourcis la tâche. Du meilleur levier au moins bon.
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[34rem] text-sm">
                        <caption className="sr-only">Gain obtenu en raccourcissant chaque tâche de 1 ou 2 jours</caption>
                        <thead className="text-left text-muted-foreground">
                          <tr>
                            <th scope="col" className="px-3 py-2 font-semibold">Tâche</th>
                            <th scope="col" className="px-3 py-2 font-semibold">Sur le chemin critique</th>
                            <th scope="col" className="px-3 py-2 font-semibold">−1 jour</th>
                            <th scope="col" className="px-3 py-2 font-semibold">−2 jours</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.leviers.map((l, i) => (
                            <tr key={l.cardId} className="border-t">
                              <th scope="row" className="px-3 py-3 text-left font-medium">
                                {l.titre} <span className="tabular font-normal text-muted-foreground">({l.dureeActuelle} j)</span>
                                {i === 0 && (
                                  <span className="ml-2">
                                    <Badge variant="soft" size="sm">meilleur</Badge>
                                  </span>
                                )}
                              </th>
                              <td className="tabular px-3 py-3">{pct(l.criticitePourcent)}</td>
                              {[1, 2].map((r) => {
                                const o = l.options.find((x) => x.reductionJours === r);
                                return (
                                  <td key={r} className="px-3 py-3">
                                    <div className="flex items-center gap-2">
                                      <span className={`tabular font-medium ${o && (o.gainPoints ?? o.gainJoursFin80) > 0 ? "text-sante-vert" : "text-muted-foreground"}`}>
                                        {libelleGain(o)}
                                      </span>
                                      {canWrite && o && (
                                        <Button variant="outline" size="sm" onClick={() => setChoix(versChoix(l, o))}>
                                          Appliquer
                                        </Button>
                                      )}
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* Les preuves */}
                <details className="rounded-xl border bg-card shadow-sm">
                  <summary className="cursor-pointer list-none rounded-xl px-5 py-4 font-display text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Comment c'est calculé ?
                  </summary>
                  <div className="space-y-2 border-t px-5 py-4 text-sm text-muted-foreground">
                    <p>
                      Le copilote n'invente aucun chiffre : il lance {result.nbDecisionsTestees} simulations de décisions avec le même moteur que Decision Lab
                      ({result.nbSimulations} plannings simulés à chaque fois, durées optimiste, probable et pessimiste de chaque tâche).
                    </p>
                    <p>
                      Toutes les décisions utilisent <strong>les mêmes tirages au hasard</strong> (graine n° {result.graine}) : la différence entre deux décisions vient
                      uniquement de la décision, pas du hasard. Seules les tâches qui se trouvent parfois sur le chemin critique sont testées, et les tâches terminées sont exclues.
                    </p>
                    <p>Le résultat est reproductible : « Appliquer » rejoue exactement ces tirages, donc l'historique garde les chiffres que tu as vus.</p>
                  </div>
                </details>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="jury">
          <JuryTab />
        </TabsContent>

        <TabsContent value="premortem">
          <PreMortemTab />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={choix !== null}
        onOpenChange={(ouvert) => {
          if (!ouvert) setChoix(null);
        }}
        title="Appliquer cette décision ?"
        description={
          choix
            ? `La durée de « ${choix.titre} » passera de ${choix.ancienne} à ${choix.nouvelle} jour${choix.nouvelle > 1 ? "s" : ""} (effet prévu : ${choix.gain}). Le planning sera modifié pour toute l'équipe, et la décision sera ajoutée à l'historique de Decision Lab.`
            : undefined
        }
        confirmLabel="Appliquer"
        pending={appliquer.isPending}
        onConfirm={confirmer}
      />
    </section>
  );
}

export default CopilotPage;
