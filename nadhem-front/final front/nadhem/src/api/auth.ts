import { http } from "./client";
import type { LoginRequest, RegisterRequest } from "./types";

/** Endpoints publics : réponses en TEXTE BRUT. */
export const authApi = {
  /** → « Compte créé. Vérifie ton email pour l'activer. » */
  register: (body: RegisterRequest) => http.text("POST", "/api/auth/register", { body }),
  /** → le JWT en texte brut */
  login: (body: LoginRequest) => http.text("POST", "/api/auth/login", { body }),
  /** → « Email vérifié avec succès ! » */
  verify: (token: string) => http.text("GET", "/api/auth/verify", { query: { token } }),
};
