import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sousTachesApi } from "@/api/soustaches";
import type { SousTache, SousTacheRequest } from "@/api/types";
import { qk } from "./keys";

export function useSousTaches(wsId: number, cardId: number | null) {
  return useQuery({
    queryKey: qk.sousTaches(wsId, cardId ?? -1),
    queryFn: ({ signal }) => sousTachesApi.listByCard(cardId ?? -1, signal),
    enabled: cardId !== null,
    select: (list) => [...list].sort((a, b) => a.ordre - b.ordre || a.id - b.id),
  });
}

export function useCreateSousTache(wsId: number, cardId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SousTacheRequest) => sousTachesApi.create(cardId, body),
    onSuccess: (st) => qc.setQueryData<SousTache[]>(qk.sousTaches(wsId, cardId), (old) => (old ? [...old, st] : [st])),
  });
}

export function useUpdateSousTache(wsId: number, cardId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: SousTacheRequest }) => sousTachesApi.update(id, body),
    onSuccess: (st) => qc.setQueryData<SousTache[]>(qk.sousTaches(wsId, cardId), (old) => old?.map((x) => (x.id === st.id ? st : x))),
  });
}

/** Case à cocher : bascule optimiste. */
export function useToggleSousTache(wsId: number, cardId: number) {
  const qc = useQueryClient();
  const key = qk.sousTaches(wsId, cardId);
  return useMutation({
    mutationFn: (id: number) => sousTachesApi.toggle(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<SousTache[]>(key);
      qc.setQueryData<SousTache[]>(key, (old) => old?.map((x) => (x.id === id ? { ...x, estFaite: !x.estFaite } : x)));
      return { prev };
    },
    onError: (_e, _id, ctx) => qc.setQueryData(key, ctx?.prev),
    onSuccess: (st) => qc.setQueryData<SousTache[]>(key, (old) => old?.map((x) => (x.id === st.id ? st : x))),
  });
}

export function useDeleteSousTache(wsId: number, cardId: number) {
  const qc = useQueryClient();
  const key = qk.sousTaches(wsId, cardId);
  return useMutation({
    mutationFn: (id: number) => sousTachesApi.remove(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<SousTache[]>(key);
      qc.setQueryData<SousTache[]>(key, (old) => old?.filter((x) => x.id !== id));
      return { prev };
    },
    onError: (_e, _id, ctx) => qc.setQueryData(key, ctx?.prev),
  });
}
