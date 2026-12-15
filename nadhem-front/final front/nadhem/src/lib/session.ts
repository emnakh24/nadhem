import { setUnauthorizedHandler } from "@/api/client";
import { useAuthStore } from "@/store/auth";
import { useWorkspaceStore } from "@/store/workspace";
import { useUiStore } from "@/store/ui";
import { queryClient } from "@/hooks/queryClient";

/**
 * Fin de session : vide le jeton, le cache et l'état de l'espace, puis redirige vers /login
 * en conservant la page demandée (?next=) pour y revenir après reconnexion.
 */
export function endSession(options: { redirect?: boolean; reason?: "expired" | "logout" } = {}): void {
  const { redirect = true, reason = "logout" } = options;
  useAuthStore.getState().clear();
  useWorkspaceStore.getState().reset();
  useUiStore.getState().closeCard();
  queryClient.cancelQueries();
  queryClient.clear();

  if (!redirect) return;
  const here = window.location.pathname + window.location.search;
  const params = new URLSearchParams();
  if (reason === "expired") {
    params.set("expired", "1");
    if (here.startsWith("/app") || here.startsWith("/invitation")) params.set("next", here);
  }
  const qs = params.toString();
  const target = qs ? `/login?${qs}` : "/login";
  if (window.location.pathname !== "/login") {
    // Rechargement complet volontaire : remet l'application dans un état propre
    window.location.assign(target);
  }
}

let installed = false;
/** Branche la déconnexion automatique sur toute réponse 401. */
export function installSessionHandlers(): void {
  if (installed) return;
  installed = true;
  setUnauthorizedHandler(() => endSession({ reason: "expired" }));
}
