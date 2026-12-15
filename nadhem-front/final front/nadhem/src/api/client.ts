import { API_URL } from "@/lib/env";
import { getToken } from "@/store/auth";
import type { ApiErrorBody } from "./types";

/**
 * Client HTTP unique de l'application.
 * - ajoute `Authorization: Bearer <jeton>` (sauf /api/auth/**)
 * - JSON partout, texte brut pour /api/auth/*
 * - convertit toute erreur en `ApiError` avec le `message` du serveur
 * - sur 401 : déclenche le gestionnaire de fin de session (vidage + redirection /login)
 */

export class ApiError extends Error {
  readonly status: number;
  readonly timestamp: string | null;
  /** Champ concerné quand le message suit la forme « champ: message » des erreurs de validation. */
  readonly field: string | null;

  constructor(status: number, message: string, timestamp: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.timestamp = timestamp;
    const m = /^([a-zA-Z][\w.]*)\s*:\s*(.+)$/.exec(message);
    this.field = status === 400 && m?.[1] ? m[1] : null;
  }

  /** Message sans le préfixe « champ: », pour l'afficher sous le champ. */
  get fieldMessage(): string {
    return this.field ? this.message.slice(this.message.indexOf(":") + 1).trim() : this.message;
  }

  get isNetwork(): boolean {
    return this.status === 0;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Message d'erreur lisible, quelle que soit l'origine de l'erreur. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Une erreur inattendue est survenue.";
}

/* ── Gestion du 401 (branchée par lib/session.ts pour éviter les dépendances circulaires) */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

interface RequestOptions {
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: QueryParams): string {
  const url = new URL(`${API_URL}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

const isAuthPath = (path: string) => path.startsWith("/api/auth/");

function isErrorBody(x: unknown): x is ApiErrorBody {
  return typeof x === "object" && x !== null && "message" in x && typeof (x as { message: unknown }).message === "string";
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: "Requête invalide.",
  401: "Jeton manquant, invalide ou expiré",
  403: "Accès refusé.",
  404: "Ressource introuvable.",
  409: "Conflit : cette ressource existe déjà.",
  500: "Erreur interne du serveur.",
};

async function toApiError(res: Response): Promise<ApiError> {
  const raw = await res.text().catch(() => "");
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isErrorBody(parsed)) {
        return new ApiError(res.status, parsed.message, (parsed as Partial<ApiErrorBody>).timestamp ?? null);
      }
    } catch {
      // Corps non JSON (ex. erreur texte sur /api/auth/*) : on l'affiche tel quel s'il est court
      if (raw.length < 300) return new ApiError(res.status, raw.trim());
    }
  }
  return new ApiError(res.status, FALLBACK_MESSAGES[res.status] ?? `Erreur ${res.status}`);
}

async function send(method: string, path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (!isAuthPath(path)) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "Impossible de joindre le serveur. Vérifie ta connexion ou que le backend est démarré.");
  }

  if (!res.ok) {
    const err = await toApiError(res);
    if (res.status === 401 && !isAuthPath(path)) onUnauthorized?.();
    throw err;
  }
  return res;
}

/** Requête JSON. Renvoie `undefined` pour les réponses vides (204, DELETE…). */
async function json<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await send(method, path, opts);
  const raw = await res.text();
  return (raw ? JSON.parse(raw) : undefined) as T;
}

/** Requête dont la réponse est du texte brut (endpoints /api/auth/*). */
async function text(method: string, path: string, opts: RequestOptions = {}): Promise<string> {
  const res = await send(method, path, opts);
  return (await res.text()).trim();
}

export const http = {
  get: <T>(path: string, query?: QueryParams, signal?: AbortSignal) => json<T>("GET", path, { query, signal }),
  post: <T>(path: string, body?: unknown, query?: QueryParams) => json<T>("POST", path, { body, query }),
  put: <T>(path: string, body?: unknown, query?: QueryParams) => json<T>("PUT", path, { body, query }),
  patch: <T>(path: string, body?: unknown, query?: QueryParams) => json<T>("PATCH", path, { body, query }),
  del: (path: string, query?: QueryParams) => json<void>("DELETE", path, { query }),
  text,
};
