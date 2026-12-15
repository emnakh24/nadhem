import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/api/client";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: Error;
    mutationMeta: {
      /** Ne pas afficher le toast d'erreur global (le formulaire affiche l'erreur lui-même). */
      silent?: boolean;
      /** Message de succès à afficher en toast. */
      success?: string;
    };
    queryMeta: {
      /** Afficher un toast si la requête échoue en arrière-plan (données déjà en cache). */
      toastOnBackgroundError?: boolean;
    };
  }
}

/** Pas de nouvelle tentative sur les erreurs « métier » (4xx) : elles ne changeront pas. */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      // Les erreurs de premier chargement sont affichées dans la page ; ici seulement les rafraîchissements ratés
      if (query.state.data !== undefined && query.meta?.toastOnBackgroundError !== false) {
        if (error instanceof ApiError && error.status === 401) return;
        toast.error("Actualisation impossible", { description: errorMessage(error) });
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (mutation.meta?.silent) return;
      if (error instanceof ApiError && error.status === 401) return; // redirection en cours
      toast.error(errorMessage(error));
    },
    onSuccess: (_data, _vars, _ctx, mutation) => {
      if (mutation.meta?.success) toast.success(mutation.meta.success);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: true, // pas de temps réel : on se resynchronise au retour sur l'onglet
      retry: shouldRetry,
    },
    mutations: { retry: false },
  },
});
