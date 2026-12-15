import type { QueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

/**
 * Après toute mutation touchant durées, prédécesseurs, cartes, risques ou jalons :
 * le planning, la santé et la synthèse enseignant sont recalculés côté serveur.
 */
export function invalidateComputed(qc: QueryClient, wsId: number): Promise<void> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: qk.planning(wsId) }),
    qc.invalidateQueries({ queryKey: qk.sante(wsId) }),
    qc.invalidateQueries({ queryKey: qk.synthese(wsId) }),
    qc.invalidateQueries({ queryKey: qk.simulationRoot(wsId) }),
  ]).then(() => undefined);
}

/** Invalide toutes les cartes de l'espace (toutes colonnes) + les valeurs calculées. */
export function invalidateCards(qc: QueryClient, wsId: number): Promise<void> {
  return Promise.all([qc.invalidateQueries({ queryKey: qk.cardsRoot(wsId) }), invalidateComputed(qc, wsId)]).then(() => undefined);
}

/** Bouton « rafraîchir » discret : resynchronise tout l'espace. */
export function refreshWorkspace(qc: QueryClient, wsId: number): Promise<void> {
  return Promise.all([qc.invalidateQueries({ queryKey: qk.ws(wsId) }), qc.invalidateQueries({ queryKey: qk.synthese(wsId) })]).then(
    () => undefined,
  );
}
