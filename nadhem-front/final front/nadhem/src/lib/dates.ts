import { addDays, differenceInCalendarDays, format, formatDistanceToNowStrict, isValid, isWeekend, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import type { ISODate } from "@/api/types";

/** "YYYY-MM-DD" → Date locale à minuit (sans décalage de fuseau). */
export function parseISODate(value: ISODate): Date {
  const d = parseISO(value);
  return isValid(d) ? d : new Date(NaN);
}

/** Date → "YYYY-MM-DD" (jour local). */
export function toISODate(date: Date): ISODate {
  return format(date, "yyyy-MM-dd");
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

/** 12 mars 2026 */
export function formatDate(value: ISODate | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const d = parseISODate(value);
  return isValid(d) ? format(d, "d MMMM yyyy", { locale: fr }) : fallback;
}

/** 12 mars */
export function formatDateShort(value: ISODate | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const d = parseISODate(value);
  return isValid(d) ? format(d, "d MMM", { locale: fr }) : fallback;
}

/** jeu. 12 mars */
export function formatDateDay(value: ISODate | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const d = parseISODate(value);
  return isValid(d) ? format(d, "EEE d MMM", { locale: fr }) : fallback;
}

/** « dans 3 jours », « il y a 2 jours », « aujourd'hui » */
export function formatRelative(value: ISODate | null | undefined): string {
  if (!value) return "—";
  const d = parseISODate(value);
  if (!isValid(d)) return "—";
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === 0) return "aujourd'hui";
  if (diff === 1) return "demain";
  if (diff === -1) return "hier";
  return formatDistanceToNowStrict(d, { locale: fr, addSuffix: true, unit: "day" });
}

/** Nombre de jours calendaires de a à b (b − a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return differenceInCalendarDays(parseISODate(b), parseISODate(a));
}

/** Ajoute n jours ouvrés (lun.–ven.) ; n peut être négatif. */
export function addWorkdays(value: ISODate, n: number): ISODate {
  let d = parseISODate(value);
  const step = n >= 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    d = addDays(d, step);
    if (!isWeekend(d)) left--;
  }
  return toISODate(d);
}

/** Jours ouvrés entre a (exclu) et b (inclus) ; négatif si b < a. */
export function workdaysBetween(a: ISODate, b: ISODate): number {
  const start = parseISODate(a);
  const end = parseISODate(b);
  const sign = end >= start ? 1 : -1;
  let count = 0;
  let d = start;
  while (sign > 0 ? d < end : d > end) {
    d = addDays(d, sign);
    if (!isWeekend(d)) count++;
  }
  return count * sign;
}

export const isPast = (value: ISODate): boolean => differenceInCalendarDays(parseISODate(value), new Date()) < 0;

/** « 1 jour ouvré », « 4 jours ouvrés » */
export function pluralJoursOuvres(n: number): string {
  const abs = Math.abs(n);
  return `${n} jour${abs > 1 ? "s" : ""} ouvré${abs > 1 ? "s" : ""}`;
}
