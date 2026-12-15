import { useMutation, useQuery } from "@tanstack/react-query";
import { authApi } from "@/api/auth";
import { usersApi } from "@/api/users";
import type { LoginRequest, RegisterRequest } from "@/api/types";
import { useAuthStore } from "@/store/auth";
import { endSession } from "@/lib/session";
import { qk } from "./keys";

export function useIsAuthenticated(): boolean {
  return useAuthStore((s) => s.token !== null);
}

/** Utilisateur connecté. */
export function useMe() {
  const authed = useIsAuthenticated();
  return useQuery({
    queryKey: qk.me,
    queryFn: ({ signal }) => usersApi.me(signal),
    enabled: authed,
    staleTime: 5 * 60_000,
  });
}

/** Connexion : le serveur renvoie le JWT en texte brut. Les erreurs sont affichées par le formulaire. */
export function useLogin() {
  const setToken = useAuthStore((s) => s.setToken);
  return useMutation({
    mutationFn: async (body: LoginRequest) => {
      const token = await authApi.login(body);
      if (!token || token.split(".").length !== 3) throw new Error("Réponse de connexion inattendue du serveur.");
      return token;
    },
    onSuccess: (token, vars) => setToken(token, vars.email),
    meta: { silent: true },
  });
}

/** Inscription : renvoie le message texte du serveur. */
export function useRegister() {
  return useMutation({
    mutationFn: (body: RegisterRequest) => authApi.register(body),
    meta: { silent: true },
  });
}

/** Vérification de l'e-mail via le lien reçu (une seule tentative). */
export function useVerifyEmail(token: string | null) {
  return useQuery({
    queryKey: ["auth", "verify", token],
    queryFn: () => authApi.verify(token ?? ""),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    meta: { toastOnBackgroundError: false },
  });
}

export function useLogout(): () => void {
  return () => endSession({ reason: "logout" });
}
