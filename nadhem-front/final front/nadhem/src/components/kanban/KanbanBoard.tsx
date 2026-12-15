import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { Card, Colonne } from "@/api/types";
import { useMe } from "@/hooks/useAuth";
import { useMembres } from "@/hooks/useMembres";
import { useMoveCard, useReorderColonnes, type Board } from "@/hooks/useKanban";
import { usePlanning } from "@/hooks/usePlanning";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Flip, gsap } from "@/lib/gsap";
import { particleBurst } from "@/components/fx/particleBurst";
import { makeAnnouncements, screenReaderInstructions } from "./announcements";
import { BoardToolbar, EMPTY_FILTERS, filtersActive, type BoardFilters } from "./BoardToolbar";
import { buildItems, findContainer, locate, moveAcross, parseDndId, reorderWithin, type BoardItems, type DndId } from "./boardState";
import { ColumnComposer } from "./ColumnComposer";
import { CardView } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";
import { KanbanContext, type KanbanContextValue, type PlanningInfo } from "./KanbanContext";

interface KanbanBoardProps {
  wsId: number;
  board: Board;
  canWrite: boolean;
  onOpenCard: (cardId: number) => void;
}

type FlipState = ReturnType<typeof Flip.getState>;

function matches(card: Card, f: BoardFilters, meId: number | undefined): boolean {
  const q = f.query.trim().toLowerCase();
  if (q && !card.titre.toLowerCase().includes(q) && !card.description.toLowerCase().includes(q)) return false;
  if (f.priorite !== "all" && card.priorite !== f.priorite) return false;
  if (f.assignee === "me") return card.assigneAId !== null && card.assigneAId === meId;
  if (f.assignee === "none") return card.assigneAId === null;
  if (f.assignee !== "all") return card.assigneAId === Number(f.assignee);
  return true;
}

/**
 * Tableau Kanban : glisser-déposer (souris, tactile, clavier), réordonnancements animés (GSAP Flip),
 * confettis à l'arrivée en colonne finale, filtres.
 */
