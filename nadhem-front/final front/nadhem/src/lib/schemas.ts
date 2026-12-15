import { z } from "zod";

/**
 * Schémas zod répliquant les contraintes de validation du contrat d'API.
 * Utilisés par react-hook-form (zodResolver) dans les formulaires.
 */

const isoDate = z
  .string({ required_error: "La date est obligatoire" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)");
const optionalIsoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)")
  .optional()
  .or(z.literal("").transform(() => undefined));
const required = (msg: string) => z.string({ required_error: msg }).trim().min(1, msg);
const max = (n: number) => z.string().max(n, `${n} caractères maximum`);

export const roleSchema = z.enum(["RESPONSABLE", "MEMBRE", "ENSEIGNANT"]);
export const prioriteSchema = z.enum(["BASSE", "MOYENNE", "HAUTE"]);
export const statutRisqueSchema = z.enum(["OUVERT", "TRAITE", "SURVENU", "CLOS"]);
const echelle3 = z.union([z.literal(1), z.literal(2), z.literal(3)]);

/* ── Auth */
export const registerSchema = z.object({
  nom: required("Le nom est obligatoire").max(100, "100 caractères maximum"),
  email: required("L'e-mail est obligatoire").email("Adresse e-mail invalide"),
  password: required("Le mot de passe est obligatoire").min(8, "8 caractères minimum"),
});
export type RegisterForm = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: required("L'e-mail est obligatoire").email("Adresse e-mail invalide"),
  password: required("Le mot de passe est obligatoire"),
});
export type LoginForm = z.infer<typeof loginSchema>;

/* ── Espaces & invitations */
export const workspaceSchema = z.object({ nom: required("Le nom de l'espace est obligatoire").max(100, "100 caractères maximum") });
export type WorkspaceForm = z.infer<typeof workspaceSchema>;

export const invitationSchema = z.object({
  email: required("L'e-mail est obligatoire").email("Adresse e-mail invalide"),
  role: z.enum(["MEMBRE", "ENSEIGNANT"], { errorMap: () => ({ message: "Rôle invalide" }) }).default("MEMBRE"),
});
export type InvitationForm = z.infer<typeof invitationSchema>;

/* ── Kanban */
export const colonneSchema = z.object({
  titre: required("Le titre de la colonne est obligatoire").max(100, "100 caractères maximum"),
  ordre: z.number().int().min(0),
  finale: z.boolean(),
});
export type ColonneForm = z.infer<typeof colonneSchema>;

export const cardSchema = z.object({
  titre: required("Le titre de la carte est obligatoire").max(200, "200 caractères maximum"),
  description: required("La description est obligatoire").max(2000, "2000 caractères maximum"),
  dateEcheance: isoDate,
  priorite: prioriteSchema.default("MOYENNE"),
  ordre: z.number().int().min(0),
});
export type CardForm = z.infer<typeof cardSchema>;

export const sousTacheSchema = z.object({
  contenu: required("Le contenu est obligatoire").max(500, "500 caractères maximum"),
  ordre: z.number().int().min(0),
});
export type SousTacheForm = z.infer<typeof sousTacheSchema>;

export const noteSchema = z.object({ contenu: required("La note ne peut pas être vide").max(5000, "5000 caractères maximum") });
export type NoteForm = z.infer<typeof noteSchema>;

/* ── Charte : tout facultatif, 1000 caractères max par champ texte */
const charteText = max(1000).optional();
export const charteSchema = z
  .object({
    probleme: charteText,
    perimetreInclus: charteText,
    perimetreExclus: charteText,
    objectif: charteText,
    indicateurs: charteText,
    ressources: charteText,
    contraintes: charteText,
    dateDebut: optionalIsoDate,
    echeance: optionalIsoDate,
  })
  .refine((c) => !c.dateDebut || !c.echeance || c.echeance >= c.dateDebut, {
    path: ["echeance"],
    message: "L'échéance doit être postérieure à la date de début",
  });
export type CharteForm = z.infer<typeof charteSchema>;

export const reponsesMethodeSchema = z.object({
  besoins: z.enum(["STABLES", "PLUTOT_STABLES", "EVOLUTIFS"], { required_error: "Réponse obligatoire" }),
  risque: z.enum(["FAIBLE", "MOYEN", "ELEVE"], { required_error: "Réponse obligatoire" }),
  integrations: z.enum(["PEU", "PLUSIEURS_COMPLEXES"], { required_error: "Réponse obligatoire" }),
  disponibilite: z.enum(["CONTINUE", "PONCTUELLE", "FIN_SEULEMENT"], { required_error: "Réponse obligatoire" }),
  perimetre: z.enum(["FLEXIBLE", "FIXE"], { required_error: "Réponse obligatoire" }),
});
export type ReponsesMethodeForm = z.infer<typeof reponsesMethodeSchema>;

/* ── Jalons */
export const jalonSchema = z.object({
  nom: required("Le nom du jalon est obligatoire").max(200, "200 caractères maximum"),
  dateCible: isoDate,
  conditionPassage: max(1000).optional(),
  livrablesLies: max(1000).optional(),
  dateAtteinte: isoDate.nullable().optional(),
});
export type JalonForm = z.infer<typeof jalonSchema>;

/* ── Risques */
export const risqueSchema = z.object({
  cause: max(500).optional(),
  evenement: required("L'événement redouté est obligatoire").max(500, "500 caractères maximum"),
  effet: max(500).optional(),
  probabilite: echelle3,
  impact: echelle3,
  prevention: max(1000).optional(),
  planSecours: max(1000).optional(),
  responsableId: z.number().int().positive().optional(),
  statut: statutRisqueSchema.optional(),
});
export type RisqueForm = z.infer<typeof risqueSchema>;

/* ── Planning & simulation */
export const planningSchema = z
  .object({
    duree: z.number({ invalid_type_error: "Durée invalide" }).int("Nombre entier attendu").min(1, "1 jour minimum").max(365, "365 jours maximum").optional(),
    predecesseurIds: z.array(z.number().int().positive()).default([]),
    dateDebutReelle: optionalIsoDate,
    dateFinReelle: optionalIsoDate,
  })
  .refine((p) => !p.dateDebutReelle || !p.dateFinReelle || p.dateFinReelle >= p.dateDebutReelle, {
    path: ["dateFinReelle"],
    message: "La fin réelle doit suivre le début réel",
  });
export type PlanningForm = z.infer<typeof planningSchema>;

export const simulationSchema = z.object({
  cardId: z.number().int().positive({ message: "Choisis une tâche" }),
  retardJours: z.number().int().min(1, "1 jour minimum").max(365, "365 jours maximum"),
});
export type SimulationForm = z.infer<typeof simulationSchema>;
