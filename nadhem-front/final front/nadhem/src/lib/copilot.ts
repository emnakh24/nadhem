import type { Levier, LeviersResultat, OptionLevier } from "@/api/types";
import { formatDate, pluralJoursOuvres } from "./dates";

/**
 * Copilot Nadhem : mise en phrases des résultats du moteur.
 * Tout est écrit par le programme à partir des chiffres calculés : aucune IA, donc toujours disponible
 * (même sans internet) et jamais inventé. Une IA pourra plus tard reformuler ce texte, avec celui-ci en secours.
 */

const pct = (n: number): string => `${n.toFixed(1).replace(".", ",")} %`;
const signe = (n: number): string => `${n > 0 ? "+" : ""}${n.toFixed(1).replace(".", ",")}`;

/** Valeur de comparaison d'une option : gain en points, ou gain en jours s'il n'y a pas d'échéance. */
export const scoreOption = (o: OptionLevier): number => o.gainPoints ?? o.gainJoursFin80;

export function meilleureOption(l: Levier): OptionLevier | null {
  return l.options.reduce<OptionLevier | null>((best, o) => (best === null || scoreOption(o) > scoreOption(best) ? o : best), null);
}

/** Texte court pour une cellule de tableau. */
export function libelleGain(o: OptionLevier | undefined): string {
  if (!o) return "—";
  if (o.gainPoints !== null) return `${signe(o.gainPoints)} pts`;
  return o.gainJoursFin80 === 0 ? "0 j" : `${o.gainJoursFin80 > 0 ? "−" : "+"}${Math.abs(o.gainJoursFin80)} j`;
}

const jours = (n: number): string => `${n} jour${n > 1 ? "s" : ""}`;

function decrire(l: Levier, o: OptionLevier): string {
  return `« ${l.titre} » −${jours(o.reductionJours)} (${libelleGain(o)})`;
}

/** Les paragraphes de la réponse du copilote. */
export function redigerLevier(r: LeviersResultat): string[] {
  const out: string[] = [];
  const meilleur = r.leviers[0];
  const opt = meilleur ? meilleureOption(meilleur) : null;

  if (!meilleur || !opt) {
    if (r.probabiliteActuelle !== null && r.probabiliteActuelle >= 95) {
      out.push(`Tu es déjà très bien placé : ${pct(r.probabiliteActuelle)} de chances de finir avant le ${formatDate(r.echeance)}. Aucune décision ne ferait vraiment mieux.`);
    } else {
      out.push(
        `J'ai testé ${r.nbDecisionsTestees} décision${r.nbDecisionsTestees > 1 ? "s" : ""} et aucune n'améliore sensiblement tes chances. ` +
          "Les tâches ont de la marge, ou leurs durées sont déjà figées (tâches terminées, estimations identiques).",
      );
    }
    return out;
  }

  let phrase = `Ton meilleur levier : raccourcir « ${meilleur.titre} » de ${jours(opt.reductionJours)}, de ${meilleur.dureeActuelle} à ${jours(opt.nouvelleDuree)}.`;
  if (opt.gainPoints !== null && opt.probabiliteApres !== null && r.probabiliteActuelle !== null) {
    phrase += ` Tes chances de finir avant le ${formatDate(r.echeance)} passent de ${pct(r.probabiliteActuelle)} à ${pct(opt.probabiliteApres)} (${signe(opt.gainPoints)} points).`;
  } else {
    phrase += ` La date à 80 % de sécurité arrive ${pluralJoursOuvres(opt.gainJoursFin80)} plus tôt (du ${formatDate(r.fin80Actuelle)} au ${formatDate(opt.fin80Apres)}).`;
  }
  out.push(phrase);

  const suivants = r.leviers.slice(1, 3).flatMap((l) => {
    const o = meilleureOption(l);
    return o ? [decrire(l, o)] : [];
  });
  if (suivants.length > 0) out.push(`Ensuite : ${suivants.join(" ; ")}.`);

  if (r.tachesSansEffet.length > 0) {
    out.push(`Sans effet : ${r.tachesSansEffet.map((t) => `« ${t} »`).join(", ")}. Ces tâches ont de la marge, inutile de s'y acharner.`);
  }

  out.push(
    `Attention : ce calcul mesure l'effet d'une décision, pas sa faisabilité. Raccourcir « ${meilleur.titre} » est-il réaliste ` +
      "(ajouter un membre, réduire le périmètre) ? C'est à toi d'en juger.",
  );
  return out;
}
