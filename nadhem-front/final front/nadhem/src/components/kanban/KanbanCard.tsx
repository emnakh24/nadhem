import { forwardRef, type HTMLAttributes, type KeyboardEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ArrowUpToLine, CalendarDays, Clock, Flame, MoreHorizontal, MoveRight, PanelRightOpen } from "lucide-react";
import type { Card } from "@/api/types";
import { formatDateShort, isPast } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { PrioriteBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cardDndId } from "./boardState";
import { useKanbanContext } from "./KanbanContext";

interface CardViewProps extends HTMLAttributes<HTMLDivElement> {
  card: Card;
  /** Rendu dans le DragOverlay : carte soulevée, inclinée. */
  overlay?: boolean;
}

/** Présentation d'une carte (utilisée dans la liste et dans le calque de drag). */
export const CardView = forwardRef<HTMLDivElement, CardViewProps>(function CardView({ card, overlay = false, className, ...props }, ref) {
  const { memberName, planningOf, finaleIds } = useKanbanContext();
  const assignee = memberName(card.assigneAId);
  const planning = planningOf(card.id);
  const done = finaleIds.has(card.colonneId);
  const overdue = !done && isPast(card.dateEcheance);

  return (
    <div
      ref={ref}
      className={cn(
        "group/card relative select-none rounded-lg border bg-card p-3.5 text-left shadow-xs outline-none",
        "transition-[box-shadow,border-color,transform] duration-fast ease-out",
        "hover:border-brand-secondary/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        overlay && "cursor-grabbing border-brand-secondary/60 shadow-lift [transform:rotate(-2.5deg)_scale(1.04)]",
        done && "bg-card/80",
        className,
      )}
      {...props}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5 pr-7">
        <PrioriteBadge priorite={card.priorite} />
        {planning?.critique && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
            <Flame aria-hidden className="h-3 w-3" /> Critique
          </span>
        )}
        {planning && (
          <span className="tabular inline-flex items-center gap-1 text-xs text-muted-foreground" title="Durée en jours ouvrés">
            <Clock aria-hidden className="h-3 w-3" />
            {planning.duree} j<span className="sr-only">ours ouvrés</span>
          </span>
        )}
      </div>
      <p className={cn("line-clamp-3 font-medium leading-snug", done && "text-muted-foreground line-through decoration-brand-secondary/60")}>{card.titre}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={cn("tabular inline-flex items-center gap-1.5 text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
          <CalendarDays aria-hidden className="h-3.5 w-3.5" />
          <span className="sr-only">Échéance </span>
          {formatDateShort(card.dateEcheance)}
          {overdue && <span>· en retard</span>}
        </span>
        {assignee ? (
          <Avatar nom={assignee} size="xs" />
        ) : (
          <span className="h-6 w-6 rounded-full border border-dashed border-plum-300 dark:border-plum-700" aria-label="Non assignée" role="img" />
        )}
      </div>
    </div>
  );
});

/** Actions clavier / souris équivalentes au drag & drop. */
function CardMenu({ card, index, total }: { card: Card; index: number; total: number }) {
  const { colonnes, moveCard, openCard } = useKanbanContext();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions pour « ${card.titre} »`}
        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-sm text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-secondary-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover/item:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <MoreHorizontal aria-hidden className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={() => openCard(card.id)}>
          <PanelRightOpen aria-hidden /> Ouvrir le détail
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <MoveRight aria-hidden /> Déplacer vers
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuLabel>Colonne</DropdownMenuLabel>
            {colonnes.map((c) => (
              <DropdownMenuItem key={c.id} disabled={c.id === card.colonneId} onSelect={() => moveCard(card, c.id, Number.MAX_SAFE_INTEGER)}>
                {c.titre}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem disabled={index === 0} onSelect={() => moveCard(card, card.colonneId, 0)}>
          <ArrowUpToLine aria-hidden /> En haut de la colonne
        </DropdownMenuItem>
        <DropdownMenuItem disabled={index === 0} onSelect={() => moveCard(card, card.colonneId, index - 1)}>
          <ArrowUp aria-hidden /> Monter
        </DropdownMenuItem>
        <DropdownMenuItem disabled={index >= total - 1} onSelect={() => moveCard(card, card.colonneId, index + 1)}>
          <ArrowDown aria-hidden /> Descendre
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Carte déplaçable : poignée = toute la carte ; Entrée ouvre le détail, Espace saisit la carte. */
export function SortableCard({ card, index, total }: { card: Card; index: number; total: number }) {
  const { dragDisabled, canWrite, openCard } = useKanbanContext();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cardDndId(card.id),
    data: { type: "card", cardId: card.id, titre: card.titre },
    disabled: dragDisabled,
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !isDragging) {
      e.preventDefault();
      openCard(card.id);
      return;
    }
    listeners?.onKeyDown?.(e);
  };

  return (
    <li
      ref={setNodeRef}
      data-flip-id={cardDndId(card.id)}
      data-card-id={card.id}
      className="group/item relative"
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <CardView
        card={card}
        {...attributes}
        {...listeners}
        onKeyDown={onKeyDown}
        onClick={() => openCard(card.id)}
        aria-roledescription={dragDisabled ? "carte" : "carte déplaçable"}
        aria-disabled={undefined}
        className={cn(!dragDisabled && "cursor-grab active:cursor-grabbing", isDragging && "border-dashed border-brand-secondary/70 bg-surface/60 opacity-40 shadow-none")}
      />
      {canWrite && <CardMenu card={card} index={index} total={total} />}
    </li>
  );
}
