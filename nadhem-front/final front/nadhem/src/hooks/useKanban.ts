import { useMemo } from "react";
import { useMutation, useQueries, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { cardsApi, toCardRequest } from "@/api/cards";
import { colonnesApi, COLONNES_GABARIT } from "@/api/colonnes";
import type { Card, CardRequest, Colonne, ColonneRequest } from "@/api/types";
import { invalidateCards, invalidateComputed } from "./invalidate";
import { qk } from "./keys";

const byOrdre = <T extends { ordre: number; id: number }>(a: T, b: T) => a.ordre - b.ordre || a.id - b.id;

/* ─────────────────────────── Colonnes */

export function useColonnes(wsId: number) {
  return useQuery({
    queryKey: qk.colonnes(wsId),
    queryFn: ({ signal }) => colonnesApi.list(wsId, signal),
    select: (list) => [...list].sort(byOrdre),
  });
}

export function useCreateColonne(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ColonneRequest) => colonnesApi.create(wsId, body),
    onSuccess: (col) => {
      qc.setQueryData<Colonne[]>(qk.colonnes(wsId), (old) => (old ? [...old, col] : [col]));
      qc.setQueryData<Card[]>(qk.cards(wsId, col.id), []);
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
    meta: { success: "Colonne ajoutée" },
  });
}

/** Crée le gabarit « À faire / En cours / Terminé (finale) » pour un espace vide. */
export function useCreateColonnesGabarit(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const created: Colonne[] = [];
      // Séquentiel pour garantir l'ordre de création côté serveur
      for (const body of COLONNES_GABARIT) created.push(await colonnesApi.create(wsId, body));
      return created;
    },
    onSuccess: (cols) => {
      qc.setQueryData<Colonne[]>(qk.colonnes(wsId), cols);
      for (const c of cols) qc.setQueryData<Card[]>(qk.cards(wsId, c.id), []);
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.colonnes(wsId) }),
    meta: { success: "Tableau prêt : À faire, En cours, Terminé" },
  });
}

export function useUpdateColonne(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ColonneRequest }) => colonnesApi.update(id, body),
    onMutate: async ({ id, body }) => {
      await qc.cancelQueries({ queryKey: qk.colonnes(wsId) });
      const prev = qc.getQueryData<Colonne[]>(qk.colonnes(wsId));
      qc.setQueryData<Colonne[]>(qk.colonnes(wsId), (old) => old?.map((c) => (c.id === id ? { ...c, ...body } : c)));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(qk.colonnes(wsId), ctx?.prev),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.colonnes(wsId) });
      void invalidateComputed(qc, wsId); // « finale » influence la santé
    },
  });
}

/** Réordonne les colonnes (PUT de chaque colonne dont l'ordre change), avec mise à jour optimiste. */
export function useReorderColonnes(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ordered: Colonne[]) => {
      const changes = ordered.map((c, i) => ({ c, i })).filter(({ c, i }) => c.ordre !== i);
      await Promise.all(changes.map(({ c, i }) => colonnesApi.update(c.id, { titre: c.titre, finale: c.finale, ordre: i })));
    },
    onMutate: async (ordered) => {
      await qc.cancelQueries({ queryKey: qk.colonnes(wsId) });
      const prev = qc.getQueryData<Colonne[]>(qk.colonnes(wsId));
      qc.setQueryData<Colonne[]>(qk.colonnes(wsId), ordered.map((c, i) => ({ ...c, ordre: i })));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(qk.colonnes(wsId), ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.colonnes(wsId) }),
  });
}

export function useDeleteColonne(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => colonnesApi.remove(id),
    onSuccess: (_d, id) => {
      qc.setQueryData<Colonne[]>(qk.colonnes(wsId), (old) => old?.filter((c) => c.id !== id));
      qc.removeQueries({ queryKey: qk.cards(wsId, id) });
      void invalidateCards(qc, wsId);
    },
    meta: { success: "Colonne supprimée" },
  });
}

/* ─────────────────────────── Tableau complet */

export interface Board {
  colonnes: Colonne[];
  cardsByColonne: Record<number, Card[]>;
  allCards: Card[];
  cardById: Map<number, Card>;
  finaleIds: Set<number>;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => void;
}

