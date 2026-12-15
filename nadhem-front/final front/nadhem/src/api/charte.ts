import { http } from "./client";
import type { Charte, CharteRequest, MethodeResultat, ReponsesMethode, SmartResultat } from "./types";

export const charteApi = {
  get: (workspaceId: number, signal?: AbortSignal) => http.get<Charte>(`/api/charte/workspace/${workspaceId}`, undefined, signal),
  /** Enregistrement progressif : tous les champs sont facultatifs. */
  save: (workspaceId: number, body: CharteRequest) => http.put<Charte>(`/api/charte/workspace/${workspaceId}`, body),
  /** Aide non bloquante : calcule le score SMART sans rien enregistrer. */
  verifySmart: (body: CharteRequest) => http.post<SmartResultat>("/api/charte/verification-smart", body),
  recommendMethode: (workspaceId: number, body: ReponsesMethode) =>
    http.put<MethodeResultat>(`/api/charte/workspace/${workspaceId}/methode`, body),
};

/** Extrait le CharteRequest d'une charte (pour un enregistrement complet). */
export function toCharteRequest(c: Charte): CharteRequest {
  return {
    probleme: c.probleme,
    perimetreInclus: c.perimetreInclus,
    perimetreExclus: c.perimetreExclus,
    objectif: c.objectif,
    indicateurs: c.indicateurs,
    ressources: c.ressources,
    contraintes: c.contraintes,
    dateDebut: c.dateDebut ?? undefined,
    echeance: c.echeance ?? undefined,
  };
}
