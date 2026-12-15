/**
 * Handlers MSW : réimplémentation en mémoire du contrat d'API (mêmes URL, mêmes formats,
 * mêmes codes d'erreur et règles de droits). Actif uniquement si VITE_USE_MOCKS=true.
 */
import { delay, http, HttpResponse, type DefaultBodyType, type PathParams } from "msw";
import type {
  Card,
  CardRequest,
  CharteRequest,
  ColonneRequest,
  Echelle3,
  Invitation,
  InvitationRequest,
  Jalon,
  JalonRequest,
  Membre,
  NoteRequest,
  PlanningRequest,
  ReponsesMethode,
  Risque,
  RisqueRequest,
  Role,
  SimulationRequest,
  SousTacheRequest,
  SyntheseEnseignant,
  Workspace,
  WorkspaceRequest,
} from "../api/types";
import { db, DEMO_PASSWORD, nextId, persist, type DbCard, type DbMembre, type DbUser } from "./db";
import {
  addCalendarDays,
  computeMethode,
  computePlanning,
  computeSante,
  computeSimulation,
  computeSmart,
  niveauRisque,
  statutJalon,
  todayIso,
  type CpmInput,
} from "./compute";

/* ─────────────────────────── Infrastructure */

class MockError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const fail = (status: number, message: string): Response =>
  HttpResponse.json({ timestamp: new Date().toISOString().slice(0, 19), status, message }, { status });
const json = (data: unknown, status = 200): Response => HttpResponse.json(data as Record<string, unknown>, { status });
const text = (body: string): Response => HttpResponse.text(body);
const empty = (): Response => new HttpResponse(null, { status: 200 });

interface Ctx {
  request: Request;
  params: PathParams;
  url: URL;
}
type Handler = (ctx: Ctx) => Response | Promise<Response>;

/** Latence réaliste (60–260 ms) pour voir les états de chargement. */
const latency = () => 60 + Math.round(Math.random() * 200);

function route(method: "get" | "post" | "put" | "delete", path: string, handler: Handler) {
  return http[method](`*${path}`, async ({ request, params }) => {
    await delay(latency());
    try {
      const res = await handler({ request, params, url: new URL(request.url) });
      return res as HttpResponse<DefaultBodyType>;
    } catch (e) {
      if (e instanceof MockError) return fail(e.status, e.message) as HttpResponse<DefaultBodyType>;
      console.error("[mock] erreur inattendue", e);
      return fail(500, "Erreur interne du serveur (mode démo)") as HttpResponse<DefaultBodyType>;
    }
  });
}

async function body<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new MockError(400, "Corps de requête JSON invalide");
  }
}

const num = (v: string | readonly string[] | undefined | null, name: string): number => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  if (!Number.isInteger(n) || n <= 0) throw new MockError(400, `${name}: paramètre invalide`);
  return n;
};
const qnum = (url: URL, name: string) => num(url.searchParams.get(name), name);
const isRole = (r: unknown): r is Role => r === "RESPONSABLE" || r === "MEMBRE" || r === "ENSEIGNANT";

function requireText(value: unknown, field: string, message: string, max?: number): string {
  if (typeof value !== "string" || value.trim() === "") throw new MockError(400, `${field}: ${message}`);
  if (max && value.length > max) throw new MockError(400, `${field}: ${max} caractères maximum`);
  return value.trim();
}
function optionalText(value: unknown, field: string, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new MockError(400, `${field}: valeur invalide`);
  if (value.length > max) throw new MockError(400, `${field}: ${max} caractères maximum`);
  return value;
}
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
function requireDate(value: unknown, field: string, message: string): string {
  if (typeof value !== "string" || !ISO_RE.test(value)) throw new MockError(400, `${field}: ${message}`);
  return value;
}
function optionalDate(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  return requireDate(value, field, "date invalide");
}

/* ─────────────────────────── Auth & droits */

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function makeToken(user: DbUser): string {
  const header = b64url(JSON.stringify({ alg: "none", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ sub: String(user.id), email: user.email, exp: Math.floor(Date.now() / 1000) + 8 * 3600 }));
  return `${header}.${payload}.demo`;
}

function currentUser(request: Request): DbUser {
  const unauthorized = new MockError(401, "Jeton manquant, invalide ou expiré");
  const auth = request.headers.get("Authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const part = token?.split(".")[1];
  if (!part) throw unauthorized;
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(part.replace(/-/g, "+").replace(/_/g, "/"))))) as { sub?: string; exp?: number };
    if (!payload.exp || payload.exp * 1000 < Date.now()) throw unauthorized;
    const user = db.users.find((u) => String(u.id) === payload.sub);
    if (!user) throw unauthorized;
    return user;
  } catch {
    throw unauthorized;
  }
}

