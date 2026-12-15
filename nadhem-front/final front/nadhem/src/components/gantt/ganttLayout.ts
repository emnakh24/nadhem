import { addDays, differenceInCalendarDays, format, isSameDay, isWeekend } from "date-fns";
import { fr } from "date-fns/locale";
import type { PlanningResultat, TachePlanning } from "@/api/types";
import { parseISODate } from "@/lib/dates";

/** Hauteur d'une ligne de tâche (px) et position de la barre dans la ligne. */
export const ROW_H = 48;
export const BAR_TOP = 8;
export const BAR_H = 28;

export interface GanttBar {
  tache: TachePlanning;
  row: number;
  /** Début au plus tôt → fin au plus tôt (incluse), en px. */
  left: number;
  width: number;
  /** Marge : de la fin au plus tôt (exclue) à la fin au plus tard (incluse), en px. `width` = 0 s'il n'y a pas de marge. */
  slackLeft: number;
  slackWidth: number;
  /** Période réellement travaillée (dates réelles renseignées), sinon null. */
  reel: { left: number; width: number } | null;
}

export interface GanttDay {
  date: Date;
  weekend: boolean;
  today: boolean;
}

export interface GanttMonth {
  key: string;
  label: string;
  left: number;
  width: number;
}

export interface GanttLink {
  fromId: number;
  toId: number;
  /** Lien entre deux tâches critiques. */
  critique: boolean;
}

export interface GanttLayout {
  start: Date;
  totalDays: number;
  width: number;
  days: GanttDay[];
  months: GanttMonth[];
  bars: GanttBar[];
  links: GanttLink[];
  /** Position (px) du centre du jour courant, ou null si hors période. */
  todayX: number | null;
}

/**
 * Calcule la géométrie du diagramme à partir des dates fournies par le serveur (au plus tôt / au plus tard).
 * Fonction pure : aucune règle de planification n'est recalculée ici, on ne fait que positionner.
 */
export function buildGanttLayout(
  planning: Pick<PlanningResultat, "taches" | "debutProjet" | "finProjet">,
  dayWidth: number,
  today: Date,
): GanttLayout | null {
  const { taches } = planning;
  if (taches.length === 0) return null;

  const dates: Date[] = [];
  const push = (value: string | null | undefined) => {
    if (!value) return;
    const d = parseISODate(value);
    if (!Number.isNaN(d.getTime())) dates.push(d);
  };
  push(planning.debutProjet);
  push(planning.finProjet);
  for (const t of taches) {
    push(t.debutPlusTot);
    push(t.finPlusTot);
    push(t.finPlusTard);
    push(t.dateDebutReelle);
    push(t.dateFinReelle);
  }
  if (dates.length === 0) return null;

  const min = dates.reduce((a, b) => (b < a ? b : a));
  const max = dates.reduce((a, b) => (b > a ? b : a));
  const start = min;
  const totalDays = differenceInCalendarDays(max, start) + 2; // un jour de respiration à droite
  const x = (d: Date) => differenceInCalendarDays(d, start) * dayWidth;

  const days: GanttDay[] = Array.from({ length: totalDays }, (_, i) => {
    const date = addDays(start, i);
    return { date, weekend: isWeekend(date), today: isSameDay(date, today) };
  });

  const months: GanttMonth[] = [];
  days.forEach((d, i) => {
    const key = format(d.date, "yyyy-MM");
    const last = months[months.length - 1];
    if (last && last.key === key) last.width += dayWidth;
    else months.push({ key, label: format(d.date, "MMMM yyyy", { locale: fr }), left: i * dayWidth, width: dayWidth });
  });

  const sorted = [...taches].sort((a, b) => a.debutPlusTot.localeCompare(b.debutPlusTot) || a.finPlusTot.localeCompare(b.finPlusTot) || a.id - b.id);
  const bars: GanttBar[] = sorted.map((tache, row) => {
    const debut = parseISODate(tache.debutPlusTot);
    const fin = parseISODate(tache.finPlusTot);
    const left = x(debut);
    const width = Math.max(dayWidth * 0.6, (differenceInCalendarDays(fin, debut) + 1) * dayWidth);
    const slackDays = Math.max(0, differenceInCalendarDays(parseISODate(tache.finPlusTard), fin));

    let reel: GanttBar["reel"] = null;
    if (tache.dateDebutReelle) {
      const rd = parseISODate(tache.dateDebutReelle);
      const rf = tache.dateFinReelle ? parseISODate(tache.dateFinReelle) : today > rd ? today : rd;
      reel = { left: x(rd), width: Math.max(dayWidth * 0.6, (differenceInCalendarDays(rf, rd) + 1) * dayWidth) };
    }
    return { tache, row, left, width, slackLeft: left + width, slackWidth: slackDays * dayWidth, reel };
  });

  const ids = new Set(sorted.map((t) => t.id));
  const critiques = new Set(sorted.filter((t) => t.critique).map((t) => t.id));
  const links: GanttLink[] = sorted.flatMap((t) =>
    t.predecesseurIds.filter((p) => ids.has(p)).map((p) => ({ fromId: p, toId: t.id, critique: critiques.has(p) && critiques.has(t.id) })),
  );

  const todayIdx = differenceInCalendarDays(today, start);
  const todayX = todayIdx >= 0 && todayIdx < totalDays ? todayIdx * dayWidth + dayWidth / 2 : null;

  return { start, totalDays, width: totalDays * dayWidth, days, months, bars, links, todayX };
}
