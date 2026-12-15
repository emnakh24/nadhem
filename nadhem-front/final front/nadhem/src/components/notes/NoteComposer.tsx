import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { ApiError } from "@/api/client";
import { useCreateNote } from "@/hooks/useNotes";
import { noteSchema, type NoteForm } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";

/** Nouvelle note partagée. Ctrl/Cmd + Entrée pour publier. */
export function NoteComposer({ wsId }: { wsId: number }) {
  const create = useCreateNote(wsId);
  const form = useForm<NoteForm>({ resolver: zodResolver(noteSchema), defaultValues: { contenu: "" } });
  const length = form.watch("contenu").length;

  const submit = form.handleSubmit((values) =>
    create.mutate(
      { contenu: values.contenu.trim() },
      {
        onSuccess: () => form.reset({ contenu: "" }),
        onError: (e) => form.setError("contenu", { message: e instanceof ApiError ? e.fieldMessage : "Impossible d'enregistrer la note" }),
      },
    ),
  );

  return (
    <form noValidate onSubmit={submit} className="space-y-3 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
      <Field
        label="Nouvelle note"
        hint="Visible par toute l'équipe, enseignant compris."
        error={form.formState.errors.contenu?.message}
        aside={<span className={`tabular text-xs ${length > 4800 ? "font-semibold text-sante-orange" : "text-muted-foreground"}`}>{length} / 5000</span>}
      >
        {(a) => (
          <Textarea
            {...a}
            rows={3}
            maxLength={5000}
            placeholder="Compte rendu de réunion, idée, lien utile…"
            {...form.register("contenu")}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                void submit();
              }
            }}
          />
        )}
      </Field>
      <div className="flex items-center justify-end gap-3">
        <span className="hidden text-xs text-muted-foreground sm:inline">Ctrl + Entrée pour publier</span>
        <Button type="submit" loading={create.isPending} disabled={length === 0}>
          <Send aria-hidden /> Publier
        </Button>
      </div>
    </form>
  );
}