function membership(user: DbUser, wsId: number): DbMembre {
  if (!db.workspaces.some((w) => w.id === wsId)) throw new MockError(404, "Espace de travail introuvable");
  const m = db.membres.find((x) => x.workspaceId === wsId && x.userId === user.id);
  if (!m) throw new MockError(403, "Accès refusé : tu n'es pas membre de cet espace");
  return m;
}
function canRead(user: DbUser, wsId: number): DbMembre {
  return membership(user, wsId);
}
function canWrite(user: DbUser, wsId: number): DbMembre {
  const m = membership(user, wsId);
  if (m.role === "ENSEIGNANT") throw new MockError(403, "Accès refusé : l'enseignant est en lecture seule");
  return m;
}
function canManage(user: DbUser, wsId: number): DbMembre {
  const m = membership(user, wsId);
  if (m.role !== "RESPONSABLE") throw new MockError(403, "Action réservée au responsable de l'espace");
  return m;
}

/* ─────────────────────────── Accès aux ressources */

function findOr404<T>(item: T | undefined, message: string): T {
  if (!item) throw new MockError(404, message);
  return item;
}
const colonneById = (id: number) => findOr404(db.colonnes.find((c) => c.id === id), "Colonne introuvable");
const cardById = (id: number) => findOr404(db.cards.find((c) => c.id === id), "Carte introuvable");
const wsOfCard = (card: DbCard) => colonneById(card.colonneId).workspaceId;

/* ─────────────────────────── DTO */

const toWorkspace = (wsId: number, role: Role): Workspace => {
  const w = findOr404(db.workspaces.find((x) => x.id === wsId), "Espace de travail introuvable");
  return { id: w.id, nom: w.nom, dateCreation: w.dateCreation, proprietaireId: w.proprietaireId, role };
};
const toMembre = (m: DbMembre): Membre => {
  const u = findOr404(db.users.find((x) => x.id === m.userId), "Utilisateur introuvable");
  return { id: m.id, userId: u.id, nom: u.nom, email: u.email, role: m.role, dateAjout: m.dateAjout, workspaceId: m.workspaceId };
};
const toInvitation = ({ token: _token, ...inv }: (typeof db.invitations)[number]): Invitation => inv;
const toCard = ({ duree: _d, predecesseurIds: _p, dateDebutReelle: _a, dateFinReelle: _b, ...card }: DbCard): Card => card;
const toJalon = (j: (typeof db.jalons)[number]): Jalon => ({ ...j, statut: statutJalon(j.dateCible, j.dateAtteinte) });
const toRisque = (r: (typeof db.risques)[number]): Risque => {
  const score = r.probabilite * r.impact;
  return {
    ...r,
    score,
    niveau: niveauRisque(score),
    fortOuvert: score >= 6 && r.statut === "OUVERT",
    responsableNom: db.users.find((u) => u.id === r.responsableId)?.nom ?? null,
  };
};

function charteOf(wsId: number) {
  let c = db.chartes.find((x) => x.workspaceId === wsId);
  if (!c) {
    c = {
      id: nextId(),
      workspaceId: wsId,
      probleme: "",
      perimetreInclus: "",
      perimetreExclus: "",
      objectif: "",
      indicateurs: "",
      ressources: "",
      contraintes: "",
      dateDebut: null,
      echeance: null,
      methodeRecommandee: null,
      justificationMethode: null,
      reponses: null,
      dateMaj: todayIso(),
    };
    db.chartes.push(c);
    persist();
  }
  return c;
}
const toCharte = (c: ReturnType<typeof charteOf>) => ({
  ...c,
  verificationSmart: computeSmart({ ...c, dateDebut: c.dateDebut ?? undefined, echeance: c.echeance ?? undefined }),
});

function cardsOfWorkspace(wsId: number): DbCard[] {
  const cols = new Set(db.colonnes.filter((c) => c.workspaceId === wsId).map((c) => c.id));
  return db.cards.filter((c) => cols.has(c.colonneId));
}
function cpmInputs(wsId: number): CpmInput[] {
  return cardsOfWorkspace(wsId).map((c) => ({
    id: c.id,
    titre: c.titre,
    duree: c.duree,
    predecesseurIds: c.predecesseurIds,
    dateDebutReelle: c.dateDebutReelle,
    dateFinReelle: c.dateFinReelle,
  }));
}
function projectStart(wsId: number): string {
  const charte = db.chartes.find((c) => c.workspaceId === wsId);
  if (charte?.dateDebut) return charte.dateDebut;
  const created = cardsOfWorkspace(wsId).map((c) => c.createdAt).sort()[0];
  return created ?? todayIso();
}
const planningOf = (wsId: number) => computePlanning(cpmInputs(wsId), projectStart(wsId));
const risquesFortsOuverts = (wsId: number) => db.risques.filter((r) => r.workspaceId === wsId).map(toRisque).filter((r) => r.fortOuvert).length;

function nextOrdre(colonneId: number): number {
  const list = db.cards.filter((c) => c.colonneId === colonneId);
  return list.length ? Math.max(...list.map((c) => c.ordre)) + 1 : 0;
}

/* ─────────────────────────── Handlers */

