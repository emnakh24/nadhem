/**
 * Types du contrat d'API nadhem — repris tels quels du contrat backend.
 * Ne pas modifier sans changement côté serveur.
 */

export type ISODate = string; // "YYYY-MM-DD"

export type Role = "RESPONSABLE" | "MEMBRE" | "ENSEIGNANT";
export type Priorite = "BASSE" | "MOYENNE" | "HAUTE";
export type Methode = "AGILE" | "PLANIFIEE" | "MODELE_EN_V" | "HYBRIDE";
export type NiveauRisque = "FAIBLE" | "MOYENNE" | "FORTE";
export type StatutRisque = "OUVERT" | "TRAITE" | "SURVENU" | "CLOS";
export type StatutJalon = "A_VENIR" | "ATTEINT" | "EN_RETARD"; // calculé par le serveur
export type StatutInvitation = "EN_ATTENTE" | "ACCEPTEE" | "REFUSEE" | "EXPIREE";
export type CouleurSante = "VERT" | "ORANGE" | "ROUGE";

export interface ApiErrorBody {
  timestamp: string;
  status: number;
  message: string;
}

export interface UserResponse {
  id: number;
  nom: string;
  email: string;
  dateCreation: ISODate;
}

/* ── Auth (corps des requêtes ; les réponses sont du texte brut) */
export interface RegisterRequest {
  nom: string;
  email: string;
  password: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}

/* ── Espaces, membres, invitations */
export interface Workspace {
  id: number;
  nom: string;
  dateCreation: ISODate;
  proprietaireId: number;
  role: Role;
}
export interface WorkspaceRequest {
  nom: string;
}

export interface Membre {
  id: number;
  userId: number;
  nom: string;
  email: string;
  role: Role;
  dateAjout: ISODate;
  workspaceId: number;
}

export interface InvitationRequest {
  email: string;
  role?: Role;
}
export interface Invitation {
  id: number;
  email: string;
  role: Role;
  statut: StatutInvitation;
  dateExpiration: ISODate;
  workspaceId: number;
  invitePar: number;
}

/* ── Kanban */
export interface Colonne {
  id: number;
  titre: string;
  ordre: number;
  workspaceId: number;
  finale: boolean;
}
export interface ColonneRequest {
  titre: string;
  ordre: number;
  finale: boolean;
}

export interface Card {
  id: number;
  titre: string;
  description: string;
  dateEcheance: ISODate;
  priorite: Priorite;
  ordre: number;
  createdAt: ISODate;
  colonneId: number;
  assigneAId: number | null;
  creerParId: number;
}
export interface CardRequest {
  titre: string;
  description: string;
  dateEcheance: ISODate;
  priorite?: Priorite;
  ordre: number;
}

export interface SousTache {
  id: number;
  contenu: string;
  estFaite: boolean;
  ordre: number;
  cardId: number;
}
export interface SousTacheRequest {
  contenu: string;
  ordre: number;
}

/* ── Notes */
export interface Note {
  id: number;
  contenu: string;
  dateModif: ISODate;
  auteurId: number;
  auteurNom: string;
  workspaceId: number;
}
export interface NoteRequest {
  contenu: string;
}

/* ── Charte */
export interface CharteRequest {
  probleme?: string;
  perimetreInclus?: string;
  perimetreExclus?: string;
  objectif?: string;
  indicateurs?: string;
  ressources?: string;
  contraintes?: string;
  dateDebut?: ISODate;
  echeance?: ISODate;
}
export interface CritereSmart {
  critere: string;
  points: number;
  conseil: string;
}
export interface SmartResultat {
  score: number; // sur 5
  conforme: boolean; // 5/5
  criteres: CritereSmart[];
}
export interface ReponsesMethode {
  besoins: "STABLES" | "PLUTOT_STABLES" | "EVOLUTIFS";
  risque: "FAIBLE" | "MOYEN" | "ELEVE";
  integrations: "PEU" | "PLUSIEURS_COMPLEXES";
  disponibilite: "CONTINUE" | "PONCTUELLE" | "FIN_SEULEMENT";
  perimetre: "FLEXIBLE" | "FIXE";
}
export interface MethodeResultat {
  methode: Methode;
  justification: string;
  votesAgile: number;
  votesPlanifiee: number;
  votesMixte: number;
}
export interface Charte {
  id: number;
  workspaceId: number;
  probleme: string;
  perimetreInclus: string;
  perimetreExclus: string;
  objectif: string;
  indicateurs: string;
  ressources: string;
  contraintes: string;
  dateDebut: ISODate | null;
  echeance: ISODate | null;
  methodeRecommandee: Methode | null;
  justificationMethode: string | null;
  reponses: ReponsesMethode | null;
  verificationSmart: SmartResultat;
  dateMaj: ISODate;
}

