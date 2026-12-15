import { createContext, useContext } from "react";
import type { Card, Colonne } from "@/api/types";

export interface PlanningInfo {
  duree: number;
  critique: boolean;
  marge: number;
}

export interface KanbanContextValue {
  wsId: number;
  canWrite: boolean;
  /** Glisser-déposer coupé (lecture seule ou filtres actifs). */
  dragDisabled: boolean;
  colonnes: Colonne[];
  finaleIds: Set<number>;
  memberName: (userId: number | null) => string | null;
  planningOf: (cardId: number) => PlanningInfo | null;
  openCard: (cardId: number) => void;
  /** Déplacement sans souris (menu, clavier) : animé par GSAP Flip. */
  moveCard: (card: Card, toColonneId: number, toIndex: number) => void;
}

export const KanbanContext = createContext<KanbanContextValue | null>(null);

export function useKanbanContext(): KanbanContextValue {
  const ctx = useContext(KanbanContext);
  if (!ctx) throw new Error("useKanbanContext doit être utilisé dans <KanbanBoard>");
  return ctx;
}