export const handlers = [
  /* ── Auth (texte brut) */
  route("post", "/api/auth/register", async ({ request }) => {
    const b = await body<{ nom?: string; email?: string; password?: string }>(request);
    const nom = requireText(b.nom, "nom", "Le nom est obligatoire");
    const email = requireText(b.email, "email", "L'email est obligatoire").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new MockError(400, "email: Adresse e-mail invalide");
    const password = requireText(b.password, "password", "Le mot de passe est obligatoire");
    if (db.users.some((u) => u.email === email)) throw new MockError(409, "Cet e-mail est déjà utilisé");
    const user: DbUser = { id: nextId(), nom, email, password, verified: false, dateCreation: todayIso() };
    db.users.push(user);
    persist();
    console.info(`%c[démo] Lien de vérification : ${window.location.origin}/verify?token=verify-${user.id}`, "color:#0F766E");
    return text("Compte créé. Vérifie ton email pour l'activer.");
  }),

  route("post", "/api/auth/login", async ({ request }) => {
    const b = await body<{ email?: string; password?: string }>(request);
    const user = db.users.find((u) => u.email === (b.email ?? "").toLowerCase());
    if (!user || user.password !== b.password) throw new MockError(400, "Email ou mot de passe incorrect");
    if (!user.verified) throw new MockError(400, "Compte non vérifié : clique sur le lien reçu par e-mail");
    return text(makeToken(user));
  }),

  route("get", "/api/auth/verify", ({ url }) => {
    const token = url.searchParams.get("token") ?? "";
    const user = db.users.find((u) => `verify-${u.id}` === token);
    if (!user) throw new MockError(400, "Jeton de vérification invalide ou expiré");
    user.verified = true;
    persist();
    return text("Email vérifié avec succès !");
  }),

  /* ── Utilisateur */
  route("get", "/api/users/me", ({ request }) => {
    const u = currentUser(request);
    return json({ id: u.id, nom: u.nom, email: u.email, dateCreation: u.dateCreation });
  }),

  /* ── Espaces */
  route("get", "/api/workspaces", ({ request }) => {
    const u = currentUser(request);
    return json(db.membres.filter((m) => m.userId === u.id).map((m) => toWorkspace(m.workspaceId, m.role)));
  }),
  route("get", "/api/workspaces/:id", ({ request, params }) => {
    const u = currentUser(request);
    const id = num(params.id, "id");
    return json(toWorkspace(id, canRead(u, id).role));
  }),
  route("post", "/api/workspaces", async ({ request }) => {
    const u = currentUser(request);
    const b = await body<WorkspaceRequest>(request);
    const nom = requireText(b.nom, "nom", "Le nom de l'espace est obligatoire", 100);
    const ws = { id: nextId(), nom, dateCreation: todayIso(), proprietaireId: u.id };
    db.workspaces.push(ws);
    db.membres.push({ id: nextId(), userId: u.id, workspaceId: ws.id, role: "RESPONSABLE", dateAjout: todayIso() });
    persist();
    return json(toWorkspace(ws.id, "RESPONSABLE"));
  }),
  route("put", "/api/workspaces/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const id = num(params.id, "id");
    const m = canManage(u, id);
    const b = await body<WorkspaceRequest>(request);
    const ws = findOr404(db.workspaces.find((w) => w.id === id), "Espace de travail introuvable");
    ws.nom = requireText(b.nom, "nom", "Le nom de l'espace est obligatoire", 100);
    persist();
    return json(toWorkspace(id, m.role));
  }),
  route("delete", "/api/workspaces/:id", ({ request, params }) => {
    const u = currentUser(request);
    const id = num(params.id, "id");
    canManage(u, id);
    const cols = new Set(db.colonnes.filter((c) => c.workspaceId === id).map((c) => c.id));
    const cards = new Set(db.cards.filter((c) => cols.has(c.colonneId)).map((c) => c.id));
    db.soustaches = db.soustaches.filter((s) => !cards.has(s.cardId));
    db.cards = db.cards.filter((c) => !cards.has(c.id));
    db.colonnes = db.colonnes.filter((c) => c.workspaceId !== id);
    db.membres = db.membres.filter((m) => m.workspaceId !== id);
    db.invitations = db.invitations.filter((i) => i.workspaceId !== id);
    db.notes = db.notes.filter((n) => n.workspaceId !== id);
    db.chartes = db.chartes.filter((c) => c.workspaceId !== id);
    db.jalons = db.jalons.filter((j) => j.workspaceId !== id);
    db.risques = db.risques.filter((r) => r.workspaceId !== id);
    db.workspaces = db.workspaces.filter((w) => w.id !== id);
    persist();
    return empty();
  }),

  /* ── Membres (paramètres de requête) */
  route("get", "/api/workspace-membres/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(db.membres.filter((m) => m.workspaceId === wsId).map(toMembre));
  }),
  route("post", "/api/workspace-membres", ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    const userId = qnum(url, "userId");
    const role = url.searchParams.get("role");
    canManage(u, wsId);
    if (!isRole(role)) throw new MockError(400, "role: rôle invalide");
    findOr404(db.users.find((x) => x.id === userId), "Utilisateur introuvable");
    if (db.membres.some((m) => m.workspaceId === wsId && m.userId === userId)) throw new MockError(409, "Cet utilisateur est déjà membre de l'espace");
    const m: DbMembre = { id: nextId(), userId, workspaceId: wsId, role, dateAjout: todayIso() };
    db.membres.push(m);
    persist();
    return json(toMembre(m));
  }),
  route("put", "/api/workspace-membres/role", ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    const userId = qnum(url, "userId");
    const role = url.searchParams.get("nouveauRole");
    canManage(u, wsId);
    if (!isRole(role)) throw new MockError(400, "nouveauRole: rôle invalide");
    const m = findOr404(db.membres.find((x) => x.workspaceId === wsId && x.userId === userId), "Membre introuvable");
    if (m.role === "RESPONSABLE" && role !== "RESPONSABLE" && db.membres.filter((x) => x.workspaceId === wsId && x.role === "RESPONSABLE").length === 1) {
      throw new MockError(400, "L'espace doit garder au moins un responsable");
    }
    m.role = role;
    persist();
    return json(toMembre(m));
  }),
  route("delete", "/api/workspace-membres", ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    const userId = qnum(url, "userId");
    canManage(u, wsId);
    const m = findOr404(db.membres.find((x) => x.workspaceId === wsId && x.userId === userId), "Membre introuvable");
    if (m.role === "RESPONSABLE" && db.membres.filter((x) => x.workspaceId === wsId && x.role === "RESPONSABLE").length === 1) {
      throw new MockError(400, "Impossible de retirer le dernier responsable");
    }
    db.membres = db.membres.filter((x) => x.id !== m.id);
    for (const c of cardsOfWorkspace(wsId)) if (c.assigneAId === userId) c.assigneAId = null;
    for (const r of db.risques) if (r.workspaceId === wsId && r.responsableId === userId) r.responsableId = null;
    persist();
    return empty();
  }),

  /* ── Invitations */
  route("get", "/api/invitations/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canManage(u, wsId);
    return json(db.invitations.filter((i) => i.workspaceId === wsId).map(toInvitation));
  }),
  route("post", "/api/invitations", async ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    canManage(u, wsId);
    const b = await body<InvitationRequest>(request);
    const email = requireText(b.email, "email", "L'email est obligatoire").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new MockError(400, "email: Adresse e-mail invalide");
    const role = b.role ?? "MEMBRE";
    if (role === "RESPONSABLE") throw new MockError(400, "role: on ne peut pas inviter un responsable");
    const existing = db.users.find((x) => x.email === email);
    if (existing && db.membres.some((m) => m.workspaceId === wsId && m.userId === existing.id)) {
      throw new MockError(409, "Cette personne est déjà membre de l'espace");
    }
    const inv = { id: nextId(), email, role, statut: "EN_ATTENTE" as const, dateExpiration: addCalendarDays(todayIso(), 7), workspaceId: wsId, invitePar: u.id, token: "" };
    inv.token = `inv-${inv.id}`;
    db.invitations.push(inv);
    persist();
    console.info(`%c[démo] Lien d'invitation : ${window.location.origin}/invitation?token=${inv.token}`, "color:#0F766E");
    return json(toInvitation(inv));
  }),
  route("post", "/api/invitations/accepter", ({ request, url }) => {
    const u = currentUser(request);
    const token = url.searchParams.get("token") ?? "";
    const inv = findOr404(db.invitations.find((i) => i.token === token), "Invitation introuvable");
    if (inv.statut !== "EN_ATTENTE") throw new MockError(400, "Cette invitation n'est plus valide");
    if (inv.dateExpiration < todayIso()) {
      inv.statut = "EXPIREE";
      persist();
      throw new MockError(400, "Cette invitation a expiré");
    }
    if (inv.email !== u.email) throw new MockError(403, "Cette invitation est destinée à une autre adresse e-mail");
    let m = db.membres.find((x) => x.workspaceId === inv.workspaceId && x.userId === u.id);
    if (!m) {
      m = { id: nextId(), userId: u.id, workspaceId: inv.workspaceId, role: inv.role, dateAjout: todayIso() };
      db.membres.push(m);
    }
    inv.statut = "ACCEPTEE";
    persist();
    return json(toMembre(m));
  }),
  route("delete", "/api/invitations/:id", ({ request, params }) => {
    const u = currentUser(request);
    const inv = findOr404(db.invitations.find((i) => i.id === num(params.id, "id")), "Invitation introuvable");
    canManage(u, inv.workspaceId);
    db.invitations = db.invitations.filter((i) => i.id !== inv.id);
    persist();
    return empty();
  }),

  /* ── Colonnes */
  route("get", "/api/colonnes/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(db.colonnes.filter((c) => c.workspaceId === wsId));
  }),
  route("get", "/api/colonnes/:id", ({ request, params }) => {
    const u = currentUser(request);
    const col = colonneById(num(params.id, "id"));
    canRead(u, col.workspaceId);
    return json(col);
  }),
  route("post", "/api/colonnes", async ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    canWrite(u, wsId);
    const b = await body<ColonneRequest>(request);
    const col = {
      id: nextId(),
      titre: requireText(b.titre, "titre", "Le titre de la colonne est obligatoire", 100),
      ordre: Number.isInteger(b.ordre) ? b.ordre : db.colonnes.filter((c) => c.workspaceId === wsId).length,
      workspaceId: wsId,
      finale: Boolean(b.finale),
    };
    db.colonnes.push(col);
    persist();
    return json(col);
  }),
  route("put", "/api/colonnes/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const col = colonneById(num(params.id, "id"));
    canWrite(u, col.workspaceId);
    const b = await body<ColonneRequest>(request);
    col.titre = requireText(b.titre, "titre", "Le titre de la colonne est obligatoire", 100);
    if (Number.isInteger(b.ordre)) col.ordre = b.ordre;
    col.finale = Boolean(b.finale);
    persist();
    return json(col);
  }),
  route("delete", "/api/colonnes/:id", ({ request, params }) => {
    const u = currentUser(request);
    const col = colonneById(num(params.id, "id"));
    canWrite(u, col.workspaceId);
    const removed = new Set(db.cards.filter((c) => c.colonneId === col.id).map((c) => c.id));
    db.cards = db.cards.filter((c) => !removed.has(c.id));
    for (const c of db.cards) c.predecesseurIds = c.predecesseurIds.filter((p) => !removed.has(p));
    db.soustaches = db.soustaches.filter((s) => !removed.has(s.cardId));
    db.colonnes = db.colonnes.filter((c) => c.id !== col.id);
    persist();
    return empty();
  }),

  /* ── Cartes */
  route("get", "/api/cards/colonne/:colonneId", ({ request, params }) => {
    const u = currentUser(request);
    const col = colonneById(num(params.colonneId, "colonneId"));
    canRead(u, col.workspaceId);
    return json(db.cards.filter((c) => c.colonneId === col.id).map(toCard));
  }),
  route("get", "/api/cards/:id", ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    canRead(u, wsOfCard(card));
    return json(toCard(card));
  }),
  route("post", "/api/cards", async ({ request, url }) => {
    const u = currentUser(request);
    const col = colonneById(qnum(url, "colonneId"));
    canWrite(u, col.workspaceId);
    const b = await body<CardRequest>(request);
    const card: DbCard = {
      id: nextId(),
      titre: requireText(b.titre, "titre", "Le titre de la carte est obligatoire", 200),
      description: requireText(b.description, "description", "La description est obligatoire", 2000),
      dateEcheance: requireDate(b.dateEcheance, "dateEcheance", "La date d'échéance est obligatoire"),
      priorite: b.priorite ?? "MOYENNE",
      ordre: Number.isInteger(b.ordre) ? b.ordre : nextOrdre(col.id),
      createdAt: todayIso(),
      colonneId: col.id,
      assigneAId: null,
      creerParId: u.id,
      duree: null,
      predecesseurIds: [],
      dateDebutReelle: null,
      dateFinReelle: null,
    };
    db.cards.push(card);
    persist();
    return json(toCard(card));
  }),
  route("put", "/api/cards/:id/move", ({ request, params, url }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    const wsId = wsOfCard(card);
    canWrite(u, wsId);
    const target = colonneById(qnum(url, "nouvelleColonneId"));
    if (target.workspaceId !== wsId) throw new MockError(400, "La colonne cible appartient à un autre espace");
    if (target.id !== card.colonneId) {
      card.colonneId = target.id;
      card.ordre = nextOrdre(target.id);
    }
    persist();
    return json(toCard(card));
  }),
  route("put", "/api/cards/:id/assign", ({ request, params, url }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    const wsId = wsOfCard(card);
    canWrite(u, wsId);
    const userId = qnum(url, "userId");
    if (!db.membres.some((m) => m.workspaceId === wsId && m.userId === userId)) throw new MockError(400, "userId: la personne assignée doit être membre de l'espace");
    card.assigneAId = userId;
    persist();
    return json(toCard(card));
  }),
  route("put", "/api/cards/:id/unassign", ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    canWrite(u, wsOfCard(card));
    card.assigneAId = null;
    persist();
    return json(toCard(card));
  }),
  route("put", "/api/cards/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    canWrite(u, wsOfCard(card));
    const b = await body<CardRequest>(request);
    card.titre = requireText(b.titre, "titre", "Le titre de la carte est obligatoire", 200);
    card.description = requireText(b.description, "description", "La description est obligatoire", 2000);
    card.dateEcheance = requireDate(b.dateEcheance, "dateEcheance", "La date d'échéance est obligatoire");
    if (b.priorite) card.priorite = b.priorite;
    if (Number.isInteger(b.ordre)) card.ordre = b.ordre;
    persist();
    return json(toCard(card));
  }),
  route("delete", "/api/cards/:id", ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.id, "id"));
    canWrite(u, wsOfCard(card));
    db.cards = db.cards.filter((c) => c.id !== card.id);
    for (const c of db.cards) c.predecesseurIds = c.predecesseurIds.filter((p) => p !== card.id);
    db.soustaches = db.soustaches.filter((s) => s.cardId !== card.id);
    persist();
    return empty();
  }),

  /* ── Sous-tâches */
  route("get", "/api/soustaches/card/:cardId", ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.cardId, "cardId"));
    canRead(u, wsOfCard(card));
    return json(db.soustaches.filter((s) => s.cardId === card.id));
  }),
  route("get", "/api/soustaches/:id", ({ request, params }) => {
    const u = currentUser(request);
    const st = findOr404(db.soustaches.find((s) => s.id === num(params.id, "id")), "Sous-tâche introuvable");
    canRead(u, wsOfCard(cardById(st.cardId)));
    return json(st);
  }),
  route("post", "/api/soustaches", async ({ request, url }) => {
    const u = currentUser(request);
    const card = cardById(qnum(url, "cardId"));
    canWrite(u, wsOfCard(card));
    const b = await body<SousTacheRequest>(request);
    const st = {
      id: nextId(),
      contenu: requireText(b.contenu, "contenu", "Le contenu de la sous-tâche est obligatoire", 500),
      estFaite: false,
      ordre: Number.isInteger(b.ordre) ? b.ordre : db.soustaches.filter((s) => s.cardId === card.id).length,
      cardId: card.id,
    };
    db.soustaches.push(st);
    persist();
    return json(st);
  }),
  route("put", "/api/soustaches/:id/toggle", ({ request, params }) => {
    const u = currentUser(request);
    const st = findOr404(db.soustaches.find((s) => s.id === num(params.id, "id")), "Sous-tâche introuvable");
    canWrite(u, wsOfCard(cardById(st.cardId)));
    st.estFaite = !st.estFaite;
    persist();
    return json(st);
  }),
  route("put", "/api/soustaches/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const st = findOr404(db.soustaches.find((s) => s.id === num(params.id, "id")), "Sous-tâche introuvable");
    canWrite(u, wsOfCard(cardById(st.cardId)));
    const b = await body<SousTacheRequest>(request);
    st.contenu = requireText(b.contenu, "contenu", "Le contenu de la sous-tâche est obligatoire", 500);
    if (Number.isInteger(b.ordre)) st.ordre = b.ordre;
    persist();
    return json(st);
  }),
  route("delete", "/api/soustaches/:id", ({ request, params }) => {
    const u = currentUser(request);
    const st = findOr404(db.soustaches.find((s) => s.id === num(params.id, "id")), "Sous-tâche introuvable");
    canWrite(u, wsOfCard(cardById(st.cardId)));
    db.soustaches = db.soustaches.filter((s) => s.id !== st.id);
    persist();
    return empty();
  }),

  /* ── Notes */
  route("get", "/api/notes/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(db.notes.filter((n) => n.workspaceId === wsId));
  }),
  route("get", "/api/notes/:id", ({ request, params }) => {
    const u = currentUser(request);
    const note = findOr404(db.notes.find((n) => n.id === num(params.id, "id")), "Note introuvable");
    canRead(u, note.workspaceId);
    return json(note);
  }),
  route("post", "/api/notes", async ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    canWrite(u, wsId);
    const b = await body<NoteRequest>(request);
    const note = { id: nextId(), contenu: requireText(b.contenu, "contenu", "Le contenu de la note est obligatoire", 5000), dateModif: todayIso(), auteurId: u.id, auteurNom: u.nom, workspaceId: wsId };
    db.notes.push(note);
    persist();
    return json(note);
  }),
  route("put", "/api/notes/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const note = findOr404(db.notes.find((n) => n.id === num(params.id, "id")), "Note introuvable");
    canWrite(u, note.workspaceId);
    const b = await body<NoteRequest>(request);
    note.contenu = requireText(b.contenu, "contenu", "Le contenu de la note est obligatoire", 5000);
    note.dateModif = todayIso();
    persist();
    return json(note);
  }),
  route("delete", "/api/notes/:id", ({ request, params }) => {
    const u = currentUser(request);
    const note = findOr404(db.notes.find((n) => n.id === num(params.id, "id")), "Note introuvable");
    canWrite(u, note.workspaceId);
    db.notes = db.notes.filter((n) => n.id !== note.id);
    persist();
    return empty();
  }),

  /* ── Charte */
  route("post", "/api/charte/verification-smart", async ({ request }) => {
    currentUser(request);
    return json(computeSmart(await body<CharteRequest>(request)));
  }),
  route("get", "/api/charte/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(toCharte(charteOf(wsId)));
  }),
  route("put", "/api/charte/workspace/:workspaceId/methode", async ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canWrite(u, wsId);
    const b = await body<Partial<ReponsesMethode>>(request);
    for (const k of ["besoins", "risque", "integrations", "disponibilite", "perimetre"] as const) {
      if (!b[k]) throw new MockError(400, `${k}: Réponse obligatoire`);
    }
    const reponses = b as ReponsesMethode;
    const res = computeMethode(reponses);
    const c = charteOf(wsId);
    Object.assign(c, { methodeRecommandee: res.methode, justificationMethode: res.justification, reponses, dateMaj: todayIso() });
    persist();
    return json(res);
  }),
  route("put", "/api/charte/workspace/:workspaceId", async ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canWrite(u, wsId);
    const b = await body<CharteRequest>(request);
    const c = charteOf(wsId);
    const fields = ["probleme", "perimetreInclus", "perimetreExclus", "objectif", "indicateurs", "ressources", "contraintes"] as const;
    for (const f of fields) if (b[f] !== undefined) c[f] = optionalText(b[f], f, 1000);
    if (b.dateDebut !== undefined) c.dateDebut = optionalDate(b.dateDebut, "dateDebut");
    if (b.echeance !== undefined) c.echeance = optionalDate(b.echeance, "echeance");
    if (c.dateDebut && c.echeance && c.echeance < c.dateDebut) throw new MockError(400, "echeance: L'échéance doit suivre la date de début");
    c.dateMaj = todayIso();
    persist();
    return json(toCharte(c));
  }),

  /* ── Jalons */
  route("get", "/api/jalons/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(db.jalons.filter((j) => j.workspaceId === wsId).map(toJalon));
  }),
  route("post", "/api/jalons", async ({ request, url }) => {
    const u = currentUser(request);
    const wsId = qnum(url, "workspaceId");
    canWrite(u, wsId);
    const b = await body<JalonRequest>(request);
    const j = {
      id: nextId(),
      workspaceId: wsId,
      nom: requireText(b.nom, "nom", "Le nom du jalon est obligatoire", 200),
      dateCible: requireDate(b.dateCible, "dateCible", "La date cible est obligatoire"),
      conditionPassage: optionalText(b.conditionPassage, "conditionPassage", 1000),
      livrablesLies: optionalText(b.livrablesLies, "livrablesLies", 1000),
      dateAtteinte: optionalDate(b.dateAtteinte, "dateAtteinte"),
    };
    db.jalons.push(j);
    persist();
    return json(toJalon(j));
  }),
  route("put", "/api/jalons/:id", async ({ request, params }) => {
    const u = currentUser(request);
    const j = findOr404(db.jalons.find((x) => x.id === num(params.id, "id")), "Jalon introuvable");
    canWrite(u, j.workspaceId);
    const b = await body<JalonRequest>(request);
    j.nom = requireText(b.nom, "nom", "Le nom du jalon est obligatoire", 200);
    j.dateCible = requireDate(b.dateCible, "dateCible", "La date cible est obligatoire");
    j.conditionPassage = optionalText(b.conditionPassage, "conditionPassage", 1000);
    j.livrablesLies = optionalText(b.livrablesLies, "livrablesLies", 1000);
    j.dateAtteinte = optionalDate(b.dateAtteinte, "dateAtteinte");
    persist();
    return json(toJalon(j));
  }),
  route("delete", "/api/jalons/:id", ({ request, params }) => {
    const u = currentUser(request);
    const j = findOr404(db.jalons.find((x) => x.id === num(params.id, "id")), "Jalon introuvable");
    canWrite(u, j.workspaceId);
    db.jalons = db.jalons.filter((x) => x.id !== j.id);
    persist();
    return empty();
  }),

  /* ── Risques */
  route("get", "/api/risques/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(db.risques.filter((r) => r.workspaceId === wsId).map(toRisque));
  }),
  ...(["post", "put"] as const).map((method) =>
    route(method, method === "post" ? "/api/risques" : "/api/risques/:id", async ({ request, params, url }) => {
      const u = currentUser(request);
      const existing = method === "put" ? findOr404(db.risques.find((r) => r.id === num(params.id, "id")), "Risque introuvable") : null;
      const wsId = existing?.workspaceId ?? qnum(url, "workspaceId");
      canWrite(u, wsId);
      const b = await body<RisqueRequest>(request);
      const echelle = (v: unknown, f: string): Echelle3 => {
        if (v !== 1 && v !== 2 && v !== 3) throw new MockError(400, `${f}: valeur attendue entre 1 et 3`);
        return v;
      };
      if (b.responsableId !== undefined && b.responsableId !== null && !db.membres.some((m) => m.workspaceId === wsId && m.userId === b.responsableId)) {
        throw new MockError(400, "responsableId: le responsable doit être membre de l'espace");
      }
      const data = {
        cause: optionalText(b.cause, "cause", 500),
        evenement: requireText(b.evenement, "evenement", "L'événement redouté est obligatoire", 500),
        effet: optionalText(b.effet, "effet", 500),
        probabilite: echelle(b.probabilite, "probabilite"),
        impact: echelle(b.impact, "impact"),
        prevention: optionalText(b.prevention, "prevention", 1000),
        planSecours: optionalText(b.planSecours, "planSecours", 1000),
        responsableId: b.responsableId ?? null,
        statut: b.statut ?? existing?.statut ?? "OUVERT",
      };
      let r = existing;
      if (r) Object.assign(r, data);
      else {
        r = { id: nextId(), workspaceId: wsId, dateCreation: todayIso(), ...data };
        db.risques.push(r);
      }
      persist();
      return json(toRisque(r));
    }),
  ),
  route("delete", "/api/risques/:id", ({ request, params }) => {
    const u = currentUser(request);
    const r = findOr404(db.risques.find((x) => x.id === num(params.id, "id")), "Risque introuvable");
    canWrite(u, r.workspaceId);
    db.risques = db.risques.filter((x) => x.id !== r.id);
    persist();
    return empty();
  }),

  /* ── Planning, santé, simulation */
  route("get", "/api/planning/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(planningOf(wsId));
  }),
  route("put", "/api/planning/cards/:cardId", async ({ request, params }) => {
    const u = currentUser(request);
    const card = cardById(num(params.cardId, "cardId"));
    const wsId = wsOfCard(card);
    canWrite(u, wsId);
    const b = await body<PlanningRequest>(request);
    if (b.duree !== undefined && b.duree !== null && (!Number.isInteger(b.duree) || b.duree < 1 || b.duree > 365)) {
      throw new MockError(400, "duree: La durée doit être comprise entre 1 et 365 jours ouvrés");
    }
    const preds = b.predecesseurIds ?? [];
    const wsCards = new Set(cardsOfWorkspace(wsId).map((c) => c.id));
    if (preds.some((p) => p === card.id)) throw new MockError(400, "predecesseurIds: une carte ne peut pas se précéder elle-même");
    if (preds.some((p) => !wsCards.has(p))) throw new MockError(400, "predecesseurIds: prédécesseur introuvable dans cet espace");
    // Détection de cycle : un prédécesseur ne doit pas dépendre (transitivement) de cette carte
    const dependsOn = (from: number, target: number, seen = new Set<number>()): boolean => {
      if (from === target) return true;
      if (seen.has(from)) return false;
      seen.add(from);
      const c = db.cards.find((x) => x.id === from);
      return (c?.predecesseurIds ?? []).some((p) => dependsOn(p, target, seen));
    };
    if (preds.some((p) => dependsOn(p, card.id))) throw new MockError(400, "predecesseurIds: cette dépendance créerait un cycle");
    const debut = optionalDate(b.dateDebutReelle, "dateDebutReelle");
    const fin = optionalDate(b.dateFinReelle, "dateFinReelle");
    if (debut && fin && fin < debut) throw new MockError(400, "dateFinReelle: La fin réelle doit suivre le début réel");
    // PUT = remplacement complet
    card.duree = b.duree ?? null;
    card.predecesseurIds = [...new Set(preds)];
    card.dateDebutReelle = debut;
    card.dateFinReelle = fin;
    persist();
    return json(toCard(card));
  }),
  route("get", "/api/sante/workspace/:workspaceId", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    return json(computeSante(planningOf(wsId), risquesFortsOuverts(wsId)));
  }),
  route("post", "/api/simulation/workspace/:workspaceId", async ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    canRead(u, wsId);
    const b = await body<SimulationRequest>(request);
    if (!Number.isInteger(b.retardJours) || b.retardJours < 1 || b.retardJours > 365) throw new MockError(400, "retardJours: valeur attendue entre 1 et 365");
    const card = cardById(b.cardId);
    if (wsOfCard(card) !== wsId) throw new MockError(404, "Carte introuvable dans cet espace");
    const res = computeSimulation(cpmInputs(wsId), projectStart(wsId), card.id, b.retardJours, charteOf(wsId).echeance);
    if ("error" in res) throw new MockError(400, res.error);
    return json(res);
  }),

  /* ── Enseignant */
  route("get", "/api/enseignant/espaces", ({ request }) => {
    const u = currentUser(request);
    return json(db.membres.filter((m) => m.userId === u.id && m.role === "ENSEIGNANT").map((m) => toWorkspace(m.workspaceId, m.role)));
  }),
  route("get", "/api/enseignant/espaces/:workspaceId/synthese", ({ request, params }) => {
    const u = currentUser(request);
    const wsId = num(params.workspaceId, "workspaceId");
    const m = canRead(u, wsId);
    if (m.role !== "ENSEIGNANT") throw new MockError(403, "Synthèse réservée à l'enseignant de l'espace");
    const ws = toWorkspace(wsId, m.role);
    const charte = db.chartes.find((c) => c.workspaceId === wsId);
    const jalons = db.jalons.filter((j) => j.workspaceId === wsId).map(toJalon).sort((a, b) => a.dateCible.localeCompare(b.dateCible));
    const prochain = jalons.find((j) => j.statut !== "ATTEINT") ?? null;
    const risques = db.risques.filter((r) => r.workspaceId === wsId).map(toRisque);
    const synthese: SyntheseEnseignant = {
      workspaceId: wsId,
      nom: ws.nom,
      nombreMembres: db.membres.filter((x) => x.workspaceId === wsId).length,
      charte: charte
        ? (() => {
            const smart = toCharte(charte).verificationSmart;
            return { objectif: charte.objectif, echeance: charte.echeance, methodeRecommandee: charte.methodeRecommandee, scoreSmart: smart.score, smartConforme: smart.conforme };
          })()
        : null,
      jalons: {
        total: jalons.length,
        atteints: jalons.filter((j) => j.statut === "ATTEINT").length,
        enRetard: jalons.filter((j) => j.statut === "EN_RETARD").length,
        aVenir: jalons.filter((j) => j.statut === "A_VENIR").length,
        prochainJalon: prochain?.nom ?? null,
        prochaineDateCible: prochain?.dateCible ?? null,
      },
      risques: { total: risques.length, ouverts: risques.filter((r) => r.statut === "OUVERT").length, fortsOuverts: risques.filter((r) => r.fortOuvert).length },
      colonnes: db.colonnes
        .filter((c) => c.workspaceId === wsId)
        .sort((a, b) => a.ordre - b.ordre)
        .map((c) => ({ titre: c.titre, nombreCartes: db.cards.filter((x) => x.colonneId === c.id).length })),
    };
    return json(synthese);
  }),
];

export { DEMO_PASSWORD };
