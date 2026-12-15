import { http } from "./client";
import type { Card, CardRequest } from "./types";

/** Il n'existe pas d'endpoint « toutes les cartes de l'espace » : une requête par colonne. */
export const cardsApi = {
  listByColonne: (colonneId: number, signal?: AbortSignal) =>
    http.get<Card[]>(`/api/cards/colonne/${colonneId}`, undefined, signal),
  get: (id: number, signal?: AbortSignal) => http.get<Card>(`/api/cards/${id}`, undefined, signal),
  create: (colonneId: number, body: CardRequest) => http.post<Card>("/api/cards", body, { colonneId }),
  update: (id: number, body: CardRequest) => http.put<Card>(`/api/cards/${id}`, body),
  move: (id: number, nouvelleColonneId: number) => http.put<Card>(`/api/cards/${id}/move`, undefined, { nouvelleColonneId }),
  assign: (id: number, userId: number) => http.put<Card>(`/api/cards/${id}/assign`, undefined, { userId }),
  unassign: (id: number) => http.put<Card>(`/api/cards/${id}/unassign`),
  remove: (id: number) => http.del(`/api/cards/${id}`),
};

/** Construit un CardRequest complet à partir d'une carte (le PUT exige tous les champs obligatoires). */
export function toCardRequest(card: Card, patch: Partial<CardRequest> = {}): CardRequest {
  return {
    titre: card.titre,
    description: card.description,
    dateEcheance: card.dateEcheance,
    priorite: card.priorite,
    ordre: card.ordre,
    ...patch,
  };
}
