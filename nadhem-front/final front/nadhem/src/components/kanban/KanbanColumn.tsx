import { useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowLeft, ArrowRight, CheckCircle2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { Card, Colonne } from "@/api/types";
import { useDeleteColonne, useUpdateColonne } from "@/hooks/useKanban";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cardDndId, colDndId } from "./boardState";
import { CardComposer } from "./CardComposer";
import { SortableCard } from "./KanbanCard";
import { useKanbanContext } from "./KanbanContext";

interface KanbanColumnProps {
  colonne: Colonne;
  cards: Card[];
  index: number;
  total: number;
  /** Nombre total de cartes de la colonne (hors filtres). */
  totalCards: number;
  onMoveColumn: (colonne: Colonne, direction: -1 | 1) => void;
}

function TitleEditor({ colonne, onDone }: { colonne: Colonne; onDone: () => void }) {
  const { wsId } = useKanbanContext();
  const update = useUpdateColonne(wsId);
  const [value, setValue] = useState(colonne.titre);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.select(), []);

  const commit = () => {
    const titre = value.trim();
    if (titre && titre !== colonne.titre) update.mutate({ id: colonne.id, body: { titre, ordre: colonne.ordre, finale: colonne.finale } });
    onDone();
  };
  return (
    <Input
      ref={ref}
      value={value}
      maxLength={100}
      aria-label="Titre de la colonne"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") onDone();
      }}
      className="h-8 px-2 font-display text-base"
    />
  );
}

export function KanbanColumn({ colonne, cards, index, total, totalCards, onMoveColumn }: KanbanColumnProps) {
  const { wsId, canWrite, dragDisabled } = useKanbanContext();
  const { setNodeRef, isOver } = useDroppable({ id: colDndId(colonne.id), data: { type: "col", colonneId: colonne.id }, disabled: dragDisabled });
  const update = useUpdateColonne(wsId);
  const remove = useDeleteColonne(wsId);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const headingId = `col-title-${colonne.id}`;

  return (
    <section
      data-flip-id={colDndId(colonne.id)}
      aria-labelledby={headingId}
      className={cn(
        "flex max-h-full w-[300px] shrink-0 flex-col rounded-xl border bg-surface/70 transition-[background-color,border-color,box-shadow] duration-fast dark:bg-surface/50",
        colonne.finale && "border-sante-vert/30 bg-sante-vert-soft/50 dark:bg-sante-vert-soft/40",
        isOver && "border-brand-secondary/70 shadow-md",
      )}
    >
      <header className="flex items-center gap-2 px-3.5 pb-2 pt-3">
        {editing ? (
          <TitleEditor colonne={colonne} onDone={() => setEditing(false)} />
        ) : (
          <h2 id={headingId} className="min-w-0 flex-1 truncate font-display text-base" onDoubleClick={() => canWrite && setEditing(true)}>
            {colonne.titre}
          </h2>
        )}
        {colonne.finale && !editing && (
          <Badge variant="vert" size="sm" title="Colonne finale : les cartes y sont considérées comme terminées">
            <CheckCircle2 aria-hidden /> Fin
          </Badge>
        )}
        <span className="tabular grid h-6 min-w-6 place-items-center rounded-full bg-card px-1.5 text-xs font-semibold text-muted-foreground" aria-label={`${totalCards} carte${totalCards > 1 ? "s" : ""}`}>
          {cards.length !== totalCards ? `${cards.length}/${totalCards}` : totalCards}
        </span>
        {canWrite && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Options de la colonne « ${colonne.titre} »`}
              className="grid h-7 w-7 place-items-center rounded-sm text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MoreHorizontal aria-hidden className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem onSelect={() => setEditing(true)}>
                <Pencil aria-hidden /> Renommer
              </DropdownMenuItem>
              <DropdownMenuCheckboxItem
                checked={colonne.finale}
                onCheckedChange={(v) => update.mutate({ id: colonne.id, body: { titre: colonne.titre, ordre: colonne.ordre, finale: v === true } })}
              >
                Colonne « Terminé »
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={index === 0} onSelect={() => onMoveColumn(colonne, -1)}>
                <ArrowLeft aria-hidden /> Déplacer à gauche
              </DropdownMenuItem>
              <DropdownMenuItem disabled={index === total - 1} onSelect={() => onMoveColumn(colonne, 1)}>
                <ArrowRight aria-hidden /> Déplacer à droite
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden /> Supprimer la colonne
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      <SortableContext items={cards.map((c) => cardDndId(c.id))} strategy={verticalListSortingStrategy} disabled={dragDisabled}>
        <ul
          ref={setNodeRef}
          data-lenis-prevent
          aria-label={`Cartes de « ${colonne.titre} »`}
          className="flex min-h-[96px] flex-1 flex-col gap-2.5 overflow-y-auto px-2.5 pb-2.5 pt-1"
        >
          {cards.map((card, i) => (
            <SortableCard key={card.id} card={card} index={i} total={cards.length} />
          ))}
          {cards.length === 0 && (
            <li aria-hidden className={cn("grid flex-1 place-items-center rounded-lg border-2 border-dashed border-plum-200 p-4 text-center text-xs text-muted-foreground dark:border-plum-800", isOver && "border-brand-secondary")}>
              {canWrite ? "Dépose une carte ici" : "Aucune carte"}
            </li>
          )}
        </ul>
      </SortableContext>

      {canWrite && (
        <div className="border-t border-border/60 p-2">
          <CardComposer wsId={wsId} colonneId={colonne.id} nextOrdre={totalCards} />
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        destructive
        title={`Supprimer « ${colonne.titre} » ?`}
        description={
          totalCards > 0
            ? `Ses ${totalCards} carte${totalCards > 1 ? "s" : ""} (et leurs sous-tâches) seront supprimées définitivement. Déplace-les d'abord si tu veux les garder.`
            : "La colonne est vide ; elle sera simplement retirée du tableau."
        }
        confirmLabel="Supprimer"
        pending={remove.isPending}
        onConfirm={() => remove.mutate(colonne.id, { onSuccess: () => setConfirmDelete(false) })}
      />
    </section>
  );
}
