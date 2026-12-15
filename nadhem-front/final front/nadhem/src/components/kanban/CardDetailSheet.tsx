import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Columns3, Trash2, UserRound } from "lucide-react";
import { ApiError, errorMessage } from "@/api/client";
import type { Card } from "@/api/types";
import { useAssignCard, useCard, useDeleteCard, useMoveCard, useUpdateCard, type Board } from "@/hooks/useKanban";
import { useAssignableMembres, useMembres } from "@/hooks/useMembres";
import { cardSchema, type CardForm } from "@/lib/schemas";
import { formatDate, isPast } from "@/lib/dates";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { PrioriteBadge } from "@/components/domain/badges";
import { PRIORITES } from "./CardComposer";
import { PlanningSection } from "./PlanningSection";
import { SubtaskList } from "./SubtaskList";

interface CardDetailSheetProps {
  wsId: number;
  cardId: number | null;
  board: Board;
  canWrite: boolean;
  onClose: () => void;
}

const toForm = (c: Card): CardForm => ({ titre: c.titre, description: c.description, dateEcheance: c.dateEcheance, priorite: c.priorite, ordre: c.ordre });

function DetailBody({ wsId, card, board, canWrite, onDeleted }: { wsId: number; card: Card; board: Board; canWrite: boolean; onDeleted: () => void }) {
  const update = useUpdateCard(wsId);
  const assign = useAssignCard(wsId);
  const move = useMoveCard(wsId);
  const remove = useDeleteCard(wsId);
  const assignables = useAssignableMembres(wsId);
  const membres = useMembres(wsId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const form = useForm<CardForm>({ resolver: zodResolver(cardSchema), defaultValues: toForm(card) });
  const { errors, isDirty } = form.formState;

  // Nouvelle carte, ou mise à jour serveur sans modification locale en cours
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(toForm(card));
  }, [card, form]);

  const onSubmit = form.handleSubmit((values) =>
    update.mutate(
      { card, patch: { titre: values.titre, description: values.description, dateEcheance: values.dateEcheance, priorite: values.priorite } },
      {
        onSuccess: (saved) => form.reset(toForm(saved)),
        onError: (e) => {
          if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof CardForm, { message: e.fieldMessage });
          else form.setError("root", { message: errorMessage(e) });
        },
      },
    ),
  );

  const colonne = board.colonnes.find((c) => c.id === card.colonneId);
  const auteur = membres.data?.find((m) => m.userId === card.creerParId)?.nom;
  const assignee = membres.data?.find((m) => m.userId === card.assigneAId);
  const overdue = !board.finaleIds.has(card.colonneId) && isPast(card.dateEcheance);

  return (
    <>
      <SheetHeader>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Columns3 aria-hidden className="h-4 w-4" /> {colonne?.titre ?? "—"}
          <PrioriteBadge priorite={card.priorite} />
          {overdue && <span className="font-semibold text-destructive">· échéance dépassée</span>}
        </div>
        <SheetTitle className="text-balance">{card.titre}</SheetTitle>
        <SheetDescription>
          Créée le {formatDate(card.createdAt)}
          {auteur ? ` par ${auteur}` : ""}
        </SheetDescription>
      </SheetHeader>

      <SheetBody className="space-y-8">
        {/* Métadonnées à effet immédiat */}
        <fieldset disabled={!canWrite} className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Colonne et assignation</legend>
          <Field label="Colonne">
            {(a) => (
              <Select value={String(card.colonneId)} onValueChange={(v) => move.move({ card, toColonneId: Number(v), toIndex: Number.MAX_SAFE_INTEGER })}>
                <SelectTrigger {...a}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {board.colonnes.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.titre}
                      {c.finale ? " (terminé)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
          <Field label="Assignée à">
            {(a) => (
              <Select value={card.assigneAId === null ? "none" : String(card.assigneAId)} onValueChange={(v) => assign.mutate({ card, userId: v === "none" ? null : Number(v) })}>
                <SelectTrigger {...a}>
                  <span className="flex min-w-0 items-center gap-2">
                    {assignee ? <Avatar nom={assignee.nom} size="xs" decorative /> : <UserRound aria-hidden className="h-4 w-4 text-muted-foreground" />}
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Personne</SelectItem>
                  {(assignables.data ?? []).map((m) => (
                    <SelectItem key={m.userId} value={String(m.userId)}>
                      {m.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </fieldset>

        {/* Contenu de la carte (enregistrement explicite) */}
        <form noValidate onSubmit={onSubmit} className="space-y-4" aria-label="Contenu de la carte">
          <fieldset disabled={!canWrite} className="space-y-4">
            <legend className="sr-only">Contenu de la carte</legend>
            <Field label="Titre" error={errors.titre?.message} required>
              {(a) => <Input {...a} maxLength={200} className="font-display text-lg" {...form.register("titre")} />}
            </Field>
            <Field label="Description" error={errors.description?.message} required>
              {(a) => <Textarea {...a} rows={5} maxLength={2000} {...form.register("description")} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Échéance" error={errors.dateEcheance?.message} required>
                {(a) => (
                  <div className="relative">
                    <CalendarDays aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input {...a} type="date" className="pl-9" {...form.register("dateEcheance")} />
                  </div>
                )}
              </Field>
              <Field label="Priorité">
                {(a) => (
                  <Controller
                    control={form.control}
                    name="priorite"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={!canWrite}>
                        <SelectTrigger {...a}>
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
          </fieldset>
          {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
          {canWrite && isDirty && (
            <div className="sticky bottom-0 flex items-center justify-between gap-3 rounded-lg border bg-popover/95 px-3 py-2 shadow-md backdrop-blur">
              <p className="text-sm font-medium">Modifications non enregistrées</p>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => form.reset(toForm(card))}>
                  Annuler
                </Button>
                <Button type="submit" size="sm" loading={update.isPending}>
                  Enregistrer
                </Button>
              </div>
            </div>
          )}
        </form>

        <SubtaskList wsId={wsId} cardId={card.id} canWrite={canWrite} />
        <PlanningSection wsId={wsId} card={card} cards={board.allCards} canWrite={canWrite} />
      </SheetBody>

      {canWrite && (
        <SheetFooter className="justify-end">
          <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2 aria-hidden /> Supprimer la carte
          </Button>
        </SheetFooter>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        destructive
        title={`Supprimer « ${card.titre} » ?`}
        description="La carte, ses sous-tâches et son planning seront supprimés. Les cartes qui en dépendaient perdront ce prédécesseur."
        confirmLabel="Supprimer"
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(card, {
            onSuccess: () => {
              setConfirmDelete(false);
              onDeleted();
            },
          })
        }
      />
    </>
  );
}

/** Panneau latéral de détail d'une carte (ouvert via ?carte=ID). */
export function CardDetailSheet({ wsId, cardId, board, canWrite, onClose }: CardDetailSheetProps) {
  const card = useCard(wsId, cardId);
  // Le tableau est mis à jour de façon optimiste : il fait foi pour la colonne et l'ordre
  const current = cardId !== null ? (board.cardById.get(cardId) ?? card.data) : undefined;
  return (
    <Sheet open={cardId !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" aria-describedby={undefined}>
        {current ? (
          <DetailBody key={current.id} wsId={wsId} card={current} board={board} canWrite={canWrite} onDeleted={onClose} />
        ) : card.error ? (
          <div className="space-y-4 p-6">
            <SheetTitle>Carte introuvable</SheetTitle>
            <Alert tone="error">{errorMessage(card.error)}</Alert>
            <Button variant="outline" onClick={onClose}>
              Fermer
            </Button>
          </div>
        ) : (
          <div className="space-y-4 p-6" role="status">
            <SheetTitle className="sr-only">Chargement de la carte</SheetTitle>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10" />
            <Skeleton className="h-32" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
