/**
 * Base de données en mémoire du mode démo, persistée dans localStorage pour survivre aux rechargements.
 * Réinitialisation : `window.nadhemDemo.reset()` dans la console, ou vider le stockage du site.
 */
import type { Card, Charte, Colonne, Invitation, ISODate, Note, ReponsesMethode, Role, SousTache, StatutRisque } from "../api/types";
import { addWorkdays, nextWorkday, todayIso } from "./compute";

export interface DbUser {
  id: number;
  nom: string;
  email: string;
  password: string;
  verified: boolean;
  dateCreation: ISODate;
}
export interface DbWorkspace {
  id: number;
  nom: string;
  dateCreation: ISODate;
  proprietaireId: number;
}
export interface DbMembre {
  id: number;
  userId: number;
  workspaceId: number;
  role: Role;
  dateAjout: ISODate;
}
export interface DbInvitation extends Invitation {
  token: string;
}
export interface DbCard extends Card {
  duree: number | null;
  predecesseurIds: number[];
  dateDebutReelle: ISODate | null;
  dateFinReelle: ISODate | null;
}
export type DbCharte = Omit<Charte, "verificationSmart">;
export interface DbJalon {
  id: number;
  workspaceId: number;
  nom: string;
  dateCible: ISODate;
  conditionPassage: string;
  livrablesLies: string;
  dateAtteinte: ISODate | null;
}
export interface DbRisque {
  id: number;
  workspaceId: number;
  cause: string;
  evenement: string;
  effet: string;
  probabilite: number;
  impact: number;
  prevention: string;
  planSecours: string;
  responsableId: number | null;
  statut: StatutRisque;
  dateCreation: ISODate;
}

export interface Db {
  seq: number;
  users: DbUser[];
  workspaces: DbWorkspace[];
  membres: DbMembre[];
  invitations: DbInvitation[];
  colonnes: Colonne[];
  cards: DbCard[];
  soustaches: SousTache[];
  notes: Note[];
  chartes: DbCharte[];
  jalons: DbJalon[];
  risques: DbRisque[];
}

const STORAGE_KEY = "nadhem-mock-db-v1";
export const DEMO_PASSWORD = "demo1234";

