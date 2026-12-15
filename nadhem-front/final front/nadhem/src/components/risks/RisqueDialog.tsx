import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, errorMessage } from "@/api/client";
import { toRisqueRequest } from "@/api/risques";
import type { Echelle3, Risque } from "@/api/types";
import { useAssignableMembres } from "@/hooks/useMembres";
import { useCreateRisque, useUpdateRisque } from "@/hooks/useRisques";
import { risqueSchema, type RisqueForm } from "@/lib/schemas";
import { ECHELLE_LABEL, STATUT_RISQUE_OPTIONS } from "@/lib/labels";
import { cn } from "@/lib/cn";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { RadioGroup, RadioSegment } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ZONE_CLASS, zoneOf } from "./zones";

const empty: RisqueForm = { cause: "", evenement: "", effet: "", probabilite: 2, impact: 2, prevention: "", planSecours: "", responsableId: undefined, statut: "OUVERT" };
const ECHELLES: Echelle3[] = [1, 2, 3];

/** Mini-matrice : position du risque pendant la saisie (aide visuelle, sans recalcul du niveau). */
function MiniMatrix({ p, i }: { p: number; i: number }) {
  return (
    <div aria-hidden className="grid grid-cols-3 gap-1">
      {[3, 2, 1].flatMap((row) =>
        [1, 2, 3].map((col) => (
          <span
            key={`${row}-${col}`}
            className={cn("h-6 w-6 rounded-[5px] transition-[transform,box-shadow] duration-base ease-spring", ZONE_CLASS[zoneOf(row, col)], row === p && col === i && "scale-110 bg-primary shadow-md ring-2 ring-primary/30")}
          />
        )),
      )}
    </div>
  );
}

function EchelleField({ label, value, onChange, id }: { label: string; value: Echelle3; onChange: (v: Echelle3) => void; id: string }) {
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm font-medium">
        {label}
        <span aria-hidden className="ml-0.5 text-primary">
          *
        </span>
      </p>
      <RadioGroup aria-labelledby={id} value={String(value)} onValueChange={(v) => onChange(Number(v) as Echelle3)} className="flex gap-1 rounded-lg border bg-muted/60 p-1">
        {ECHELLES.map((n) => (
          <RadioSegment key={n} value={String(n)}>
            {n} · {ECHELLE_LABEL[n]}
          </RadioSegment>
        ))}
      </RadioGroup>
    </div>
  );
}

export function RisqueDialog({ wsId, risque, open, onOpenChange }: { wsId: number; risque: Risque | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useCreateRisque(wsId);
  const update = useUpdateRisque(wsId);
  const membres = useAssignableMembres(wsId);
  const form = useForm<RisqueForm>({ resolver: zodResolver(risqueSchema), defaultValues: empty });
  const { errors } = form.formState;
  const [p, i] = useWatch({ control: form.control, name: ["probabilite", "impact"] });

  useEffect(() => {
    if (!open) return;
    if (risque) {
      const r = toRisqueRequest(risque);
      form.reset({ ...r, cause: r.cause ?? "", effet: r.effet ?? "", prevention: r.prevention ?? "", planSecours: r.planSecours ?? "" });
    } else form.reset(empty);
  }, [open, risque, form]);

  const onSubmit = form.handleSubmit((values) => {
    const handlers = {
      onSuccess: () => onOpenChange(false),
      onError: (e: Error) => {
        if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof RisqueForm, { message: e.fieldMessage });
        else form.setError("root", { message: errorMessage(e) });
      },
    };
    if (risque) update.mutate({ id: risque.id, body: values }, handlers);
    else create.mutate(values, handlers);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{risque ? "Modifier le risque" : "Nouveau risque"}</DialogTitle>
          <DialogDescription>Décris l'événement redouté, évalue-le, puis prévois comment l'éviter et comment réagir s'il survient.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <Field label="Événement redouté" error={errors.evenement?.message} required>
            {(a) => <Input {...a} autoFocus maxLength={500} placeholder="Ex. Indisponibilité de l'équipe pendant les examens" {...form.register("evenement")} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cause" error={errors.cause?.message}>
              {(a) => <Input {...a} maxLength={500} placeholder="Pourquoi cela arriverait-il ?" {...form.register("cause")} />}
            </Field>
            <Field label="Effet" error={errors.effet?.message}>
              {(a) => <Input {...a} maxLength={500} placeholder="Conséquence sur le projet" {...form.register("effet")} />}
            </Field>
          </div>

          <div className="grid items-end gap-5 rounded-xl border bg-surface/50 p-4 sm:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <Controller control={form.control} name="probabilite" render={({ field }) => <EchelleField id="echelle-p" label="Probabilité" value={field.value} onChange={field.onChange} />} />
              <Controller control={form.control} name="impact" render={({ field }) => <EchelleField id="echelle-i" label="Impact" value={field.value} onChange={field.onChange} />} />
            </div>
            <div className="flex flex-col items-center gap-2">
              <MiniMatrix p={p} i={i} />
              <p className="tabular text-xs text-muted-foreground" aria-live="polite">
                Position : {p} × {i}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prévention" hint="Pour réduire la probabilité ou l'impact." error={errors.prevention?.message}>
              {(a) => <Textarea {...a} rows={3} maxLength={1000} {...form.register("prevention")} />}
            </Field>
            <Field label="Plan de secours" hint="Ce qu'on fera si le risque survient." error={errors.planSecours?.message}>
              {(a) => <Textarea {...a} rows={3} maxLength={1000} {...form.register("planSecours")} />}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Responsable du suivi" error={errors.responsableId?.message}>
              {(a) => (
                <Controller
                  control={form.control}
                  name="responsableId"
                  render={({ field }) => (
                    <Select value={field.value ? String(field.value) : "none"} onValueChange={(v) => field.onChange(v === "none" ? undefined : Number(v))}>
                      <SelectTrigger {...a}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Personne</SelectItem>
                        {(membres.data ?? []).map((m) => (
                          <SelectItem key={m.userId} value={String(m.userId)}>
                            {m.nom}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>
            <Field label="Statut">
              {(a) => (
                <Controller
                  control={form.control}
                  name="statut"
                  render={({ field }) => (
                    <Select value={field.value ?? "OUVERT"} onValueChange={field.onChange}>
                      <SelectTrigger {...a}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUT_RISQUE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>
          </div>

          {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={create.isPending || update.isPending}>
              {risque ? "Enregistrer" : "Ajouter le risque"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
