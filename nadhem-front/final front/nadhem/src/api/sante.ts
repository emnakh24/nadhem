import { http } from "./client";
import type { Sante, SimulationRequest, SimulationResultat } from "./types";

export const santeApi = {
  get: (workspaceId: number, signal?: AbortSignal) => http.get<Sante>(`/api/sante/workspace/${workspaceId}`, undefined, signal),
};

/** Simulation de retard : rien n'est enregistré côté serveur. */
export const simulationApi = {
  run: (workspaceId: number, body: SimulationRequest) =>
    http.post<SimulationResultat>(`/api/simulation/workspace/${workspaceId}`, body),
};
