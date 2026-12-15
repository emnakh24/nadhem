import type { Role } from "@/api/types";

/** Écriture (cartes, colonnes, notes, jalons, risques, planning, charte) : RESPONSABLE ou MEMBRE. */
export const canWriteRole = (role: Role | null | undefined): boolean => role === "RESPONSABLE" || role === "MEMBRE";

/** Gestion des membres et invitations : RESPONSABLE uniquement. */
export const canManageRole = (role: Role | null | undefined): boolean => role === "RESPONSABLE";

/** L'enseignant est en lecture seule. */
export const isReadOnlyRole = (role: Role | null | undefined): boolean => role === "ENSEIGNANT";

export const ROLE_LABEL: Record<Role, string> = {
  RESPONSABLE: "Responsable",
  MEMBRE: "Membre",
  ENSEIGNANT: "Enseignant",
};

/** Ne garde que les chemins internes pour les redirections (?next=) : évite les redirections ouvertes. */
export function safeNextPath(next: string | null | undefined, fallback = "/app"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
