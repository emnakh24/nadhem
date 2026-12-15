import { useMutation, useQuery } from "@tanstack/react-query";
import { copilotApi } from "@/api/copilot";
import type { JuryEvaluationRequest, PreMortemRequest } from "@/api/types";

/** L'IA est-elle configurée sur le serveur ? Sinon l'écran cache les boutons « IA ». */
export function useIaStatut() {
  return useQuery({
    queryKey: ["copilot", "statut"],
    queryFn: ({ signal }) => copilotApi.statut(signal),
    staleTime: 5 * 60 * 1000,
  });
}

/** Évaluation d'une réponse d'entraînement par l'IA (rien n'est enregistré). */
export function useEvaluerReponse(wsId: number) {
  return useMutation({
    mutationFn: (req: JuryEvaluationRequest) => copilotApi.evaluerJury(wsId, req),
    meta: { silent: true },
  });
}

/** Pré-mortem : idées de risques proposées par l'IA (rien n'est enregistré tant qu'on ne les ajoute pas). */
export function useIdeesRisquesIa(wsId: number) {
  return useMutation({
    mutationFn: (req: PreMortemRequest) => copilotApi.ideesRisques(wsId, req),
    meta: { silent: true },
  });
}
