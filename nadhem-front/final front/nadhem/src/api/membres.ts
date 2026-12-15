import { http } from "./client";
import type { Membre, Role } from "./types";

/** Attention : ces endpoints prennent des paramètres de requête, pas de corps. */
export const membresApi = {
  list: (workspaceId: number, signal?: AbortSignal) =>
    http.get<Membre[]>(`/api/workspace-membres/workspace/${workspaceId}`, undefined, signal),
  add: (workspaceId: number, userId: number, role: Role) =>
    http.post<Membre>("/api/workspace-membres", undefined, { workspaceId, userId, role }),
  changeRole: (workspaceId: number, userId: number, nouveauRole: Role) =>
    http.put<Membre>("/api/workspace-membres/role", undefined, { workspaceId, userId, nouveauRole }),
  remove: (workspaceId: number, userId: number) => http.del("/api/workspace-membres", { workspaceId, userId }),
};
