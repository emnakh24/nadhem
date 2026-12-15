import type { Announcements, ScreenReaderInstructions } from "@dnd-kit/core";
import { parseDndId } from "./boardState";

/** Annonces lecteur d'écran en français pour le glisser-déposer au clavier. */
export function makeAnnouncements(describe: (dndId: string | number) => string): Announcements {
  const title = (data: Record<string, unknown> | undefined) => (typeof data?.titre === "string" ? `« ${data.titre} »` : "La carte");
  return {
    onDragStart: ({ active }) => `${title(active.data.current)} saisie. Flèches pour déplacer, Espace ou Entrée pour déposer, Échap pour annuler.`,
    onDragOver: ({ active, over }) => (over ? `${title(active.data.current)} au niveau de ${describe(over.id)}.` : `${title(active.data.current)} hors d'une colonne.`),
    onDragEnd: ({ active, over }) => (over ? `${title(active.data.current)} déposée dans ${describe(over.id)}.` : `${title(active.data.current)} relâchée hors du tableau, rien n'a changé.`),
    onDragCancel: ({ active }) => `Déplacement annulé. ${title(active.data.current)} est revenue à sa place.`,
  };
}

export const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    "Pour déplacer une carte : Espace pour la saisir, flèches pour changer de position ou de colonne, Espace ou Entrée pour la déposer, Échap pour annuler. Entrée seule ouvre le détail. Le menu de la carte propose aussi « Déplacer vers ».",
};

export const isCardId = (id: string | number) => parseDndId(id)?.type === "card";
