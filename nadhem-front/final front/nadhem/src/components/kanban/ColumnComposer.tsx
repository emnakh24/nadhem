import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useCreateColonne } from "@/hooks/useKanban";
import { colonneSchema, type ColonneForm } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Colonne fantôme en fin de tableau pour en ajouter une. */
export function ColumnComposer({ wsId, nextOrdre }: { wsId: number; nextOrdre: number }) {
  const [open, setOpen] = useState(false);
  const create = useCreateColonne(wsId);
  const form = useForm<ColonneForm>({ resolver: zodResolver(colonneSchema), defaultValues: { titre: "", ordre: nextOrdre, finale: false } });

  const close = () => {
    setOpen(false);
    form.reset({ titre: "", ordre: nextOrdre, finale: false });
  };
  const onSubmit = form.handleSubmit((values) => create.mutate({ ...values, ordre: nextOrdre }, { onSuccess: close }));

  return (
    <div className="w-[300px] shrink-0">
      {open ? (
        <form
          noValidate
          onSubmit={onSubmit}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="space-y-3 rounded-xl border bg-card p-4 shadow-md"
          aria-label="Nouvelle colonne"
        >
          <Field label="Titre de la colonne" error={form.formState.errors.titre?.message} required>
            {(a) => <Input {...a} autoFocus placeholder="Ex. En revue" {...form.register("titre")} />}
          </Field>
          <Controller
            control={form.control}
            name="finale"
            render={({ field }) => (
              <div className="flex items-start gap-2.5">
                <Checkbox id="col-finale" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
                <Label htmlFor="col-finale" className="leading-snug">
                  Colonne « Terminé »
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">Les cartes qui y arrivent comptent comme achevées.</span>
                </Label>
              </div>
            )}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={create.isPending}>
              Créer
            </Button>
            <Button size="sm" variant="ghost" onClick={close}>
              Annuler
            </Button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-plum-200 text-sm font-medium text-muted-foreground transition-colors hover:border-brand-secondary hover:bg-surface/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-plum-800"
        >
          <Plus aria-hidden className="h-4 w-4" /> Ajouter une colonne
        </button>
      )}
    </div>
  );
}
