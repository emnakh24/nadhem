import { http } from "./client";
import type { Echelle3, Risque, RisqueRequest } from "./types";

export const risquesApi = {
  list: (workspaceId: number, signal?: AbortSignal) => http.get<Risque[]>(`/api/risques/workspace/${workspaceId}`, undefined, signal),
  create: (workspaceId: number, body: RisqueRequest) => http.post<Risque>("/api/risques", body, { workspaceId }),
  update: (id: number, body: RisqueRequest) => http.put<Risque>(`/api/risques/${id}`, body),
  remove: (id: number) => http.del(`/api/risques/${id}`),
};

const toEchelle = (n: number): Echelle3 => (n <= 1 ? 1 : n >= 3 ? 3 : 2);

export function toRisqueRequest(r: Risque, patch: Partial<RisqueRequest> = {}): RisqueRequest {
  return {
    cause: r.cause,
    evenement: r.evenement,
    effet: r.effet,
    probabilite: toEchelle(r.probabilite),
    impact: toEchelle(r.impact),
    prevention: r.prevention,
    planSecours: r.planSecours,
    responsableId: r.responsableId ?? undefined,
    statut: r.statut,
    ...patch,
  };
}
