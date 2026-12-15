import { http } from "./client";
import type { Invitation, InvitationRequest, Membre } from "./types";

export const invitationsApi = {
  list: (workspaceId: number, signal?: AbortSignal) =>
    http.get<Invitation[]>(`/api/invitations/workspace/${workspaceId}`, undefined, signal),
  create: (workspaceId: number, body: InvitationRequest) => http.post<Invitation>("/api/invitations", body, { workspaceId }),
  accept: (token: string) => http.post<Membre>("/api/invitations/accepter", undefined, { token }),
  cancel: (id: number) => http.del(`/api/invitations/${id}`),
};