/** Colonnes + cartes de chaque colonne (une requête par colonne, en parallèle). */
export function useBoard(wsId: number): Board {
  const colonnesQ = useColonnes(wsId);
  const colonnes = useMemo(() => colonnesQ.data ?? [], [colonnesQ.data]);

  const cardsQs = useQueries({
    queries: colonnes.map((c) => ({
      queryKey: qk.cards(wsId, c.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => cardsApi.listByColonne(c.id, signal),
    })),
  });

  const cardsData = cardsQs.map((q) => q.data);
  const cardsKey = cardsQs.map((q) => q.dataUpdatedAt).join(",");

  return useMemo(() => {
    const cardsByColonne: Record<number, Card[]> = {};
    colonnes.forEach((c, i) => {
      cardsByColonne[c.id] = [...(cardsData[i] ?? [])].sort(byOrdre);
    });
    const allCards = Object.values(cardsByColonne).flat();
    const firstError = colonnesQ.error ?? cardsQs.find((q) => q.error)?.error ?? null;
    return {
      colonnes,
      cardsByColonne,
      allCards,
      cardById: new Map(allCards.map((c) => [c.id, c])),
      finaleIds: new Set(colonnes.filter((c) => c.finale).map((c) => c.id)),
      isLoading: colonnesQ.isLoading || cardsQs.some((q) => q.isLoading),
      isFetching: colonnesQ.isFetching || cardsQs.some((q) => q.isFetching),
      error: firstError,
      refetch: () => {
        void colonnesQ.refetch();
        cardsQs.forEach((q) => void q.refetch());
      },
    };
    // cardsKey résume l'état des requêtes de cartes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colonnes, cardsKey, colonnesQ.error, colonnesQ.isLoading, colonnesQ.isFetching]);
}

/* ─────────────────────────── Cartes */

export function useCard(wsId: number, cardId: number | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: qk.card(wsId, cardId ?? -1),
    queryFn: ({ signal }) => cardsApi.get(cardId ?? -1, signal),
    enabled: cardId !== null,
    initialData: () => {
      if (cardId === null) return undefined;
      const lists = qc.getQueriesData<Card[]>({ queryKey: qk.cardsRoot(wsId) });
      for (const [, list] of lists) {
        const found = list?.find((c) => c.id === cardId);
        if (found) return found;
      }
      return undefined;
    },
  });
}

/** Remplace une carte dans les listes en cache et dans son cache de détail. */
function writeCard(qc: QueryClient, wsId: number, card: Card): void {
  qc.setQueryData<Card[]>(qk.cards(wsId, card.colonneId), (old) => {
    if (!old) return old;
    return old.some((c) => c.id === card.id) ? old.map((c) => (c.id === card.id ? card : c)) : [...old, card];
  });
  qc.setQueryData(qk.card(wsId, card.id), card);
}

export function useCreateCard(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ colonneId, body }: { colonneId: number; body: CardRequest }) => cardsApi.create(colonneId, body),
    onSuccess: (card) => {
      writeCard(qc, wsId, card);
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Carte créée", silent: true },
  });
}

export function useUpdateCard(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ card, patch }: { card: Card; patch: Partial<CardRequest> }) => cardsApi.update(card.id, toCardRequest(card, patch)),
    onMutate: async ({ card, patch }) => {
      await qc.cancelQueries({ queryKey: qk.cards(wsId, card.colonneId) });
      const prev = qc.getQueryData<Card[]>(qk.cards(wsId, card.colonneId));
      writeCard(qc, wsId, { ...card, ...patch, priorite: patch.priorite ?? card.priorite });
      return { prev, card };
    },
    onError: (_e, _v, ctx) => {
      if (!ctx) return;
      qc.setQueryData(qk.cards(wsId, ctx.card.colonneId), ctx.prev);
      qc.setQueryData(qk.card(wsId, ctx.card.id), ctx.card);
    },
    onSuccess: (card) => {
      writeCard(qc, wsId, card);
      void invalidateComputed(qc, wsId);
    },
    meta: { silent: true },
  });
}

export function useDeleteCard(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (card: Card) => cardsApi.remove(card.id),
    onMutate: async (card) => {
      await qc.cancelQueries({ queryKey: qk.cards(wsId, card.colonneId) });
      const prev = qc.getQueryData<Card[]>(qk.cards(wsId, card.colonneId));
      qc.setQueryData<Card[]>(qk.cards(wsId, card.colonneId), (old) => old?.filter((c) => c.id !== card.id));
      return { prev };
    },
    onError: (_e, card, ctx) => qc.setQueryData(qk.cards(wsId, card.colonneId), ctx?.prev),
    onSuccess: (_d, card) => {
      qc.removeQueries({ queryKey: qk.card(wsId, card.id) });
      qc.removeQueries({ queryKey: qk.sousTaches(wsId, card.id) });
      // Peut avoir été prédécesseur d'autres cartes
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Carte supprimée" },
  });
}

export interface MoveCardInput {
  card: Card;
  toColonneId: number;
  /** Position visée dans la colonne d'arrivée (0 = en haut). */
  toIndex: number;
}

