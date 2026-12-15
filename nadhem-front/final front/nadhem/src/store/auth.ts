import { create } from "zustand";

/**
 * Session : seul module autorisé à lire/écrire le jeton JWT.
 * Le jeton est conservé dans localStorage (clé `nadhem-token`) et synchronisé entre onglets.
 */

const TOKEN_KEY = "nadhem-token";

interface JwtPayload {
  sub?: string;
  exp?: number;
}

/** Décode la charge utile d'un JWT sans vérifier la signature (vérification faite par le serveur). */
function decodeJwt(token: string): JwtPayload | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    const parsed: unknown = JSON.parse(json);
    return typeof parsed === "object" && parsed !== null ? (parsed as JwtPayload) : null;
  } catch {
    return null;
  }
}

/** Vrai si le jeton porte une date d'expiration dépassée (marge de 10 s). */
export function isTokenExpired(token: string): boolean {
  const exp = decodeJwt(token)?.exp;
  return typeof exp === "number" && exp * 1000 <= Date.now() + 10_000;
}

function readStoredToken(): string | null {
  try {
    const t = localStorage.getItem(TOKEN_KEY);
    if (!t || isTokenExpired(t)) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return t;
  } catch {
    return null;
  }
}

interface AuthState {
  token: string | null;
  /** E-mail saisi au dernier login : sert à pré-remplir le formulaire. */
  lastEmail: string | null;
  setToken: (token: string, email?: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: readStoredToken(),
  lastEmail: (() => {
    try {
      return localStorage.getItem(`${TOKEN_KEY}-email`);
    } catch {
      return null;
    }
  })(),
  setToken: (token, email) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      if (email) localStorage.setItem(`${TOKEN_KEY}-email`, email);
    } catch {
      /* stockage indisponible : la session vit en mémoire */
    }
    set((s) => ({ token, lastEmail: email ?? s.lastEmail }));
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* rien à nettoyer */
    }
    set({ token: null });
  },
}));

/** Accès hors React (client HTTP). */
export const getToken = (): string | null => useAuthStore.getState().token;
export const isAuthenticated = (): boolean => {
  const t = getToken();
  return t !== null && !isTokenExpired(t);
};

// Déconnexion / connexion dans un autre onglet
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== TOKEN_KEY) return;
    if (e.newValue) useAuthStore.setState({ token: e.newValue });
    else useAuthStore.setState({ token: null });
  });
}
