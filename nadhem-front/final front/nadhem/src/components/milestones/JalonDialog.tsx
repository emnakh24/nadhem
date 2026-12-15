import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, errorMessage } from "@/api/client";
import type { Jalon } from "@/api/types";
import { useCreateJalon, useUpdateJalon } from "@/hooks/useJalons";
import { jalonSchema, type JalonForm } from "@/lib/schemas";
import { addWorkdays, todayISO } from "@/lib/dates";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";

const empty = (): JalonForm => ({ nom: "", dateCible: addWorkdays(todayISO(), 10), conditionPassage: "", livrablesLies: "", dateAtteinte: null });
const fromJalon = (j: Jalon): JalonForm => ({ nom: j.nom, dateCible: j.dateCible, conditionPassage: j.conditionPassage ?? "", livrablesLies: j.livrablesLies ?? "", dateAtteinte: j.dateAtteinte });

/** Création / modification d'un jalon. Le statut est toujours celui calculé par le serveur. */
export function JalonDialog({ wsId, jalon, open, onOpenChange }: { wsId: number; jalon: Jalon | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useCreateJalon(wsId);
  const update = useUpdateJalon(wsId);
  const form = useForm<JalonForm>({ resolver: zodResolver(jalonSchema), defaultValues: jalon ? fromJalon(jalon) : empty() });
  const { errors } = form.formState;

  useEffect(() => {
    if (open) form.reset(jalon ? fromJalon(jalon) : empty());
  }, [open, jalon, form]);

  const onError = (e: Error, values: JalonForm) => {
    if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof JalonForm, { message: e.fieldMessage });
    else form.setError("root", { message: errorMessage(e) });
  };

  const onSubmit = form.handleSubmit((values) => {
    const body = { ...values, dateAtteinte: values.dateAtteinte ?? null };
    if (jalon) update.mutate({ id: jalon.id, body }, { onSuccess: () => onOpenChange(false), onError: (e) => onError(e, values) });
    else create.mutate(body, { onSuccess: () => onOpenChange(false), onError: (e) => onError(e, values) });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{jalon ? "Modifier le jalon" : "Nouveau jalon"}</DialogTitle>
          <DialogDescription>Un jalon marque une étape clé : validation, livraison, revue avec l'encadrant…</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <Field label="Nom" error={errors.nom?.message} required>
            {(a) => <Input {...a} autoFocus maxLength={200} placeholder="Ex. Maquettes validées" {...form.register("nom")} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date cible" error={errors.dateCible?.message} required>
              {(a) => <Input {...a} type="date" {...form.register("dateCible")} />}
            </Field>
            {jalon && (
              <Field label="Atteint le" hint="Vide = pas encore atteint." error={errors.dateAtteinte?.message}>
                {(a) => <Input {...a} type="date" {...form.register("dateAtteinte", { setValueAs: (v: string | null) => (v ? v : null) })} />}
              </Field>
            )}
          </div>
          <Field label="Condition de passage" hint="Ce qui doit être vrai pour considérer le jalon atteint." error={errors.conditionPassage?.message}>
            {(a) => <Textarea {...a} rows={3} maxLength={1000} {...form.register("conditionPassage")} />}
          </Field>
          <Field label="Livrables liés" error={errors.livrablesLies?.message}>
            {(a) => <Textarea {...a} rows={2} maxLength={1000} {...form.register("livrablesLies")} />}
          </Field>
          {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={create.isPending || update.isPending}>
              {jalon ? "Enregistrer" : "Ajouter le jalon"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
