import { http } from "./client";
import type { SyntheseEnseignant, Workspace } from "./types";

export const enseignantApi = {
  espaces: (signal?: AbortSignal) => http.get<Workspace[]>("/api/enseignant/espaces", undefined, signal),
  synthese: (workspaceId: number, signal?: AbortSignal) =>
    http.get<SyntheseEnseignant>(`/api/enseignant/espaces/${workspaceId}/synthese`, undefined, signal),
};
