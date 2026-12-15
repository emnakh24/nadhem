import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notesApi } from "@/api/notes";
import type { Note, NoteRequest } from "@/api/types";
import { qk } from "./keys";

export function useNotes(wsId: number) {
  return useQuery({
    queryKey: qk.notes(wsId),
    queryFn: ({ signal }) => notesApi.list(wsId, signal),
    select: (list) => [...list].sort((a, b) => b.dateModif.localeCompare(a.dateModif) || b.id - a.id),
  });
}

export function useCreateNote(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: NoteRequest) => notesApi.create(wsId, body),
    onSuccess: (n) => qc.setQueryData<Note[]>(qk.notes(wsId), (old) => (old ? [n, ...old] : [n])),
    meta: { success: "Note ajoutée" },
  });
}

export function useUpdateNote(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: NoteRequest }) => notesApi.update(id, body),
    onSuccess: (n) => qc.setQueryData<Note[]>(qk.notes(wsId), (old) => old?.map((x) => (x.id === n.id ? n : x))),
  });
}

export function useDeleteNote(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notesApi.remove(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.notes(wsId) });
      const prev = qc.getQueryData<Note[]>(qk.notes(wsId));
      qc.setQueryData<Note[]>(qk.notes(wsId), (old) => old?.filter((n) => n.id !== id));
      return { prev };
    },
    onError: (_e, _id, ctx) => qc.setQueryData(qk.notes(wsId), ctx?.prev),
    meta: { success: "Note supprimée" },
  });
}
