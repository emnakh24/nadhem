import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { buildPlanningRequest, planningApi } from "@/api/planning";
import { santeApi, simulationApi } from "@/api/sante";
import type { PlanningRequest, PlanningResultat, SimulationRequest } from "@/api/types";
import { invalidateComputed } from "./invalidate";
import { qk } from "./keys";

export function usePlanning(wsId: number) {
  return useQuery({
    queryKey: qk.planning(wsId),
    queryFn: ({ signal }) => planningApi.get(wsId, signal),
  });
}

/**
 * Modifie le planning d'une carte. Le PUT remplaçant TOUT le planning, l'état complet est
 * reconstitué depuis le dernier PlanningResultat puis fusionné avec `patch`.
 * Pour effacer une valeur, passer explicitement la clé à `undefined`.
 */
export function useUpdatePlanning(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ cardId, patch }: { cardId: number; patch: PlanningRequest }) => {
      const planning = qc.getQueryData<PlanningResultat>(qk.planning(wsId)) ?? (await qc.fetchQuery({
        queryKey: qk.planning(wsId),
        queryFn: ({ signal }) => planningApi.get(wsId, signal),
      }));
      return planningApi.replace(cardId, buildPlanningRequest(planning, cardId, patch));
    },
    onSuccess: (card) => {
      qc.setQueryData(qk.card(wsId, card.id), card);
      void qc.invalidateQueries({ queryKey: qk.cards(wsId, card.colonneId) });
    },
    onSettled: () => invalidateComputed(qc, wsId),
    meta: { silent: true },
  });
}

/** Santé du projet (calculée à la demande par le serveur). */
export function useSante(wsId: number) {
  return useQuery({
    queryKey: qk.sante(wsId),
    queryFn: ({ signal }) => santeApi.get(wsId, signal),
  });
}

/**
 * Simulation « et si » : requête en lecture (rien n'est enregistré), relancée quand le curseur
 * se stabilise. Le résultat précédent reste affiché pendant le calcul.
 */
export function useSimulation(wsId: number, req: SimulationRequest | null) {
  return useQuery({
    queryKey: qk.simulation(wsId, req?.cardId ?? null, req?.retardJours ?? null),
    queryFn: () => {
      if (!req) throw new Error("Simulation sans paramètres");
      return simulationApi.run(wsId, req);
    },
    enabled: req !== null && req.retardJours >= 1,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
