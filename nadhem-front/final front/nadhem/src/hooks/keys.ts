/**
 * Clés de requête centralisées. Tout ce qui appartient à un espace commence par ["ws", id]
 * pour pouvoir tout invalider d'un coup.
 */
export const qk = {
  me: ["me"] as const,
  workspaces: ["workspaces"] as const,
  workspace: (id: number) => ["ws", id, "detail"] as const,
  ws: (id: number) => ["ws", id] as const,

  membres: (wsId: number) => ["ws", wsId, "membres"] as const,
  invitations: (wsId: number) => ["ws", wsId, "invitations"] as const,

  colonnes: (wsId: number) => ["ws", wsId, "colonnes"] as const,
  cardsRoot: (wsId: number) => ["ws", wsId, "cards"] as const,
  cards: (wsId: number, colonneId: number) => ["ws", wsId, "cards", "colonne", colonneId] as const,
  card: (wsId: number, cardId: number) => ["ws", wsId, "card", cardId] as const,
  sousTaches: (wsId: number, cardId: number) => ["ws", wsId, "soustaches", cardId] as const,

  notes: (wsId: number) => ["ws", wsId, "notes"] as const,
  charte: (wsId: number) => ["ws", wsId, "charte"] as const,
  smart: (payload: string) => ["smart", payload] as const,
  jalons: (wsId: number) => ["ws", wsId, "jalons"] as const,
  risques: (wsId: number) => ["ws", wsId, "risques"] as const,

  // Valeurs recalculées côté serveur
  planning: (wsId: number) => ["ws", wsId, "planning"] as const,
  sante: (wsId: number) => ["ws", wsId, "sante"] as const,
  simulationRoot: (wsId: number) => ["ws", wsId, "simulation"] as const,
  simulation: (wsId: number, cardId: number | null, retard: number | null) => ["ws", wsId, "simulation", cardId, retard] as const,
  synthese: (wsId: number) => ["enseignant", "synthese", wsId] as const,

  enseignantEspaces: ["enseignant", "espaces"] as const,
};
