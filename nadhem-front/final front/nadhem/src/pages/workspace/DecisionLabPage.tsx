import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Flame, FlaskConical, History, Info, Target } from "lucide-react";
import { errorMessage } from "@/api/client";
import type { DecisionLabResultat, DecisionPrise, ScenarioMonteCarlo, TachePlanning } from "@/api/types";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { usePlanning, useUpdatePlanning } from "@/hooks/usePlanning";
import { useAppliquerDecision, useDecisionLab, useHistoriqueDecisions } from "@/hooks/useDecisionLab";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate, formatDateShort, pluralJoursOuvres } from "@/lib/dates";
import { workspacePath } from "@/components/layout/nav";
import { EmptyBlock, ErrorBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/* ── Petits utilitaires ─────────────────────────────────────────────────── */

const pct = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;

const toneProba = (p: number) => (p >= 80 ? "text-sante-vert" : p >= 50 ? "text-sante-orange" : "text-sante-rouge");

function Kpi({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3 shadow-xs">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`font-display text-xl tabular ${className}`}>{children}</dd>
    </div>
  );
}

/* ── 1. Estimations (optimiste / probable / pessimiste) ────────────────── */

function EstimationRow({ t, disabled, onChanged }: { t: TachePlanning; disabled: boolean; onChanged: () => void }) {
  const wsId = useCurrentWorkspaceId();
  const update = useUpdatePlanning(wsId);
  const initial = (v: number | null | undefined) => (v == null ? "" : String(v));
  const [opt, setOpt] = useState(initial(t.dureeOptimiste));
  const [pess, setPess] = useState(initial(t.dureePessimiste));

  const defOpt = Math.max(1, Math.round(t.duree * 0.8));
  const defPess = Math.ceil(t.duree * 1.5);

  function retablir() {
    setOpt(initial(t.dureeOptimiste));
    setPess(initial(t.dureePessimiste));
  }

  function valider(kind: "opt" | "pess", raw: string) {
    const actuel = (kind === "opt" ? t.dureeOptimiste : t.dureePessimiste) ?? null;
    const valeur = raw.trim() === "" ? null : Math.round(Number(raw));

    if (valeur !== null && (!Number.isFinite(valeur) || valeur < 1 || valeur > 365)) {
      toast.error("Entre un nombre de jours ouvrés entre 1 et 365.");
      retablir();
      return;
    }
    if (valeur === actuel) return;
    if (valeur !== null && kind === "opt" && valeur > t.duree) {
      toast.error("La durée optimiste doit être inférieure ou égale à la durée probable.");
      retablir();
      return;
    }
    if (valeur !== null && kind === "pess" && valeur < t.duree) {
      toast.error("La durée pessimiste doit être supérieure ou égale à la durée probable.");
      retablir();
      return;
    }

    // Une clé à undefined efface la valeur : le serveur utilisera alors la valeur par défaut.
    const patch = kind === "opt" ? { dureeOptimiste: valeur ?? undefined } : { dureePessimiste: valeur ?? undefined };
    update.mutate(
      { cardId: t.id, patch },
      {
        onSuccess: onChanged,
        onError: (e) => {
          toast.error(errorMessage(e));
          retablir();
        },
      },
    );
  }

  return (
    <tr className="border-t">
      <th scope="row" className="px-4 py-3 text-left font-medium">
        {t.titre}
        {t.critique && (
          <span className="ml-2">
            <Badge variant="rouge" size="sm">
              <Flame aria-hidden /> critique
            </Badge>
          </span>
        )}
        {t.dateFinReelle && (
          <span className="ml-2">
            <Badge variant="neutral" size="sm">terminée · durée fixe</Badge>
          </span>
        )}
      </th>
      <td className="px-4 py-3">
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={opt}
          placeholder={String(defOpt)}
          disabled={disabled}
          onChange={(e) => setOpt(e.target.value)}
          onBlur={() => valider("opt", opt)}
          aria-label={`Durée optimiste de ${t.titre}`}
          className="tabular w-20"
        />
      </td>
      <td className="tabular px-4 py-3 font-medium">{t.duree} j</td>
      <td className="px-4 py-3">
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={pess}
          placeholder={String(defPess)}
          disabled={disabled}
          onChange={(e) => setPess(e.target.value)}
          onBlur={() => valider("pess", pess)}
          aria-label={`Durée pessimiste de ${t.titre}`}
          className="tabular w-20"
        />
      </td>
    </tr>
  );
}

function Estimations({ taches, onChanged }: { taches: TachePlanning[]; onChanged: () => void }) {
  const canWrite = useWorkspaceStore((s) => s.canWrite);
  return (
    <details open className="group rounded-xl border bg-card shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-5 py-4 font-display text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Target aria-hidden className="h-5 w-5 text-primary" /> 1. Estimations des tâches
      </summary>
      <div className="space-y-3 border-t px-5 py-4">
        <p className="text-sm text-muted-foreground">
          Pour chaque tâche : en combien de jours ouvrés au mieux, et au pire ? La colonne « Probable » est la durée de ton planning.
          Une case vide utilise une valeur par défaut (−20 % et +50 %), affichée en gris.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <caption className="sr-only">Durées optimiste, probable et pessimiste de chaque tâche</caption>
            <thead className="text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Tâche</th>
                <th scope="col" className="px-4 py-2 font-semibold">Optimiste</th>
                <th scope="col" className="px-4 py-2 font-semibold">Probable</th>
                <th scope="col" className="px-4 py-2 font-semibold">Pessimiste</th>
              </tr>
            </thead>
            <tbody>
              {taches.map((t) => (
                <EstimationRow
                  key={`${t.id}-${t.duree}-${t.dureeOptimiste}-${t.dureePessimiste}`}
                  t={t}
                  disabled={!canWrite}
                  onChanged={onChanged}
                />
              ))}
            </tbody>
          </table>
        </div>
        {!canWrite && <p className="text-xs text-muted-foreground">Lecture seule : seuls les membres qui peuvent modifier le planning changent les estimations.</p>}
      </div>
    </details>
  );
}

/* ── 3. Résultats ──────────────────────────────────────────────────────── */

function Histogramme({ s, echeance }: { s: ScenarioMonteCarlo; echeance: string | null }) {
  const max = Math.max(1, ...s.distribution.map((b) => b.nombre));
  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={`Répartition des dates de fin simulées, de ${formatDate(s.finMin)} à ${formatDate(s.finMax)}`}
        className="flex h-32 items-end gap-px"
      >
        {s.distribution.map((b) => {
          const dansLesTemps = echeance === null || b.date <= echeance;
          return (
            <div
              key={b.date}
              title={`${formatDateShort(b.date)} : ${b.nombre} simulation${b.nombre > 1 ? "s" : ""}`}
              className={`min-w-px flex-1 rounded-t-sm ${dansLesTemps ? "bg-primary" : "bg-sante-rouge"}`}
              style={{ height: `${Math.max(4, (b.nombre / max) * 100)}%` }}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground tabular" aria-hidden>
        <span>{formatDateShort(s.finMin)}</span>
        <span>{formatDateShort(s.finMax)}</span>
      </div>
      {echeance !== null && (
        <p className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-primary" /> à temps</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-sante-rouge" /> après l'échéance</span>
        </p>
      )}
    </div>
  );
}

function ScenarioPanel({ titre, s, echeance }: { titre: string; s: ScenarioMonteCarlo; echeance: string | null }) {
  const p = s.probabiliteAvantEcheance;
  return (
    <section aria-label={titre} className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="font-display text-lg">{titre}</h2>
      {p !== null ? (
        <div>
          <div className={`font-display text-display-sm tabular ${toneProba(p)}`}>{pct(p)}</div>
          <p className="text-sm text-muted-foreground">de chances de finir avant le {formatDate(echeance)}</p>
        </div>
      ) : (
        <Alert tone="info">Aucune échéance dans la charte : renseigne-la pour obtenir une probabilité.</Alert>
      )}
      <dl className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Date à 50 %">{formatDateShort(s.fin50)}</Kpi>
        <Kpi label="Date à 80 %">{formatDateShort(s.fin80)}</Kpi>
        <Kpi label="Date à 90 %">{formatDateShort(s.fin90)}</Kpi>
      </dl>
      <Histogramme s={s} echeance={echeance} />
    </section>
  );
}

function Verdict({ r }: { r: DecisionLabResultat }) {
  if (!r.modifie) return null;
  const gain = r.gainProbabilitePoints;
  const jours = r.gainJoursOuvresFin80;
  const avant = r.initial.probabiliteAvantEcheance;
  const apres = r.modifie.probabiliteAvantEcheance;

  if (gain !== null && avant !== null && apres !== null) {
    if (gain > 0) {
      return (
        <Alert tone="success" title={`Cette décision améliore tes chances de ${gain.toFixed(1).replace(".", ",")} points`}>
          De {pct(avant)} à {pct(apres)} de chances de finir à temps.
        </Alert>
      );
    }
    if (gain < 0) {
      return (
        <Alert tone="error" title={`Cette décision réduit tes chances de ${Math.abs(gain).toFixed(1).replace(".", ",")} points`}>
          De {pct(avant)} à {pct(apres)} de chances de finir à temps.
        </Alert>
      );
    }
    const datesChangent = r.initial.fin50 !== r.modifie.fin50 || r.initial.fin80 !== r.modifie.fin80;
    return (
      <Alert tone="info" title="Cette décision ne change pas tes chances de finir à temps">
        {datesChangent
          ? `Les dates de fin changent un peu (date à 80 % : ${formatDateShort(r.initial.fin80)} → ${formatDateShort(r.modifie.fin80)}), mais la probabilité reste la même.`
          : "La tâche choisie a de la marge : agis plutôt sur une tâche critique."}
      </Alert>
    );
  }

  if (jours !== null && jours !== 0) {
    return (
      <Alert tone={jours > 0 ? "success" : "warning"} title={jours > 0 ? `La date à 80 % arrive ${pluralJoursOuvres(jours)} plus tôt` : `La date à 80 % recule de ${pluralJoursOuvres(Math.abs(jours))}`}>
        Aucune échéance dans la charte : la comparaison se fait sur les dates.
      </Alert>
    );
  }
  return <Alert tone="info" title="Cette décision ne change pas la date de fin probable" />;
}

function TachesSensibles({ s, titre }: { s: ScenarioMonteCarlo; titre: string }) {
  const top = s.tachesSensibles.slice(0, 8);
  return (
    <section aria-labelledby="dl-sensibles" className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
      <div>
        <h2 id="dl-sensibles" className="flex items-center gap-2 font-display text-lg">
          <Flame aria-hidden className="h-5 w-5 text-primary" /> Tâches les plus sensibles
        </h2>
        <p className="text-sm text-muted-foreground">
          {titre} — pourcentage des simulations où la tâche est sur le chemin critique. Surveille celles qui sont en haut.
        </p>
      </div>
      <ul className="space-y-2">
        {top.map((t) => (
          <li key={t.id} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{t.titre}</span>
              <span className="tabular text-muted-foreground">
                {t.dureeOptimiste}–{t.dureeProbable}–{t.dureePessimiste} j · {pct(t.criticitePourcent)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-sante-rouge" style={{ width: `${t.criticitePourcent}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Historique des décisions ──────────────────────────────────────────── */

function Evolution({ avant, apres, format }: { avant: number | null; apres: number | null; format: (n: number) => string }) {
  if (avant === null || apres === null) return <span className="text-muted-foreground">—</span>;
  const delta = Math.round((apres - avant) * 10) / 10;
  return (
    <span className="tabular">
      {format(avant)} → {format(apres)}
      <span className={delta > 0 ? "ml-1.5 text-sante-vert" : delta < 0 ? "ml-1.5 text-sante-rouge" : "ml-1.5 text-muted-foreground"}>
        ({delta > 0 ? "+" : ""}{String(delta).replace(".", ",")} pts)
      </span>
    </span>
  );
}

function HistoriqueDecisions({ wsId }: { wsId: number }) {
  const historique = useHistoriqueDecisions(wsId);
  return (
    <section aria-labelledby="dl-historique" className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
      <div>
        <h2 id="dl-historique" className="flex items-center gap-2 font-display text-lg">
          <History aria-hidden className="h-5 w-5 text-primary" /> Historique des décisions
        </h2>
        <p className="text-sm text-muted-foreground">Les décisions appliquées depuis Decision Lab, avec la prévision au moment du choix.</p>
      </div>
      <QueryState
        query={historique}
        isEmpty={(l: DecisionPrise[]) => l.length === 0}
        empty={<p className="text-sm text-muted-foreground">Aucune décision appliquée pour l'instant. Compare une décision puis applique-la.</p>}
      >
        {(liste: DecisionPrise[]) => (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">Décisions appliquées, de la plus récente à la plus ancienne</caption>
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">Date</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Tâche</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Durée</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Chances de finir à temps</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Date à 80 %</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Par</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((d) => (
                  <tr key={d.id} className="border-t">
                    <td className="tabular px-3 py-3">{formatDate(d.dateDecision)}</td>
                    <th scope="row" className="px-3 py-3 text-left font-medium">{d.titreCarte}</th>
                    <td className="tabular px-3 py-3">{d.ancienneDuree} → {d.nouvelleDuree} j</td>
                    <td className="px-3 py-3"><Evolution avant={d.probabiliteAvant} apres={d.probabiliteApres} format={pct} /></td>
                    <td className="tabular px-3 py-3">{formatDateShort(d.fin80Avant)} → {formatDateShort(d.fin80Apres)}</td>
                    <td className="px-3 py-3">{d.auteurNom ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </section>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────── */

export function DecisionLabPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Decision Lab", useWorkspaceStore((s) => s.nom));
  const planning = usePlanning(wsId);
  const lab = useDecisionLab(wsId);
  const appliquer = useAppliquerDecision(wsId);
  const canWrite = useWorkspaceStore((s) => s.canWrite);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [cardId, setCardId] = useState<number | null>(null);
  const [nouvelleDuree, setNouvelleDuree] = useState<number | null>(null);

  const taches = planning.data?.taches ?? [];
  const selected = taches.find((t) => t.id === cardId) ?? taches.find((t) => t.critique) ?? taches[0] ?? null;
  const dureeTestee = nouvelleDuree ?? (selected ? Math.max(1, selected.duree - 1) : 1);

  const result = lab.data;

  // La décision comparée en dernier (c'est celle dont le résultat est affiché).
  const modification = lab.variables?.modifications?.[0] ?? null;
  const tacheModifiee = modification ? (taches.find((t) => t.id === modification.cardId) ?? null) : null;

  function confirmerApplication() {
    if (!modification || !result) return;
    appliquer.mutate(
      {
        cardId: modification.cardId,
        nouvelleDuree: modification.nouvelleDuree,
        nbSimulations: result.nbSimulations,
        graine: result.graine,
      },
      {
        onSuccess: () => {
          setConfirmOpen(false);
          setNouvelleDuree(null);
          lab.reset();
        },
        onError: (e) => {
          setConfirmOpen(false);
          toast.error(errorMessage(e));
        },
      },
    );
  }

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Prévoir et décider"
        title="Decision Lab"
        description="Quelle est la probabilité de finir à temps ? Et quelle décision l'améliore le plus ? Teste avant de modifier ton projet."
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
            title="Rien à prévoir pour l'instant"
            description="Decision Lab a besoin de tâches planifiées (avec une durée). Ajoute des durées depuis le planning."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={workspacePath(wsId, "planning")}>Aller au planning</Link>
              </Button>
            }
          />
        }
      >
        {(p) => (
          <div className="space-y-6">
            <Estimations taches={p.taches} onChanged={() => lab.reset()} />

            {/* 2. Analyse */}
            <section aria-labelledby="dl-analyse" className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
              <h2 id="dl-analyse" className="flex items-center gap-2 font-display text-lg">
                <FlaskConical aria-hidden className="h-5 w-5 text-primary" /> 2. Lancer l'analyse
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <Button loading={lab.isPending} onClick={() => lab.mutate({ nbSimulations: 1000 })}>
                  Prévoir la fin du projet
                </Button>
                <span className="text-sm text-muted-foreground">1000 plannings simulés à partir de tes estimations.</span>
              </div>

              <div className="space-y-3 border-t pt-4">
                <p className="text-sm font-medium">Tester une décision (facultatif)</p>
                <div className="grid items-end gap-4 sm:grid-cols-[1fr_10rem_auto]">
                  <Field label="Tâche à modifier">
                    {(a) => (
                      <Select
                        value={String(selected?.id ?? "")}
                        onValueChange={(v) => {
                          setCardId(Number(v));
                          setNouvelleDuree(null);
                        }}
                      >
                        <SelectTrigger {...a}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {p.taches.map((t) => (
                            <SelectItem key={t.id} value={String(t.id)}>
                              {t.titre}
                              <span className="text-muted-foreground"> · {t.duree} j{t.critique ? " · critique" : ""}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </Field>
                  <Field label="Nouvelle durée (jours)" hint="Par ex. en ajoutant un membre.">
                    {(a) => (
                      <Input
                        {...a}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={365}
                        value={dureeTestee}
                        onChange={(e) => {
                          const n = Math.round(Number(e.target.value));
                          if (Number.isFinite(n)) setNouvelleDuree(Math.max(1, Math.min(365, n)));
                        }}
                        className="tabular"
                      />
                    )}
                  </Field>
                  <Button
                    variant="outline"
                    loading={lab.isPending}
                    disabled={!selected || dureeTestee === selected.duree}
                    onClick={() => selected && lab.mutate({ nbSimulations: 1000, modifications: [{ cardId: selected.id, nouvelleDuree: dureeTestee }] })}
                  >
                    Comparer
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Les durées optimiste et pessimiste de la tâche suivent la même proportion. Les deux scénarios utilisent les mêmes tirages au hasard :
                  la différence vient uniquement de ta décision.
                </p>
              </div>
            </section>

            {/* 3. Résultats */}
            <div aria-live="polite" aria-busy={lab.isPending} className="space-y-6">
              {lab.error && <ErrorBlock error={lab.error} onRetry={() => lab.mutate({ nbSimulations: 1000 })} />}

              {result && (
                <>
                  <Verdict r={result} />

                  {result.modifie && modification && tacheModifiee && canWrite && (
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-5 py-4 shadow-xs">
                      <Button onClick={() => setConfirmOpen(true)}>Appliquer cette décision</Button>
                      <span className="text-sm text-muted-foreground">
                        La durée de « {tacheModifiee.titre} » passera de {tacheModifiee.duree} à {modification.nouvelleDuree} jours dans le planning.
                      </span>
                    </div>
                  )}

                  <div className={result.modifie ? "grid gap-6 lg:grid-cols-2" : ""}>
                    <ScenarioPanel titre="Situation actuelle" s={result.initial} echeance={result.echeance} />
                    {result.modifie && <ScenarioPanel titre="Avec ta décision" s={result.modifie} echeance={result.echeance} />}
                  </div>

                  <TachesSensibles s={result.initial} titre="Situation actuelle" />

                  <p className="text-xs text-muted-foreground">
                    Prévision calculée sur {result.nbSimulations} simulations (loi triangulaire, méthode Monte Carlo). Les tâches terminées ne sont plus incertaines.
                    Le résultat varie légèrement d'un lancement à l'autre.
                  </p>
                </>
              )}
            </div>

            <HistoriqueDecisions wsId={wsId} />

            <ConfirmDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title="Appliquer cette décision ?"
              description={
                modification && tacheModifiee
                  ? `La durée de « ${tacheModifiee.titre} » passera de ${tacheModifiee.duree} à ${modification.nouvelleDuree} jours. Le planning sera modifié pour toute l'équipe, et la décision sera ajoutée à l'historique.`
                  : undefined
              }
              confirmLabel="Appliquer"
              pending={appliquer.isPending}
              onConfirm={confirmerApplication}
            />
          </div>
        )}
      </QueryState>
    </section>
  );
}

export default DecisionLabPage;
