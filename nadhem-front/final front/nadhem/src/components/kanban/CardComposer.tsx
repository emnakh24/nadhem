import { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { ApiError } from "@/api/client";
import type { Priorite } from "@/api/types";
import { useCreateCard } from "@/hooks/useKanban";
import { cardSchema, type CardForm } from "@/lib/schemas";
import { addWorkdays, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const PRIORITES: { value: Priorite; label: string }[] = [
  { value: "HAUTE", label: "Haute" },
  { value: "MOYENNE", label: "Moyenne" },
  { value: "BASSE", label: "Basse" },
];

const defaults = (ordre: number): CardForm => ({ titre: "", description: "", dateEcheance: addWorkdays(todayISO(), 5), priorite: "MOYENNE", ordre });

/** Ajout rapide en bas de colonne. Titre, description et échéance sont obligatoires (contrat). */
export function CardComposer({ wsId, colonneId, nextOrdre }: { wsId: number; colonneId: number; nextOrdre: number }) {
  const [open, setOpen] = useState(false);
  const create = useCreateCard(wsId);
  const form = useForm<CardForm>({ resolver: zodResolver(cardSchema), defaultValues: defaults(nextOrdre) });
  const titreRef = useRef<HTMLInputElement | null>(null);
  const { errors } = form.formState;

  useEffect(() => {
    if (open) titreRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    form.reset(defaults(nextOrdre));
  };

  const onSubmit = form.handleSubmit((values) =>
    create.mutate(
      { colonneId, body: { ...values, ordre: nextOrdre } },
      {
        onSuccess: () => {
          form.reset({ ...defaults(nextOrdre + 1), dateEcheance: values.dateEcheance, priorite: values.priorite });
          titreRef.current?.focus();
        },
        onError: (e) => {
          if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof CardForm, { message: e.fieldMessage });
          else form.setError("root", { message: e.message });
        },
      },
    ),
  );

  if (!open) {
    return (
      <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Ajouter une carte
      </Button>
    );
  }

  const { ref: titreRegisterRef, ...titreField } = form.register("titre");
  return (
    <form
      noValidate
      onSubmit={onSubmit}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      }}
      className="space-y-3 rounded-lg border bg-card p-3 shadow-md"
      aria-label="Nouvelle carte"
    >
      <Field label="Titre" error={errors.titre?.message} required>
        {(a) => (
          <Input
            {...a}
            {...titreField}
            ref={(el) => {
              titreRegisterRef(el);
              titreRef.current = el;
            }}
            placeholder="Ex. Maquette de l'écran d'accueil"
            className="h-10"
          />
        )}
      </Field>
      <Field label="Description" error={errors.description?.message} required>
        {(a) => <Textarea {...a} rows={2} placeholder="Ce qu'il faut faire, en une phrase ou deux" className="min-h-[64px]" {...form.register("description")} />}
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Échéance" error={errors.dateEcheance?.message} required>
          {(a) => <Input {...a} type="date" className="h-10 px-2.5 text-sm" {...form.register("dateEcheance")} />}
        </Field>
        <Field label="Priorité">
          {(a) => (
            <Controller
              control={form.control}
              name="priorite"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...a} className="h-10 px-2.5 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
      </div>
      {errors.root?.message && <p className="text-sm font-medium text-destructive">{errors.root.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={create.isPending}>
          Ajouter
        </Button>
        <Button size="sm" variant="ghost" onClick={close}>
          Fermer
        </Button>
      </div>
    </form>
  );
}
