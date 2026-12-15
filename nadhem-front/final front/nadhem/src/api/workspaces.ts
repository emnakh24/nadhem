import { http } from "./client";
import type { Workspace, WorkspaceRequest } from "./types";

export const workspacesApi = {
  list: (signal?: AbortSignal) => http.get<Workspace[]>("/api/workspaces", undefined, signal),
  get: (id: number, signal?: AbortSignal) => http.get<Workspace>(`/api/workspaces/${id}`, undefined, signal),
  create: (body: WorkspaceRequest) => http.post<Workspace>("/api/workspaces", body),
  update: (id: number, body: WorkspaceRequest) => http.put<Workspace>(`/api/workspaces/${id}`, body),
  remove: (id: number) => http.del(`/api/workspaces/${id}`),
};
