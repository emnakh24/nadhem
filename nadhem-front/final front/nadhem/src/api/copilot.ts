import { http } from "./client";
import type { IaStatut, JuryEvaluation, JuryEvaluationRequest, PreMortemIa, PreMortemRequest } from "./types";

/** Couche IA facultative du Copilot (la clé reste côté serveur). */
export const copilotApi = {
  statut: (signal?: AbortSignal) => http.get<IaStatut>("/api/copilot/statut", undefined, signal),
  evaluerJury: (workspaceId: number, body: JuryEvaluationRequest) =>
    http.post<JuryEvaluation>(`/api/copilot/workspace/${workspaceId}/jury/evaluer`, body),
  /** Pré-mortem : l'IA propose des causes d'échec propres au projet (rien n'est enregistré). */
  ideesRisques: (workspaceId: number, body: PreMortemRequest) =>
    http.post<PreMortemIa>(`/api/copilot/workspace/${workspaceId}/premortem`, body),
};
