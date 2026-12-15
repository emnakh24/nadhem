import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { risquesApi } from "@/api/risques";
import type { Risque, RisqueRequest } from "@/api/types";
import { invalidateComputed } from "./invalidate";
import { qk } from "./keys";

export function useRisques(wsId: number) {
  return useQuery({
    queryKey: qk.risques(wsId),
    queryFn: ({ signal }) => risquesApi.list(wsId, signal),
    select: (list) => [...list].sort((a, b) => b.score - a.score || a.id - b.id),
  });
}

/** Risques forts encore ouverts (indicateur `fortOuvert` calculé par le serveur). */
export function useRisquesFortsOuverts(wsId: number) {
  const q = useRisques(wsId);
  return { ...q, data: q.data?.filter((r) => r.fortOuvert) };
}

export function useCreateRisque(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RisqueRequest) => risquesApi.create(wsId, body),
    onSuccess: (r) => {
      qc.setQueryData<Risque[]>(qk.risques(wsId), (old) => (old ? [...old, r] : [r]));
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Risque ajouté", silent: true },
  });
}

export function useUpdateRisque(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: RisqueRequest }) => risquesApi.update(id, body),
    onSuccess: (r) => {
      qc.setQueryData<Risque[]>(qk.risques(wsId), (old) => old?.map((x) => (x.id === r.id ? r : x)));
      void invalidateComputed(qc, wsId);
    },
    meta: { silent: true },
  });
}

export function useDeleteRisque(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => risquesApi.remove(id),
    onSuccess: (_d, id) => {
      qc.setQueryData<Risque[]>(qk.risques(wsId), (old) => old?.filter((r) => r.id !== id));
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Risque supprimé" },
  });
}