/* ── Jalons */
export interface JalonRequest {
  nom: string;
  dateCible: ISODate;
  conditionPassage?: string;
  livrablesLies?: string;
  /** renseignée = jalon atteint ; null = le rouvrir */
  dateAtteinte?: ISODate | null;
}
export interface Jalon {
  id: number;
  workspaceId: number;
  nom: string;
  dateCible: ISODate;
  conditionPassage: string;
  livrablesLies: string;
  dateAtteinte: ISODate | null;
  statut: StatutJalon;
}

/* ── Risques */
export type Echelle3 = 1 | 2 | 3;
export interface RisqueRequest {
  cause?: string;
  evenement: string;
  effet?: string;
  probabilite: Echelle3;
  impact: Echelle3;
  prevention?: string;
  planSecours?: string;
  responsableId?: number;
  statut?: StatutRisque;
}
export interface Risque {
  id: number;
  workspaceId: number;
  cause: string;
  evenement: string;
  effet: string;
  probabilite: number;
  impact: number;
  score: number;
  niveau: NiveauRisque;
  fortOuvert: boolean;
  prevention: string;
  planSecours: string;
  responsableId: number | null;
  responsableNom: string | null;
  statut: StatutRisque;
  dateCreation: ISODate;
}

/* ── Planning */
export interface PlanningRequest {
  duree?: number; // 1..365 jours ouvrés
  dureeOptimiste?: number;  // 1..365, <= duree
  dureePessimiste?: number; // 1..365, >= duree
  predecesseurIds?: number[];
  dateDebutReelle?: ISODate;
  dateFinReelle?: ISODate;
}
export interface TachePlanning {
  id: number;
  titre: string;
  duree: number;
  predecesseurIds: number[];
  debutPlusTot: ISODate;
  finPlusTot: ISODate;
  debutPlusTard: ISODate;
  finPlusTard: ISODate;
  marge: number;
  critique: boolean;
  dateDebutReelle: ISODate | null;
  dateFinReelle: ISODate | null;
  dureeOptimiste?: number | null;
  dureePessimiste?: number | null;
}
export interface CarteSansDuree {
  id: number;
  titre: string;
  predecesseurIds: number[];
}
export interface PlanningResultat {
  debutProjet: ISODate | null;
  finProjet: ISODate | null;
  cheminCritique: number[];
  taches: TachePlanning[];
  cartesSansDuree: CarteSansDuree[];
}

/* ── Santé */
export interface TacheRetard {
  id: number;
  titre: string;
  duree: number;
  finPrevue: ISODate;
  finReelle: ISODate | null;
  retardJours: number;
}
export interface Sante {
  couleur: CouleurSante;
  retardCumulePourcent: number;
  sommeRetardsJours: number;
  sommeDureesJours: number;
  risquesFortsOuverts: number;
  calculeLe: ISODate;
  tachesEvaluees: TacheRetard[];
}

/* ── Simulation */
export interface SimulationRequest {
  cardId: number;
  retardJours: number; // 1..365
}
export interface TacheSimulee {
  id: number;
  titre: string;
  finInitiale: ISODate;
  finSimulee: ISODate;
  decalageJoursOuvres: number;
  margeSimulee: number;
  critiqueSimulee: boolean;
}
export interface SimulationResultat {
  cardId: number;
  titre: string;
  retardJours: number;
  critique: boolean;
  margeInitiale: number;
  finProjetInitiale: ISODate;
  finProjetSimulee: ISODate;
  differenceJoursOuvres: number;
  echeance: ISODate | null;
  depasseEcheance: boolean;
  joursOuvresAuDelaEcheance: number;
  cheminCritiqueSimule: number[];
  taches: TacheSimulee[];
}

