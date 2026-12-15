import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invitationsApi } from "@/api/invitations";
import { membresApi } from "@/api/membres";
import type { Invitation, InvitationRequest, Membre, Role } from "@/api/types";
import { qk } from "./keys";

const ROLE_ORDER: Record<Role, number> = { RESPONSABLE: 0, MEMBRE: 1, ENSEIGNANT: 2 };

export function useMembres(wsId: number) {
  return useQuery({
    queryKey: qk.membres(wsId),
    queryFn: ({ signal }) => membresApi.list(wsId, signal),
    select: (list) => [...list].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.nom.localeCompare(b.nom, "fr")),
  });
}

/** Membres capables de recevoir une carte ou un risque (pas les enseignants). */
export function useAssignableMembres(wsId: number) {
  const q = useMembres(wsId);
  return { ...q, data: q.data?.filter((m) => m.role !== "ENSEIGNANT") };
}

export function useAddMembre(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: Role }) => membresApi.add(wsId, userId, role),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.membres(wsId) });
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
    meta: { success: "Membre ajouté" },
  });
}

export function useChangeRole(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: Role }) => membresApi.changeRole(wsId, userId, role),
    onSuccess: (m) => qc.setQueryData<Membre[]>(qk.membres(wsId), (old) => old?.map((x) => (x.userId === m.userId ? m : x))),
    meta: { success: "Rôle mis à jour" },
  });
}

export function useRemoveMembre(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => membresApi.remove(wsId, userId),
    onSuccess: (_d, userId) => {
      qc.setQueryData<Membre[]>(qk.membres(wsId), (old) => old?.filter((m) => m.userId !== userId));
      // Les cartes / risques assignés à ce membre peuvent avoir changé
      void qc.invalidateQueries({ queryKey: qk.cardsRoot(wsId) });
      void qc.invalidateQueries({ queryKey: qk.risques(wsId) });
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
    meta: { success: "Membre retiré" },
  });
}

/* ── Invitations (responsable uniquement) */

export function useInvitations(wsId: number, enabled = true) {
  return useQuery({
    queryKey: qk.invitations(wsId),
    queryFn: ({ signal }) => invitationsApi.list(wsId, signal),
    enabled,
    select: (list) => [...list].sort((a, b) => (a.statut === "EN_ATTENTE" ? -1 : 0) - (b.statut === "EN_ATTENTE" ? -1 : 0) || b.id - a.id),
  });
}

export function useCreateInvitation(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: InvitationRequest) => invitationsApi.create(wsId, body),
    onSuccess: (inv) => qc.setQueryData<Invitation[]>(qk.invitations(wsId), (old) => (old ? [inv, ...old] : [inv])),
    meta: { success: "Invitation envoyée", silent: true },
  });
}

export function useCancelInvitation(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => invitationsApi.cancel(id),
    onSuccess: (_d, id) => qc.setQueryData<Invitation[]>(qk.invitations(wsId), (old) => old?.filter((i) => i.id !== id)),
    meta: { success: "Invitation annulée" },
  });
}

/** Acceptation depuis le lien reçu par e-mail. */
export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => invitationsApi.accept(token),
    onSuccess: (m) => {
      void qc.invalidateQueries({ queryKey: qk.workspaces });
      void qc.invalidateQueries({ queryKey: qk.membres(m.workspaceId) });
      void qc.invalidateQueries({ queryKey: qk.enseignantEspaces });
    },
    meta: { silent: true },
  });
}
