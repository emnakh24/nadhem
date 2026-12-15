import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decisionLabApi } from "@/api/decisionLab";
import type { AppliquerDecisionRequest, DecisionLabRequest } from "@/api/types";
import { invalidateCards } from "./invalidate";

// Commence par ["ws", id] : « rafraîchir l'espace » l'invalide aussi.
const decisionsKey = (wsId: number) => ["ws", wsId, "decisions"] as const;

/**
 * Analyse Decision Lab. C'est une mutation (et pas une requête) car chaque lancement tire de
 * nouveaux nombres aléatoires : on lance le calcul sur demande, on ne le rafraîchit pas tout seul.
 */
export function useDecisionLab(wsId: number) {
  return useMutation({
    mutationFn: (req: DecisionLabRequest) => decisionLabApi.run(wsId, req),
    meta: { silent: true },
  });
}

/** Copilot, mode « Meilleur levier » : mutation pour la même raison (tirages au hasard à chaque lancement). */
export function useLeviers(wsId: number) {
  return useMutation({
    mutationFn: (req: DecisionLabRequest) => decisionLabApi.leviers(wsId, req),
    meta: { silent: true },
  });
}

/** Historique des décisions appliquées (la plus récente en premier). */
export function useHistoriqueDecisions(wsId: number) {
  return useQuery({
    queryKey: decisionsKey(wsId),
    queryFn: ({ signal }) => decisionLabApi.historique(wsId, signal),
  });
}

/** Applique une décision : la durée de la carte change, donc planning, santé… sont recalculés. */
export function useAppliquerDecision(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AppliquerDecisionRequest) => decisionLabApi.appliquer(wsId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: decisionsKey(wsId) });
      void invalidateCards(qc, wsId);
    },
    meta: { success: "Décision appliquée au planning", silent: true },
  });
}