interface MovePlan {
  card: Card;
  toColonneId: number;
  fromKey: readonly unknown[];
  toKey: readonly unknown[];
  /** Colonne de départ sans la carte (si changement de colonne). */
  source: Card[];
  /** Colonne d'arrivée dans le nouvel ordre, ordres réécrits 0..n. */
  target: Card[];
  /** Cartes dont l'ordre doit être persisté (données d'origine + nouvel ordre). */
  updates: { card: Card; ordre: number }[];
}

/** Calcule le nouvel état des colonnes à partir du cache, avant toute mise à jour optimiste. */
function planMove(qc: QueryClient, wsId: number, { card, toColonneId, toIndex }: MoveCardInput): MovePlan {
  const fromKey = qk.cards(wsId, card.colonneId);
  const toKey = qk.cards(wsId, toColonneId);
  const same = card.colonneId === toColonneId;
  const source = [...(qc.getQueryData<Card[]>(fromKey) ?? [])].sort(byOrdre).filter((c) => c.id !== card.id);
  const base = same ? source : [...(qc.getQueryData<Card[]>(toKey) ?? [])].sort(byOrdre);
  const index = Math.max(0, Math.min(toIndex, base.length));
  const ordered = [...base.slice(0, index), card, ...base.slice(index)];
  // La carte déplacée est toujours réécrite en cas de changement de colonne (le serveur la place en fin de colonne)
  const updates = ordered.map((c, i) => ({ card: c, ordre: i })).filter(({ card: c, ordre }) => c.ordre !== ordre || (!same && c.id === card.id));
  return {
    card,
    toColonneId,
    fromKey,
    toKey,
    source,
    target: ordered.map((c, i) => ({ ...c, colonneId: toColonneId, ordre: i })),
    updates,
  };
}

/**
 * Glisser-déposer : change de colonne via PUT /move si besoin, puis persiste l'ordre des cartes
 * de la colonne d'arrivée (PUT de chaque carte dont l'ordre change). Mise à jour optimiste + rollback.
 * Utiliser `move(input)` ; le cache est lu au moment de l'appel.
 */
export function useMoveCard(wsId: number) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (plan: MovePlan) => {
      let moved = plan.card;
      if (plan.card.colonneId !== plan.toColonneId) moved = await cardsApi.move(plan.card.id, plan.toColonneId);
      await Promise.all(
        plan.updates.map(({ card, ordre }) =>
          cardsApi.update(card.id, toCardRequest(card.id === moved.id ? moved : card, { ordre })),
        ),
      );
      return moved;
    },
    onMutate: async (plan) => {
      // Écriture optimiste AVANT toute attente : évite une image intermédiaire entre la fin du drag et le cache
      const prevFrom = qc.getQueryData<Card[]>(plan.fromKey);
      const prevTo = qc.getQueryData<Card[]>(plan.toKey);
      if (plan.card.colonneId !== plan.toColonneId) qc.setQueryData<Card[]>(plan.fromKey, plan.source);
      qc.setQueryData<Card[]>(plan.toKey, plan.target);
      // Annule les rafraîchissements en vol sans restaurer l'ancien état
      await Promise.all([qc.cancelQueries({ queryKey: plan.fromKey }, { revert: false }), qc.cancelQueries({ queryKey: plan.toKey }, { revert: false })]);
      return { prevFrom, prevTo };
    },
    onError: (_e, plan, ctx) => {
      qc.setQueryData(plan.fromKey, ctx?.prevFrom);
      qc.setQueryData(plan.toKey, ctx?.prevTo);
    },
    onSettled: (_d, _e, plan) => {
      void qc.invalidateQueries({ queryKey: plan.fromKey });
      if (plan.toColonneId !== plan.card.colonneId) void qc.invalidateQueries({ queryKey: plan.toKey });
      void qc.invalidateQueries({ queryKey: qk.card(wsId, plan.card.id) });
      void invalidateComputed(qc, wsId);
    },
  });
  const move = (input: MoveCardInput, options?: Parameters<typeof mutation.mutate>[1]) =>
    mutation.mutate(planMove(qc, wsId, input), options);
  return { ...mutation, move };
}

export function useAssignCard(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ card, userId }: { card: Card; userId: number | null }) =>
      userId === null ? cardsApi.unassign(card.id) : cardsApi.assign(card.id, userId),
    onMutate: async ({ card, userId }) => {
      await qc.cancelQueries({ queryKey: qk.cards(wsId, card.colonneId) });
      const prev = qc.getQueryData<Card[]>(qk.cards(wsId, card.colonneId));
      writeCard(qc, wsId, { ...card, assigneAId: userId });
      return { prev, card };
    },
    onError: (_e, _v, ctx) => {
      if (!ctx) return;
      qc.setQueryData(qk.cards(wsId, ctx.card.colonneId), ctx.prev);
      qc.setQueryData(qk.card(wsId, ctx.card.id), ctx.card);
    },
    onSuccess: (card) => writeCard(qc, wsId, card),
  });
}