function seed(): Db {
  const today = todayIso();
  const w = (n: number) => addWorkdays(nextWorkday(today), n); // jour ouvré relatif à aujourd'hui
  const start = w(-16);
  let seq = 1000;
  const id = () => ++seq;

  const users: DbUser[] = [
    { id: 1, nom: "Yasmine Ben Ali", email: "yasmine@nadhem.tn", password: DEMO_PASSWORD, verified: true, dateCreation: w(-60) },
    { id: 2, nom: "Karim Trabelsi", email: "karim@nadhem.tn", password: DEMO_PASSWORD, verified: true, dateCreation: w(-58) },
    { id: 3, nom: "Salma Gharbi", email: "salma@nadhem.tn", password: DEMO_PASSWORD, verified: true, dateCreation: w(-55) },
    { id: 4, nom: "Leila Haddad", email: "leila.haddad@nadhem.tn", password: DEMO_PASSWORD, verified: true, dateCreation: w(-90) },
    { id: 5, nom: "Mehdi Jaziri", email: "mehdi@nadhem.tn", password: DEMO_PASSWORD, verified: true, dateCreation: w(-40) },
  ];

  const workspaces: DbWorkspace[] = [
    { id: 1, nom: "PFE — Covoiturage étudiant", dateCreation: w(-20), proprietaireId: 1 },
    { id: 2, nom: "Projet Web — Bibliothèque", dateCreation: w(-30), proprietaireId: 5 },
    { id: 3, nom: "Hackathon ENIT", dateCreation: w(-5), proprietaireId: 2 },
  ];

  const membres: DbMembre[] = [
    { id: 1, userId: 1, workspaceId: 1, role: "RESPONSABLE", dateAjout: w(-20) },
    { id: 2, userId: 2, workspaceId: 1, role: "MEMBRE", dateAjout: w(-19) },
    { id: 3, userId: 3, workspaceId: 1, role: "MEMBRE", dateAjout: w(-19) },
    { id: 4, userId: 4, workspaceId: 1, role: "ENSEIGNANT", dateAjout: w(-18) },
    { id: 5, userId: 5, workspaceId: 2, role: "RESPONSABLE", dateAjout: w(-30) },
    { id: 6, userId: 1, workspaceId: 2, role: "MEMBRE", dateAjout: w(-29) },
    { id: 7, userId: 4, workspaceId: 2, role: "ENSEIGNANT", dateAjout: w(-28) },
    { id: 8, userId: 2, workspaceId: 3, role: "RESPONSABLE", dateAjout: w(-5) },
    { id: 9, userId: 1, workspaceId: 3, role: "ENSEIGNANT", dateAjout: w(-4) },
  ];

  const invitations: DbInvitation[] = [
    { id: 1, email: "nour.ayari@nadhem.tn", role: "MEMBRE", statut: "EN_ATTENTE", dateExpiration: w(5), workspaceId: 1, invitePar: 1, token: "demo-invitation-1" },
    { id: 2, email: "ancien@nadhem.tn", role: "MEMBRE", statut: "EXPIREE", dateExpiration: w(-3), workspaceId: 1, invitePar: 1, token: "demo-invitation-2" },
  ];

  const colonnes: Colonne[] = [
    { id: 11, titre: "À faire", ordre: 0, workspaceId: 1, finale: false },
    { id: 12, titre: "En cours", ordre: 1, workspaceId: 1, finale: false },
    { id: 13, titre: "En revue", ordre: 2, workspaceId: 1, finale: false },
    { id: 14, titre: "Terminé", ordre: 3, workspaceId: 1, finale: true },
    { id: 21, titre: "À faire", ordre: 0, workspaceId: 2, finale: false },
    { id: 22, titre: "En cours", ordre: 1, workspaceId: 2, finale: false },
    { id: 23, titre: "Terminé", ordre: 2, workspaceId: 2, finale: true },
    // L'espace 3 n'a pas encore de colonnes : permet d'essayer le gabarit
  ];

  type Seed = [id: number, col: number, titre: string, desc: string, prio: Card["priorite"], assignee: number | null, duree: number | null, preds: number[], debutReel?: ISODate, finReelle?: ISODate];
  const s1: Seed[] = [
    [101, 14, "Cadrage & charte", "Rédiger la charte, valider le périmètre avec l'encadrante.", "HAUTE", 1, 3, [], start, w(-14)],
    [102, 14, "Étude de l'existant", "Benchmark des applis de covoiturage et entretiens avec 10 étudiants.", "MOYENNE", 3, 4, [101], w(-13), w(-9)],
    [103, 13, "Maquettes Figma", "Parcours passager et conducteur, 12 écrans.", "MOYENNE", 3, 10, [102], w(-8)],
    [104, 12, "Modèle de données & API", "Schéma PostgreSQL, endpoints trajets/réservations.", "HAUTE", 2, 10, [102], w(-8)],
    [105, 11, "Authentification", "Inscription par e-mail universitaire + JWT.", "HAUTE", 2, 3, [104]],
    [106, 11, "Recherche de trajets", "Filtre par campus, horaire et places disponibles.", "HAUTE", 1, 5, [103, 104]],
    [107, 11, "Notifications push", "Rappel 30 min avant le départ.", "BASSE", null, 2, [106]],
    [108, 11, "Tests utilisateurs", "Session avec 15 étudiants pilotes, synthèse des retours.", "MOYENNE", 3, 3, [106, 105]],
    [109, 11, "Rapport & soutenance", "Rapport final et support de présentation.", "HAUTE", 1, 4, [108]],
    [110, 11, "Charte graphique", "Couleurs, typographies, icônes de l'appli.", "BASSE", 3, null, []],
  ];
  const s2: Seed[] = [
    [201, 23, "Analyse des besoins", "Entretiens avec la bibliothécaire.", "MOYENNE", 5, 2, [], w(-25), w(-23)],
    [202, 22, "Catalogue en ligne", "Recherche par titre, auteur, ISBN.", "HAUTE", 1, 5, [201], w(-6)],
    [203, 21, "Système de prêt", "Réservation, retour, pénalités.", "HAUTE", 5, 4, [202]],
  ];
  const toCard = ([cid, col, titre, desc, prio, assignee, duree, preds, debutReel, finReelle]: Seed, ordre: number, wsStart: ISODate, owner: number): DbCard => ({
    id: cid,
    titre,
    description: desc,
    dateEcheance: addWorkdays(wsStart, 4 + ordre * 4),
    priorite: prio,
    ordre,
    createdAt: wsStart,
    colonneId: col,
    assigneAId: assignee,
    creerParId: owner,
    duree,
    predecesseurIds: preds,
    dateDebutReelle: debutReel ?? null,
    dateFinReelle: finReelle ?? null,
  });
  const ordreParColonne = new Map<number, number>();
  const nextOrdre = (col: number) => {
    const o = ordreParColonne.get(col) ?? 0;
    ordreParColonne.set(col, o + 1);
    return o;
  };
  const cards: DbCard[] = [
    ...s1.map((s) => toCard(s, nextOrdre(s[1]), start, 1)),
    ...s2.map((s) => toCard(s, nextOrdre(s[1]), w(-25), 5)),
  ];

  const soustaches: SousTache[] = [
    { id: id(), contenu: "Schéma entité-association", estFaite: true, ordre: 0, cardId: 104 },
    { id: id(), contenu: "Endpoints trajets", estFaite: true, ordre: 1, cardId: 104 },
    { id: id(), contenu: "Endpoints réservations", estFaite: false, ordre: 2, cardId: 104 },
    { id: id(), contenu: "Documentation OpenAPI", estFaite: false, ordre: 3, cardId: 104 },
    { id: id(), contenu: "Écrans passager", estFaite: true, ordre: 0, cardId: 103 },
    { id: id(), contenu: "Écrans conducteur", estFaite: false, ordre: 1, cardId: 103 },
  ];

  const notes: Note[] = [
    { id: id(), contenu: "Réunion avec Mme Haddad : prioriser la recherche de trajets avant les notifications.\nProchain point jeudi 10h.", dateModif: w(-2), auteurId: 1, auteurNom: "Yasmine Ben Ali", workspaceId: 1 },
    { id: id(), contenu: "Liens utiles : maquettes Figma, dépôt Git, tableau des entretiens.", dateModif: w(-9), auteurId: 3, auteurNom: "Salma Gharbi", workspaceId: 1 },
  ];

  const reponses: ReponsesMethode = { besoins: "PLUTOT_STABLES", risque: "MOYEN", integrations: "PEU", disponibilite: "CONTINUE", perimetre: "FLEXIBLE" };
  const chartes: DbCharte[] = [
    {
      id: 1,
      workspaceId: 1,
      probleme: "Les étudiants du campus peinent à trouver un moyen de transport fiable et abordable aux heures de cours.",
      perimetreInclus: "Application mobile (Android/iOS) : publication et réservation de trajets, profils vérifiés.",
      perimetreExclus: "Paiement en ligne, trajets hors gouvernorat.",
      objectif: "Livrer d'ici l'échéance une application de covoiturage utilisée par au moins 50 étudiants pilotes.",
      indicateurs: "50 utilisateurs actifs, 80 % de trajets réservés honorés, note moyenne ≥ 4/5.",
      ressources: "4 étudiants (2 dev mobile, 1 back-end, 1 UX), Flutter, Spring Boot, serveur de l'école.",
      contraintes: "",
      dateDebut: start,
      echeance: w(32),
      methodeRecommandee: "AGILE",
      justificationMethode: "Besoins évolutifs et client disponible : des itérations courtes avec démonstrations régulières réduiront le risque.",
      reponses,
      dateMaj: w(-3),
    },
  ];

  const jalons: DbJalon[] = [
    { id: id(), workspaceId: 1, nom: "Charte validée", dateCible: w(-13), conditionPassage: "Signature de l'encadrante", livrablesLies: "Charte de projet", dateAtteinte: w(-13) },
    { id: id(), workspaceId: 1, nom: "Maquettes validées", dateCible: w(-2), conditionPassage: "Revue avec 5 étudiants", livrablesLies: "Maquettes Figma", dateAtteinte: null },
    { id: id(), workspaceId: 1, nom: "MVP fonctionnel", dateCible: w(12), conditionPassage: "Recherche et réservation de bout en bout", livrablesLies: "APK de démonstration", dateAtteinte: null },
    { id: id(), workspaceId: 1, nom: "Soutenance", dateCible: w(32), conditionPassage: "Rapport déposé", livrablesLies: "Rapport, support", dateAtteinte: null },
    { id: id(), workspaceId: 2, nom: "Catalogue en ligne", dateCible: w(3), conditionPassage: "Recherche par ISBN", livrablesLies: "Module catalogue", dateAtteinte: null },
  ];

  const risques: DbRisque[] = [
    { id: id(), workspaceId: 1, cause: "Examens de mi-semestre", evenement: "Indisponibilité de l'équipe pendant 2 semaines", effet: "Retard du MVP", probabilite: 3, impact: 2, prevention: "Planifier les tâches lourdes avant les examens", planSecours: "Réduire le périmètre du MVP", responsableId: 1, statut: "OUVERT", dateCreation: w(-15) },
    { id: id(), workspaceId: 1, cause: "API cartographique payante", evenement: "Dépassement du quota gratuit de l'API de cartes", effet: "Recherche de trajets inutilisable", probabilite: 1, impact: 3, prevention: "Mettre en cache les géocodages", planSecours: "Basculer sur OpenStreetMap", responsableId: 2, statut: "OUVERT", dateCreation: w(-10) },
    { id: id(), workspaceId: 1, cause: "Peu de conducteurs", evenement: "Faible adoption par les conducteurs", effet: "Indicateur des 50 utilisateurs non atteint", probabilite: 2, impact: 2, prevention: "Campagne auprès des associations", planSecours: "Partenariat avec le foyer universitaire", responsableId: 3, statut: "TRAITE", dateCreation: w(-12) },
    { id: id(), workspaceId: 1, cause: "Données personnelles", evenement: "Fuite de numéros de téléphone", effet: "Perte de confiance", probabilite: 1, impact: 3, prevention: "Masquer les numéros, messagerie interne", planSecours: "Notification et réinitialisation", responsableId: 2, statut: "OUVERT", dateCreation: w(-8) },
    { id: id(), workspaceId: 2, cause: "Base existante en Excel", evenement: "Import du catalogue incomplet", effet: "Livres introuvables", probabilite: 2, impact: 2, prevention: "Script de validation", planSecours: "Saisie manuelle", responsableId: 5, statut: "OUVERT", dateCreation: w(-20) },
  ];

  return { seq, users, workspaces, membres, invitations, colonnes, cards, soustaches, notes, chartes, jalons, risques };
}

function load(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    /* stockage corrompu ou indisponible : on repart du jeu de démo */
  }
  return seed();
}

export const db: Db = load();

export function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* quota dépassé ou stockage indisponible : la démo reste en mémoire */
  }
}

export function nextId(): number {
  db.seq += 1;
  return db.seq;
}

export function resetDb(): void {
  Object.assign(db, seed());
  persist();
}
