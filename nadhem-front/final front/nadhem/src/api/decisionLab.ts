import { http } from "./client";
import type { AppliquerDecisionRequest, DecisionLabRequest, DecisionLabResultat, DecisionPrise, LeviersResultat } from "./types";

/** Decision Lab : prévision Monte Carlo. L'analyse n'enregistre rien ; `appliquer` modifie la carte. */
export const decisionLabApi = {
  run: (workspaceId: number, body: DecisionLabRequest) =>
    http.post<DecisionLabResultat>(`/api/decision-lab/workspace/${workspaceId}`, body),
  /** Copilot : teste les décisions possibles et les classe (rien n'est enregistré). */
  leviers: (workspaceId: number, body: DecisionLabRequest) =>
    http.post<LeviersResultat>(`/api/decision-lab/workspace/${workspaceId}/leviers`, body),
  /** Applique une décision testée (durée de la carte) et l'ajoute à l'historique. */
  appliquer: (workspaceId: number, body: AppliquerDecisionRequest) =>
    http.post<DecisionPrise>(`/api/decision-lab/workspace/${workspaceId}/appliquer`, body),
  historique: (workspaceId: number, signal?: AbortSignal) =>
    http.get<DecisionPrise[]>(`/api/decision-lab/workspace/${workspaceId}/historique`, undefined, signal),
};