/* ── Enseignant */
export interface SyntheseEnseignant {
  workspaceId: number;
  nom: string;
  nombreMembres: number;
  charte: {
    objectif: string;
    echeance: ISODate | null;
    methodeRecommandee: Methode | null;
    scoreSmart: number;
    smartConforme: boolean;
  } | null;
  jalons: {
    total: number;
    atteints: number;
    enRetard: number;
    aVenir: number;
    prochainJalon: string | null;
    prochaineDateCible: ISODate | null;
  };
  risques: { total: number; ouverts: number; fortsOuverts: number };
  colonnes: { titre: string; nombreCartes: number }[];
}
/* ── Decision Lab */
export interface DecisionLabModification {
  cardId: number;
  nouvelleDuree: number; // 1..365 : nouvelle durée probable
}
export interface DecisionLabRequest {
  nbSimulations?: number; // 100..5000, défaut 1000
  modifications?: DecisionLabModification[];
  graine?: number;
}
export interface BarreDistribution {
  date: ISODate;
  nombre: number;
}
export interface TacheSensible {
  id: number;
  titre: string;
  dureeOptimiste: number;
  dureeProbable: number;
  dureePessimiste: number;
  criticitePourcent: number;
}
export interface ScenarioMonteCarlo {
  finMin: ISODate;
  finMax: ISODate;
  fin50: ISODate;
  fin80: ISODate;
  fin90: ISODate;
  probabiliteAvantEcheance: number | null;
  distribution: BarreDistribution[];
  tachesSensibles: TacheSensible[];
}
export interface DecisionLabResultat {
  debutProjet: ISODate;
  echeance: ISODate | null;
  nbSimulations: number;
  initial: ScenarioMonteCarlo;
  modifie: ScenarioMonteCarlo | null;
  gainProbabilitePoints: number | null;
  gainJoursOuvresFin80: number | null;
  graine: number;
}

export interface AppliquerDecisionRequest {
  cardId: number;
  nouvelleDuree: number; // 1..365
  nbSimulations?: number;
  graine?: number;
}
export interface DecisionPrise {
  id: number;
  workspaceId: number;
  cardId: number | null;
  titreCarte: string;
  ancienneDuree: number;
  nouvelleDuree: number;
  probabiliteAvant: number | null;
  probabiliteApres: number | null;
  fin80Avant: ISODate | null;
  fin80Apres: ISODate | null;
  nbSimulations: number;
  auteurNom: string | null;
  dateDecision: ISODate;
}
export interface OptionLevier {
  reductionJours: number;
  nouvelleDuree: number;
  probabiliteApres: number | null;
  gainPoints: number | null; // vide si pas d'échéance
  fin80Apres: ISODate;
  gainJoursFin80: number; // > 0 : la date à 80 % arrive plus tôt
}
export interface Levier {
  cardId: number;
  titre: string;
  dureeActuelle: number;
  criticitePourcent: number;
  options: OptionLevier[];
}
export interface LeviersResultat {
  debutProjet: ISODate;
  echeance: ISODate | null;
  nbSimulations: number;
  graine: number;
  probabiliteActuelle: number | null;
  fin80Actuelle: ISODate;
  leviers: Levier[];
  tachesSansEffet: string[];
  nbDecisionsTestees: number;
}
export interface IaStatut {
  iaDisponible: boolean;
}
export interface JuryEvaluationRequest {
  question: string;
  contexte?: string;
  piste?: string;
  reponse: string;
}
export interface JuryEvaluation {
  retour: string;
}
export interface RisqueIdee {
  evenement: string;
  cause: string;
  effet: string;
  probabilite: number; // 1 à 3
  impact: number; // 1 à 3
  prevention: string;
  planSecours: string;
}
export interface PreMortemRequest {
  contexte: string;
  risquesConnus?: string[];
}
export interface PreMortemIa {
  idees: RisqueIdee[];
}

