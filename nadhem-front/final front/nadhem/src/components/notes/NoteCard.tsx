import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2 } from "lucide-react";
import { ApiError } from "@/api/client";
import type { Note } from "@/api/types";
import { useDeleteNote, useUpdateNote } from "@/hooks/useNotes";
import { formatDate, formatRelative } from "@/lib/dates";
import { noteSchema, type NoteForm } from "@/lib/schemas";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";

interface Props {
  wsId: number;
  note: Note;
  /** Seul l'auteur peut modifier (règle serveur) — et seulement s'il peut écrire. */
  canEdit: boolean;
  /** L'auteur ou le responsable peut supprimer (règle serveur). */
  canDelete: boolean;
}

export function NoteCard({ wsId, note, canEdit, canDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const update = useUpdateNote(wsId);
  const remove = useDeleteNote(wsId);
  const form = useForm<NoteForm>({ resolver: zodResolver(noteSchema), defaultValues: { contenu: note.contenu } });

  const save = form.handleSubmit((values) =>
    update.mutate(
      { id: note.id, body: { contenu: values.contenu.trim() } },
      {
        onSuccess: () => setEditing(false),
        onError: (e) => form.setError("contenu", { message: e instanceof ApiError ? e.fieldMessage : "Impossible d'enregistrer" }),
      },
    ),
  );

  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar nom={note.auteurNom} size="sm" decorative />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{note.auteurNom}</p>
          <p className="text-xs text-muted-foreground">
            <time dateTime={note.dateModif} title={formatDate(note.dateModif)}>
              {formatRelative(note.dateModif)}
            </time>
          </p>
        </div>
        {!editing && (canEdit || canDelete) && (
          <div className="flex shrink-0 gap-1">
            {canEdit && (
              <Tooltip label="Modifier">
                <Button variant="ghost" size="icon-sm" aria-label={`Modifier la note de ${note.auteurNom}`} onClick={() => { form.reset({ contenu: note.contenu }); setEditing(true); }}>
                  <Pencil aria-hidden />
                </Button>
              </Tooltip>
            )}
            {canDelete && (
              <Tooltip label="Supprimer">
                <Button variant="ghost" size="icon-sm" aria-label={`Supprimer la note de ${note.auteurNom}`} onClick={() => setConfirming(true)}>
                  <Trash2 aria-hidden />
                </Button>
              </Tooltip>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <form noValidate onSubmit={save} className="space-y-3">
          <Field label="Modifier la note" error={form.formState.errors.contenu?.message}>
            {(a) => <Textarea {...a} rows={5} maxLength={5000} autoFocus {...form.register("contenu")} />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>Annuler</Button>
            <Button type="submit" size="sm" loading={update.isPending}>Enregistrer</Button>
          </div>
        </form>
      ) : (
        <p className="whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed">{note.contenu}</p>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Supprimer cette note ?"
        description="Elle disparaîtra pour toute l'équipe."
        confirmLabel="Supprimer"
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate(note.id, { onSettled: () => setConfirming(false) })}
      />
    </li>
  );
}
