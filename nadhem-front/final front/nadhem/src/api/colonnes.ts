import { http } from "./client";
import type { Colonne, ColonneRequest } from "./types";

export const colonnesApi = {
  list: (workspaceId: number, signal?: AbortSignal) =>
    http.get<Colonne[]>(`/api/colonnes/workspace/${workspaceId}`, undefined, signal),
  get: (id: number, signal?: AbortSignal) => http.get<Colonne>(`/api/colonnes/${id}`, undefined, signal),
  create: (workspaceId: number, body: ColonneRequest) => http.post<Colonne>("/api/colonnes", body, { workspaceId }),
  update: (id: number, body: ColonneRequest) => http.put<Colonne>(`/api/colonnes/${id}`, body),
  remove: (id: number) => http.del(`/api/colonnes/${id}`),
};

/** Gabarit proposé à la création d'un espace sans colonnes. */
export const COLONNES_GABARIT: ColonneRequest[] = [
  { titre: "À faire", ordre: 0, finale: false },
  { titre: "En cours", ordre: 1, finale: false },
  { titre: "Terminé", ordre: 2, finale: true },
];
