import { http } from "./client";
import type { SousTache, SousTacheRequest } from "./types";

export const sousTachesApi = {
  listByCard: (cardId: number, signal?: AbortSignal) =>
    http.get<SousTache[]>(`/api/soustaches/card/${cardId}`, undefined, signal),
  get: (id: number, signal?: AbortSignal) => http.get<SousTache>(`/api/soustaches/${id}`, undefined, signal),
  create: (cardId: number, body: SousTacheRequest) => http.post<SousTache>("/api/soustaches", body, { cardId }),
  update: (id: number, body: SousTacheRequest) => http.put<SousTache>(`/api/soustaches/${id}`, body),
  toggle: (id: number) => http.put<SousTache>(`/api/soustaches/${id}/toggle`),
  remove: (id: number) => http.del(`/api/soustaches/${id}`),
};
