import { http } from "./client";
import type { Card, PlanningRequest, PlanningResultat, TachePlanning, CarteSansDuree } from "./types";

export const planningApi = {
  get: (workspaceId: number, signal?: AbortSignal) =>
    http.get<PlanningResultat>(`/api/planning/workspace/${workspaceId}`, undefined, signal),
  /** ATTENTION : remplace ENTIÈREMENT le planning de la carte. Utiliser `buildPlanningRequest`. */
  replace: (cardId: number, body: PlanningRequest) => http.put<Card>(`/api/planning/cards/${cardId}`, body),
};

/**
 * Reconstitue l'état complet du planning d'une carte à partir du dernier PlanningResultat,
 * puis applique la modification. Évite de vider ce qui n'est pas renvoyé au PUT.
 */
export function buildPlanningRequest(
  planning: PlanningResultat | undefined,
  cardId: number,
  patch: PlanningRequest,
): PlanningRequest {
  const tache: TachePlanning | undefined = planning?.taches.find((t) => t.id === cardId);
  const sansDuree: CarteSansDuree | undefined = planning?.cartesSansDuree.find((c) => c.id === cardId);
  const current: PlanningRequest = tache
    ? {
        duree: tache.duree,
        dureeOptimiste: tache.dureeOptimiste ?? undefined,
        dureePessimiste: tache.dureePessimiste ?? undefined,
        predecesseurIds: tache.predecesseurIds,
        dateDebutReelle: tache.dateDebutReelle ?? undefined,
        dateFinReelle: tache.dateFinReelle ?? undefined,
      }
    : { predecesseurIds: sansDuree?.predecesseurIds ?? [] };
  const merged: PlanningRequest = { ...current, ...patch };
  // Les clés explicitement à undefined dans le patch doivent effacer la valeur
  for (const key of Object.keys(patch) as (keyof PlanningRequest)[]) {
    if (patch[key] === undefined) delete merged[key];
  }
  // Decision Lab : si la durée probable change seule, on garde optimiste <= probable <= pessimiste
  // (le serveur refuserait sinon).
  if (merged.duree !== undefined) {
    if (merged.dureeOptimiste !== undefined && merged.dureeOptimiste > merged.duree) merged.dureeOptimiste = merged.duree;
    if (merged.dureePessimiste !== undefined && merged.dureePessimiste < merged.duree) merged.dureePessimiste = merged.duree;
  }
  return merged;
}
