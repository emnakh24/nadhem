import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { workspacesApi } from "@/api/workspaces";
import type { Workspace, WorkspaceRequest } from "@/api/types";
import { qk } from "./keys";

export function useWorkspaces() {
  return useQuery({
    queryKey: qk.workspaces,
    queryFn: ({ signal }) => workspacesApi.list(signal),
    select: (list) => [...list].sort((a, b) => b.dateCreation.localeCompare(a.dateCreation) || a.nom.localeCompare(b.nom)),
  });
}

export function useWorkspace(id: number | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: qk.workspace(id ?? -1),
    queryFn: ({ signal }) => workspacesApi.get(id ?? -1, signal),
    enabled: id !== null && Number.isFinite(id),
    // Affiche immédiatement l'espace s'il est déjà dans la liste
    initialData: () => (id === null ? undefined : qc.getQueryData<Workspace[]>(qk.workspaces)?.find((w) => w.id === id)),
    initialDataUpdatedAt: () => qc.getQueryState(qk.workspaces)?.dataUpdatedAt,
  });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: WorkspaceRequest) => workspacesApi.create(body),
    onSuccess: (ws) => {
      qc.setQueryData<Workspace[]>(qk.workspaces, (old) => (old ? [ws, ...old] : [ws]));
      qc.setQueryData(qk.workspace(ws.id), ws);
    },
    meta: { success: "Espace créé" },
  });
}

export function useUpdateWorkspace(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: WorkspaceRequest) => workspacesApi.update(id, body),
    onSuccess: (ws) => {
      qc.setQueryData(qk.workspace(id), ws);
      qc.setQueryData<Workspace[]>(qk.workspaces, (old) => old?.map((w) => (w.id === id ? ws : w)));
      void qc.invalidateQueries({ queryKey: qk.synthese(id) });
    },
    meta: { success: "Espace renommé" },
  });
}

export function useDeleteWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => workspacesApi.remove(id),
    onSuccess: (_d, id) => {
      qc.setQueryData<Workspace[]>(qk.workspaces, (old) => old?.filter((w) => w.id !== id));
      qc.removeQueries({ queryKey: qk.ws(id) });
      void qc.invalidateQueries({ queryKey: qk.enseignantEspaces });
    },
    meta: { success: "Espace supprimé" },
  });
}
