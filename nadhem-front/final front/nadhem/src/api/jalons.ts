import { http } from "./client";
import type { Jalon, JalonRequest } from "./types";

export const jalonsApi = {
  list: (workspaceId: number, signal?: AbortSignal) => http.get<Jalon[]>(`/api/jalons/workspace/${workspaceId}`, undefined, signal),
  create: (workspaceId: number, body: JalonRequest) => http.post<Jalon>("/api/jalons", body, { workspaceId }),
  update: (id: number, body: JalonRequest) => http.put<Jalon>(`/api/jalons/${id}`, body),
  remove: (id: number) => http.del(`/api/jalons/${id}`),
};

export function toJalonRequest(j: Jalon, patch: Partial<JalonRequest> = {}): JalonRequest {
  return {
    nom: j.nom,
    dateCible: j.dateCible,
    conditionPassage: j.conditionPassage,
    livrablesLies: j.livrablesLies,
    dateAtteinte: j.dateAtteinte,
    ...patch,
  };
}
