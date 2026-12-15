import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Flame, Info } from "lucide-react";
import { ApiError, errorMessage } from "@/api/client";
import type { Card, PlanningResultat } from "@/api/types";
import { usePlanning, useUpdatePlanning } from "@/hooks/usePlanning";
import { planningSchema, type PlanningForm } from "@/lib/schemas";
import { formatDateDay, pluralJoursOuvres } from "@/lib/dates";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PredecessorPicker } from "./PredecessorPicker";

/** Cartes qui dépendent (transitivement) de `cardId` : interdites comme prédécesseurs. */
function successorsOf(planning: PlanningResultat | undefined, cardId: number): Set<number> {
  const preds = new Map<number, number[]>();
  for (const t of planning?.taches ?? []) preds.set(t.id, t.predecesseurIds);
  for (const c of planning?.cartesSansDuree ?? []) preds.set(c.id, c.predecesseurIds);
  const result = new Set<number>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, ps] of preds) {
      if (result.has(id)) continue;
      if (ps.includes(cardId) || ps.some((p) => result.has(p))) {
        result.add(id);
        changed = true;
      }
    }
  }
  return result;
}

function current(planning: PlanningResultat | undefined, cardId: number): PlanningForm {
  const t = planning?.taches.find((x) => x.id === cardId);
  if (t) return { duree: t.duree, predecesseurIds: t.predecesseurIds, dateDebutReelle: t.dateDebutReelle ?? undefined, dateFinReelle: t.dateFinReelle ?? undefined };
  const s = planning?.cartesSansDuree.find((x) => x.id === cardId);
  return { duree: undefined, predecesseurIds: s?.predecesseurIds ?? [], dateDebutReelle: undefined, dateFinReelle: undefined };
}

/**
 * Planning d'une carte : durée (jours ouvrés), prédécesseurs, dates réelles.
 * L'enregistrement envoie l'état COMPLET (le PUT remplace tout), puis le serveur recalcule.
 */
export function PlanningSection({ wsId, card, cards, canWrite }: { wsId: number; card: Card; cards: Card[]; canWrite: boolean }) {
  const planning = usePlanning(wsId);
  const update = useUpdatePlanning(wsId);
  const tache = planning.data?.taches.find((t) => t.id === card.id);
  const blocked = useMemo(() => successorsOf(planning.data, card.id), [planning.data, card.id]);
  const initial = useMemo(() => current(planning.data, card.id), [planning.data, card.id]);

  const form = useForm<PlanningForm>({ resolver: zodResolver(planningSchema), defaultValues: initial });
  const { errors, isDirty } = form.formState;

  // Resynchronise avec le serveur tant que l'utilisateur n'a rien modifié
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(initial);
  }, [initial, form]);

  const onSubmit = form.handleSubmit((values) =>
    update.mutate(
      {
        cardId: card.id,
        patch: {
          duree: values.duree,
          predecesseurIds: values.predecesseurIds,
          dateDebutReelle: values.dateDebutReelle,
          dateFinReelle: values.dateFinReelle,
        },
      },
      {
        onSuccess: () => form.reset(values),
        onError: (e) => {
          if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof PlanningForm, { message: e.fieldMessage });
          else form.setError("root", { message: errorMessage(e) });
        },
      },
    ),
  );

  return (
    <section aria-labelledby="planning-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="planning-title" className="font-display text-lg">
          Planning
        </h3>
        {tache?.critique && (
          <Badge variant="primary" size="sm">
            <Flame aria-hidden /> Chemin critique
          </Badge>
        )}
      </div>

      {planning.isLoading ? (
        <Skeleton className="h-20" />
      ) : tache ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border bg-surface/60 p-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Au plus tôt</dt>
            <dd className="tabular font-medium">
              {formatDateDay(tache.debutPlusTot)} → {formatDateDay(tache.finPlusTot)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Au plus tard</dt>
            <dd className="tabular font-medium">
              {formatDateDay(tache.debutPlusTard)} → {formatDateDay(tache.finPlusTard)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Marge</dt>
            <dd className="tabular font-medium">{tache.marge === 0 ? "Aucune : tout retard décale la fin du projet" : pluralJoursOuvres(tache.marge)}</dd>
          </div>
        </dl>
      ) : (
        <Alert tone="info">Sans durée, cette carte n'apparaît pas dans le Gantt. Indique une durée pour la planifier.</Alert>
      )}

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <fieldset disabled={!canWrite} className="space-y-4">
          <legend className="sr-only">Modifier le planning de la carte</legend>
          <Field label="Durée" hint="En jours ouvrés (1 à 365)." error={errors.duree?.message}>
            {(a) => (
              <div className="flex items-center gap-2">
                <Input
                  {...a}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={365}
                  className="w-28"
                  {...form.register("duree", { setValueAs: (v: string | number) => (v === "" || v === null || Number.isNaN(Number(v)) ? undefined : Number(v)) })}
                />
                <span className="text-sm text-muted-foreground">jours ouvrés</span>
              </div>
            )}
          </Field>
          <Field label="Prédécesseurs" hint="Tâches qui doivent être terminées avant de commencer celle-ci." error={errors.predecesseurIds?.message}>
            {(a) => (
              <Controller
                control={form.control}
                name="predecesseurIds"
                render={({ field }) => <PredecessorPicker id={a.id} cardId={card.id} value={field.value} onChange={field.onChange} cards={cards} blocked={blocked} disabled={!canWrite} />}
              />
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Début réel" error={errors.dateDebutReelle?.message}>
              {(a) => <Input {...a} type="date" {...form.register("dateDebutReelle")} />}
            </Field>
            <Field label="Fin réelle" error={errors.dateFinReelle?.message} hint="Renseigne-la quand la tâche est terminée.">
              {(a) => <Input {...a} type="date" {...form.register("dateFinReelle")} />}
            </Field>
          </div>
        </fieldset>
        {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
        {canWrite && isDirty && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2">
            <p className="flex items-center gap-1.5 text-sm text-surface-foreground">
              <Info aria-hidden className="h-4 w-4" /> Le planning sera recalculé
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => form.reset(initial)}>
                Annuler
              </Button>
              <Button type="submit" size="sm" loading={update.isPending}>
                Enregistrer
              </Button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
