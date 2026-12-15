/**
 * État local du glisser-déposer (pur, sans React) : quelles cartes dans quelle colonne, dans quel ordre.
 * Pendant le drag, cet état est la source d'affichage ; au dépôt, il est traduit en un seul déplacement.
 */

export type DndId = string | number;
/** colonneId → ids de cartes, dans l'ordre affiché */
export type BoardItems = Record<number, number[]>;

export const cardDndId = (id: number) => `card-${id}`;
export const colDndId = (id: number) => `col-${id}`;

export function parseDndId(id: DndId): { type: "card" | "col"; id: number } | null {
  const m = /^(card|col)-(\d+)$/.exec(String(id));
  if (!m || !m[1] || !m[2]) return null;
  return { type: m[1] as "card" | "col", id: Number(m[2]) };
}

export function buildItems(colonneIds: number[], cardsByColonne: Record<number, { id: number }[]>): BoardItems {
  const items: BoardItems = {};
  for (const col of colonneIds) items[col] = (cardsByColonne[col] ?? []).map((c) => c.id);
  return items;
}

/** Colonne qui contient l'élément (carte ou colonne elle-même). */
export function findContainer(items: BoardItems, id: DndId): number | null {
  const parsed = parseDndId(id);
  if (!parsed) return null;
  if (parsed.type === "col") return parsed.id in items ? parsed.id : null;
  for (const [col, ids] of Object.entries(items)) if (ids.includes(parsed.id)) return Number(col);
  return null;
}

/** Déplace une carte vers une autre colonne à l'index donné (borné). */
export function moveAcross(items: BoardItems, cardId: number, from: number, to: number, index: number): BoardItems {
  const source = (items[from] ?? []).filter((id) => id !== cardId);
  const target = (from === to ? source : [...(items[to] ?? [])]).filter((id) => id !== cardId);
  const at = Math.max(0, Math.min(index, target.length));
  target.splice(at, 0, cardId);
  return { ...items, [from]: from === to ? target : source, [to]: target };
}

/** Réordonne dans une colonne (équivalent arrayMove). */
export function reorderWithin(items: BoardItems, col: number, fromIndex: number, toIndex: number): BoardItems {
  const list = [...(items[col] ?? [])];
  const [moved] = list.splice(fromIndex, 1);
  if (moved === undefined) return items;
  list.splice(Math.max(0, Math.min(toIndex, list.length)), 0, moved);
  return { ...items, [col]: list };
}

/** Position d'une carte : colonne + index. */
export function locate(items: BoardItems, cardId: number): { col: number; index: number } | null {
  for (const [col, ids] of Object.entries(items)) {
    const index = ids.indexOf(cardId);
    if (index >= 0) return { col: Number(col), index };
  }
  return null;
}
