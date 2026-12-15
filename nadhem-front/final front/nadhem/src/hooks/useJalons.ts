import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { jalonsApi } from "@/api/jalons";
import type { Jalon, JalonRequest } from "@/api/types";
import { invalidateComputed } from "./invalidate";
import { qk } from "./keys";

export function useJalons(wsId: number) {
  return useQuery({
    queryKey: qk.jalons(wsId),
    queryFn: ({ signal }) => jalonsApi.list(wsId, signal),
    select: (list) => [...list].sort((a, b) => a.dateCible.localeCompare(b.dateCible) || a.id - b.id),
  });
}

/** Prochains jalons non atteints (statut calculé par le serveur). */
export function useProchainsJalons(wsId: number, limit = 3) {
  const q = useJalons(wsId);
  return { ...q, data: q.data?.filter((j) => j.statut !== "ATTEINT").slice(0, limit) };
}

export function useCreateJalon(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: JalonRequest) => jalonsApi.create(wsId, body),
    onSuccess: (j) => {
      qc.setQueryData<Jalon[]>(qk.jalons(wsId), (old) => (old ? [...old, j] : [j]));
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Jalon ajouté", silent: true },
  });
}

/** Mise à jour (dont « marquer atteint » via dateAtteinte, ou rouvrir avec null). */
export function useUpdateJalon(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: JalonRequest }) => jalonsApi.update(id, body),
    onSuccess: (j) => {
      // Le statut renvoyé est celui calculé par le serveur
      qc.setQueryData<Jalon[]>(qk.jalons(wsId), (old) => old?.map((x) => (x.id === j.id ? j : x)));
      void invalidateComputed(qc, wsId);
    },
  });
}

export function useDeleteJalon(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => jalonsApi.remove(id),
    onSuccess: (_d, id) => {
      qc.setQueryData<Jalon[]>(qk.jalons(wsId), (old) => old?.filter((j) => j.id !== id));
      void invalidateComputed(qc, wsId);
    },
    meta: { success: "Jalon supprimé" },
  });
}
