import { create } from "zustand";
import type { Role, Workspace } from "@/api/types";
import { canManageRole, canWriteRole, isReadOnlyRole } from "@/lib/guards";

/**
 * Espace courant : alimenté par WorkspaceGate à partir de WorkspaceResponseDTO.role.
 * Les composants lisent `canWrite` / `canManage` pour afficher ou masquer les actions.
 */
interface WorkspaceState {
  workspaceId: number | null;
  nom: string | null;
  role: Role | null;
  canWrite: boolean;
  canManage: boolean;
  readOnly: boolean;
  setCurrent: (ws: Workspace) => void;
  reset: () => void;
}

const EMPTY = { workspaceId: null, nom: null, role: null, canWrite: false, canManage: false, readOnly: false } as const;

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  ...EMPTY,
  setCurrent: (ws) =>
    set({
      workspaceId: ws.id,
      nom: ws.nom,
      role: ws.role,
      canWrite: canWriteRole(ws.role),
      canManage: canManageRole(ws.role),
      readOnly: isReadOnlyRole(ws.role),
    }),
  reset: () => set({ ...EMPTY }),
}));

/** Raccourci : droits de l'utilisateur dans l'espace courant. */
export function usePermissions(): { role: Role | null; canWrite: boolean; canManage: boolean; readOnly: boolean } {
  const role = useWorkspaceStore((s) => s.role);
  const canWrite = useWorkspaceStore((s) => s.canWrite);
  const canManage = useWorkspaceStore((s) => s.canManage);
  const readOnly = useWorkspaceStore((s) => s.readOnly);
  return { role, canWrite, canManage, readOnly };
}

/** Id de l'espace courant ; lève une erreur si appelé hors d'un espace (bug de routage). */
export function useCurrentWorkspaceId(): number {
  const id = useWorkspaceStore((s) => s.workspaceId);
  if (id === null) throw new Error("useCurrentWorkspaceId appelé hors d'un espace de travail");
  return id;
}