export function KanbanBoard({ wsId, board, canWrite, onOpenCard }: KanbanBoardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const me = useMe();
  const membres = useMembres(wsId);
  const planning = usePlanning(wsId);
  const move = useMoveCard(wsId);
  const reorderColonnes = useReorderColonnes(wsId);
  // Les objets de mutation changent à chaque rendu : on passe par des refs pour garder des callbacks stables
  const moveRef = useRef(move);
  moveRef.current = move;
  const reorderRef = useRef(reorderColonnes);
  reorderRef.current = reorderColonnes;
  const lastDragEnd = useRef(0);
  const [filters, setFilters] = useState<BoardFilters>(EMPTY_FILTERS);
  const filtering = filtersActive(filters);
  const dragDisabled = !canWrite || filtering;

  /* ── Données dérivées */
  const memberNames = useMemo(() => new Map((membres.data ?? []).map((m) => [m.userId, m.nom])), [membres.data]);
  const planningById = useMemo(() => {
    const map = new Map<number, PlanningInfo>();
    for (const t of planning.data?.taches ?? []) map.set(t.id, { duree: t.duree, critique: t.critique, marge: t.marge });
    return map;
  }, [planning.data]);

  const serverItems = useMemo(() => buildItems(board.colonnes.map((c) => c.id), board.cardsByColonne), [board.colonnes, board.cardsByColonne]);

  /* ── État de drag : copie locale de l'ordre, affichée pendant le geste */
  const [dragItems, setDragItems] = useState<BoardItems | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const origin = useRef<{ col: number; index: number } | null>(null);
  const items = dragItems ?? serverItems;

  // Après un dépôt, l'ordre local reste affiché jusqu'à ce que le cache change (mise à jour optimiste
  // ou rollback) : aucune image intermédiaire. Filet de sécurité : 1,5 s.
  const serverAtDrop = useRef<BoardItems | null>(null);
  useEffect(() => {
    if (activeId !== null || dragItems === null || serverAtDrop.current === null) return;
    if (serverItems !== serverAtDrop.current) {
      serverAtDrop.current = null;
      setDragItems(null);
      return;
    }
    const t = window.setTimeout(() => {
      serverAtDrop.current = null;
      setDragItems(null);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [serverItems, activeId, dragItems]);

  /* ── Animations Flip pour les déplacements sans souris (menus, colonnes) */
  const flipState = useRef<FlipState | null>(null);
  const captureFlip = useCallback(() => {
    if (reduced || !rootRef.current) return;
    flipState.current = Flip.getState(rootRef.current.querySelectorAll("[data-flip-id]"));
  }, [reduced]);
  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state || !rootRef.current) return;
    flipState.current = null;
    Flip.from(state, { targets: rootRef.current.querySelectorAll("[data-flip-id]"), duration: 0.55, ease: "power3.inOut", nested: true, prune: true });
  }, [serverItems, board.colonnes]);

  const celebrate = useCallback((cardId: number) => {
    requestAnimationFrame(() => {
      const el = rootRef.current?.querySelector(`[data-card-id="${cardId}"] > div`);
      if (el) particleBurst(el);
    });
  }, []);

  const persistMove = useCallback(
    (card: Card, toColonneId: number, toIndex: number) => {
      const intoFinale = board.finaleIds.has(toColonneId) && !board.finaleIds.has(card.colonneId);
      moveRef.current.move({ card, toColonneId, toIndex }, { onSuccess: () => intoFinale && celebrate(card.id) });
    },
    [board.finaleIds, celebrate],
  );

  const moveCard = useCallback(
    (card: Card, toColonneId: number, toIndex: number) => {
      captureFlip();
      persistMove(card, toColonneId, toIndex);
    },
    [captureFlip, persistMove],
  );

  const onMoveColumn = useCallback(
    (colonne: Colonne, direction: -1 | 1) => {
      const list = [...board.colonnes];
      const from = list.findIndex((c) => c.id === colonne.id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= list.length) return;
      const [moved] = list.splice(from, 1);
      if (!moved) return;
      list.splice(to, 0, moved);
      captureFlip();
      reorderRef.current.mutate(list);
    },
    [board.colonnes, captureFlip],
  );

  /* ── Capteurs : souris/tactile (seuil 6 px), clavier (Espace saisit, Entrée réservée à l'ouverture) */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const describe = useCallback(
    (id: DndId) => {
      const parsed = parseDndId(id);
      if (!parsed) return "une zone inconnue";
      if (parsed.type === "col") return `la colonne « ${board.colonnes.find((c) => c.id === parsed.id)?.titre ?? ""} »`;
      const pos = locate(items, parsed.id);
      const col = board.colonnes.find((c) => c.id === pos?.col);
      return pos && col ? `la position ${pos.index + 1} de « ${col.titre} »` : "une carte";
    },
    [board.colonnes, items],
  );
  const announcements = useMemo(() => makeAnnouncements(describe), [describe]);

  const onDragStart = ({ active }: DragStartEvent) => {
    const parsed = parseDndId(active.id);
    if (parsed?.type !== "card") return;
    origin.current = locate(serverItems, parsed.id);
    setActiveId(parsed.id);
    setDragItems(serverItems);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || activeId === null) return;
    setDragItems((current) => {
      const state = current ?? serverItems;
      const from = findContainer(state, active.id);
      const to = findContainer(state, over.id);
      if (from === null || to === null || from === to) return state;
      const overParsed = parseDndId(over.id);
      const target = state[to] ?? [];
      let index = target.length;
      if (overParsed?.type === "card") {
        const overIndex = target.indexOf(overParsed.id);
        const activeRect = active.rect.current.translated;
        const below = activeRect !== null && activeRect.top > over.rect.top + over.rect.height / 2;
        index = overIndex + (below ? 1 : 0);
      }
      return moveAcross(state, activeId, from, to, index);
    });
  };

  const onDragEnd = ({ over }: DragEndEvent) => {
    lastDragEnd.current = Date.now();
    const cardId = activeId;
    const start = origin.current;
    setActiveId(null);
    origin.current = null;
    if (cardId === null || !start || !over) {
      setDragItems(null);
      return;
    }
    let state = dragItems ?? serverItems;
    const col = findContainer(state, `card-${cardId}`);
    const overParsed = parseDndId(over.id);
    if (col !== null && overParsed?.type === "card" && overParsed.id !== cardId && findContainer(state, over.id) === col) {
      const list = state[col] ?? [];
      state = reorderWithin(state, col, list.indexOf(cardId), list.indexOf(overParsed.id));
    }
    const end = locate(state, cardId);
    const card = board.cardById.get(cardId);
    if (!end || !card || (end.col === start.col && end.index === start.index)) {
      setDragItems(null);
      return;
    }
    serverAtDrop.current = serverItems;
    setDragItems(state); // reste affiché jusqu'à la mise à jour optimiste du cache
    persistMove(card, end.col, end.index);
  };

  const onDragCancel = () => {
    lastDragEnd.current = Date.now();
    setActiveId(null);
    origin.current = null;
    setDragItems(null);
  };

  // Ignore le clic synthétique qui suit parfois un dépôt à la souris
  const openCard = useCallback(
    (id: number) => {
      if (Date.now() - lastDragEnd.current < 250) return;
      onOpenCard(id);
    },
    [onOpenCard],
  );

  /* ── Contexte partagé */
  const ctx = useMemo<KanbanContextValue>(
    () => ({
      wsId,
      canWrite,
      dragDisabled,
      colonnes: board.colonnes,
      finaleIds: board.finaleIds,
      memberName: (id) => (id === null ? null : (memberNames.get(id) ?? null)),
      planningOf: (id) => planningById.get(id) ?? null,
      openCard,
      moveCard,
    }),
    [wsId, canWrite, dragDisabled, board.colonnes, board.finaleIds, memberNames, planningById, openCard, moveCard],
  );

  const visibleCount = useMemo(() => board.allCards.filter((c) => matches(c, filters, me.data?.id)).length, [board.allCards, filters, me.data?.id]);
  const activeCard = activeId !== null ? board.cardById.get(activeId) : undefined;

  // Entrée du tableau
  useEffect(() => {
    if (!rootRef.current || reduced) return;
    const cols = rootRef.current.querySelectorAll("[data-flip-id^='col-']");
    gsap.from(cols, { opacity: 0, y: 24, duration: 0.6, stagger: 0.06, clearProps: "opacity,transform" });
    // une seule fois au montage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <KanbanContext.Provider value={ctx}>
      <div className="space-y-5">
        <BoardToolbar filters={filters} onChange={setFilters} membres={membres.data ?? []} visible={visibleCount} total={board.allCards.length} />
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          accessibility={{ announcements, screenReaderInstructions }}
        >
          <div
            ref={rootRef}
            data-lenis-prevent
            className="-mx-5 flex h-[calc(100dvh-15rem)] min-h-[440px] items-start gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10"
          >
            {board.colonnes.map((col, i) => {
              const all = (items[col.id] ?? []).map((id) => board.cardById.get(id)).filter((c): c is Card => c !== undefined);
              const shown = filtering ? all.filter((c) => matches(c, filters, me.data?.id)) : all;
              return (
                <KanbanColumn
                  key={col.id}
                  colonne={col}
                  cards={shown.map((c) => ({ ...c, colonneId: col.id }))}
                  index={i}
                  total={board.colonnes.length}
                  totalCards={all.length}
                  onMoveColumn={onMoveColumn}
                />
              );
            })}
            {canWrite && <ColumnComposer wsId={wsId} nextOrdre={board.colonnes.length} />}
          </div>
          <DragOverlay dropAnimation={reduced ? null : { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
            {activeCard ? <CardView card={activeCard} overlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </KanbanContext.Provider>
  );
}
