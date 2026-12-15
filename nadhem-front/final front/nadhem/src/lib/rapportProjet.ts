import type {
  Charte,
  DecisionLabResultat,
  DecisionPrise,
  Jalon,
  Membre,
  PlanningResultat,
  Risque,
  Sante,
  StatutJalon,
  StatutRisque,
} from "@/api/types";
import { formatDate, formatDateShort, pluralJoursOuvres, todayISO, workdaysBetween } from "./dates";
import { METHODE_LABEL, STATUT_RISQUE_OPTIONS } from "./labels";

/**
 * Rapport de projet (avancement ou clôture) : une page HTML autonome, mise en page pour l'impression.
 * L'utilisateur l'enregistre en PDF avec « Imprimer » > « Enregistrer au format PDF ».
 * Aucun appel serveur ici : tout vient des données déjà chargées par l'application.
 */

export interface RapportData {
  nomProjet: string;
  charte: Charte | null;
  planning: PlanningResultat;
  sante: Sante | null;
  jalons: Jalon[];
  risques: Risque[];
  membres: Membre[];
  decisions: DecisionPrise[];
  /** Prévision Monte Carlo (absente si elle n'a pas pu être calculée). */
  prevision: DecisionLabResultat | null;
}

/* ── Utilitaires ───────────────────────────────────────────────────────── */

/** Toute donnée saisie par un utilisateur passe par ici avant d'entrer dans le HTML. */
const esc = (v: string | number | null | undefined): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const texte = (v: string | null | undefined): string => (v && v.trim() ? esc(v).replace(/\n/g, "<br>") : "—");

const pct = (n: number): string => `${n.toFixed(1).replace(".", ",")} %`;

const ROLE_LABEL: Record<string, string> = { RESPONSABLE: "Responsable", MEMBRE: "Membre", ENSEIGNANT: "Enseignant" };
const NIVEAU_LABEL: Record<string, string> = { FAIBLE: "Faible", MOYENNE: "Moyen", FORTE: "Fort" };
const JALON_LABEL: Record<StatutJalon, string> = { A_VENIR: "À venir", ATTEINT: "Atteint", EN_RETARD: "En retard" };
const SANTE_LABEL: Record<string, string> = { VERT: "Bonne", ORANGE: "À surveiller", ROUGE: "Critique" };

const statutRisque = (s: StatutRisque): string => STATUT_RISQUE_OPTIONS.find((o) => o.value === s)?.label ?? s;

function ecartEcheance(echeance: string | null, fin: string | null): string | null {
  if (!echeance || !fin) return null;
  const n = workdaysBetween(echeance, fin);
  if (n > 0) return `${pluralJoursOuvres(n)} après l'échéance`;
  if (n < 0) return `${pluralJoursOuvres(-n)} avant l'échéance`;
  return "exactement à l'échéance";
}

function tableau(entetes: string[], lignes: string[][], vide: string): string {
  if (lignes.length === 0) return `<p class="vide">${esc(vide)}</p>`;
  const head = entetes.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = lignes.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/* ── Constats automatiques (règles simples, pas d'IA) ──────────────────── */

function construireConstats(d: RapportData, termine: boolean, finEffective: string | null): string[] {
  const c: string[] = [];
  const echeance = d.charte?.echeance ?? null;

  const ecart = ecartEcheance(echeance, finEffective);
  if (ecart && finEffective) {
    c.push(
      termine
        ? `Le projet s'est terminé le ${formatDate(finEffective)}, soit ${ecart} (échéance : ${formatDate(echeance)}).`
        : `Selon le planning actuel, le projet se termine le ${formatDate(finEffective)}, soit ${ecart}.`,
    );
  }

  const evaluees = d.sante?.tachesEvaluees ?? [];
  const enRetard = evaluees.filter((t) => t.retardJours > 0).sort((a, b) => b.retardJours - a.retardJours).slice(0, 3);
  if (enRetard.length > 0) {
    c.push(`Tâches les plus en retard : ${enRetard.map((t) => `${t.titre} (+${t.retardJours} j)`).join(", ")}.`);
  } else if (evaluees.length > 0) {
    c.push("Aucune tâche évaluée n'a dépassé sa date prévue.");
  }

  if (!termine && d.prevision?.initial.probabiliteAvantEcheance != null) {
    const p = d.prevision.initial;
    c.push(
      `Prévision Monte Carlo : ${pct(p.probabiliteAvantEcheance ?? 0)} de chances de finir avant l'échéance ; ` +
        `une date à 80 % de sécurité serait le ${formatDate(p.fin80)}.`,
    );
  }

  if (d.decisions.length > 0) {
    const gains = d.decisions.flatMap((x) =>
      x.probabiliteAvant !== null && x.probabiliteApres !== null ? [{ x, gain: x.probabiliteApres - x.probabiliteAvant }] : [],
    );
    if (gains.length > 0) {
      const meilleur = gains.reduce((a, b) => (b.gain > a.gain ? b : a));
      const moyen = gains.reduce((s, g) => s + g.gain, 0) / gains.length;
      c.push(
        `${d.decisions.length} décision${d.decisions.length > 1 ? "s" : ""} appliquée${d.decisions.length > 1 ? "s" : ""} avec Decision Lab ; ` +
          `effet prévu moyen : ${moyen >= 0 ? "+" : ""}${moyen.toFixed(1).replace(".", ",")} points de chances de finir à temps. ` +
          `Meilleure décision : « ${meilleur.x.titreCarte} » (${meilleur.gain >= 0 ? "+" : ""}${meilleur.gain.toFixed(1).replace(".", ",")} pts).`,
      );
    } else {
      c.push(`${d.decisions.length} décision${d.decisions.length > 1 ? "s" : ""} appliquée${d.decisions.length > 1 ? "s" : ""} avec Decision Lab.`);
    }
  }

  const survenus = d.risques.filter((r) => r.statut === "SURVENU");
  if (survenus.length > 0) c.push(`Risques survenus : ${survenus.map((r) => r.evenement).join(" ; ")}.`);
  const forts = d.risques.filter((r) => r.fortOuvert).length;
  if (forts > 0) c.push(`${forts} risque${forts > 1 ? "s" : ""} fort${forts > 1 ? "s" : ""} encore ouvert${forts > 1 ? "s" : ""}.`);

  if (d.jalons.length > 0) {
    const atteints = d.jalons.filter((j) => j.statut === "ATTEINT").length;
    const retards = d.jalons.filter((j) => j.statut === "EN_RETARD").length;
    c.push(`Jalons : ${atteints} atteint${atteints > 1 ? "s" : ""} sur ${d.jalons.length}${retards > 0 ? `, dont ${retards} en retard` : ""}.`);
  }

  if (d.charte) c.push(`Charte de projet : critères SMART respectés à ${d.charte.verificationSmart.score} sur 5.`);
  return c;
}

/* ── Page HTML ─────────────────────────────────────────────────────────── */

const CSS = `
@page { size: A4; margin: 16mm 15mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Segoe UI", Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1f1a24; margin: 0; }
h1 { font-size: 22pt; margin: 0 0 2pt; color: #6f2b62; }
h2 { font-size: 13pt; margin: 18pt 0 6pt; padding-bottom: 3pt; border-bottom: 2px solid #e6cfe1; color: #6f2b62; break-after: avoid; }
p { margin: 4pt 0; }
.sous-titre { color: #6b6173; margin: 0 0 10pt; }
.badge { display: inline-block; padding: 2pt 8pt; border-radius: 999px; background: #f3e4ef; color: #6f2b62; font-size: 9pt; font-weight: 600; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8pt; margin: 10pt 0; }
.kpi { border: 1px solid #e6cfe1; border-radius: 8pt; padding: 8pt 10pt; break-inside: avoid; }
.kpi .l { font-size: 8.5pt; color: #6b6173; }
.kpi .v { font-size: 14pt; font-weight: 700; }
.vert { color: #17794f; } .orange { color: #b45309; } .rouge { color: #b3203f; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 9.5pt; }
th { text-align: left; background: #f6ecf3; color: #4d2146; padding: 5pt 6pt; border-bottom: 1px solid #e6cfe1; }
td { padding: 5pt 6pt; border-bottom: 1px solid #eee4ec; vertical-align: top; }
tr { break-inside: avoid; }
ul { margin: 4pt 0 4pt 16pt; padding: 0; } li { margin: 3pt 0; }
.vide { color: #6b6173; font-style: italic; }
.histo { display: flex; align-items: flex-end; gap: 1px; height: 80pt; margin: 8pt 0 2pt; }
.bar { flex: 1; min-width: 1px; border-radius: 2px 2px 0 0; }
.bar.ok { background: #82336f; } .bar.late { background: #b3203f; }
.axe { display: flex; justify-content: space-between; font-size: 8.5pt; color: #6b6173; }
.legende { font-size: 8.5pt; color: #6b6173; margin-top: 3pt; }
.pied { margin-top: 22pt; padding-top: 6pt; border-top: 1px solid #e6cfe1; font-size: 8.5pt; color: #6b6173; }
.charte p { margin: 3pt 0; } .charte b { color: #4d2146; }
`;

export function construireRapportHtml(d: RapportData): string {
  const taches = d.planning.taches;
  const echeance = d.charte?.echeance ?? null;
  const termine = taches.length > 0 && taches.every((t) => t.dateFinReelle);
  const finReelle = termine
    ? taches.reduce((max, t) => (t.dateFinReelle && t.dateFinReelle > max ? t.dateFinReelle : max), "")
    : null;
  const finEffective = termine ? finReelle : d.planning.finProjet;
  const nbTerminees = taches.filter((t) => t.dateFinReelle).length;
  const avancement = taches.length > 0 ? Math.round((100 * nbTerminees) / taches.length) : 0;

  const titre = termine ? "Rapport de clôture" : "Rapport d'avancement";
  const couleurSante = d.sante ? d.sante.couleur.toLowerCase() : "";

  /* KPIs */
  const kpis = `
    <div class="kpis">
      <div class="kpi"><div class="l">Échéance</div><div class="v">${esc(formatDate(echeance))}</div></div>
      <div class="kpi"><div class="l">${termine ? "Fin réelle" : "Fin prévue (planning)"}</div><div class="v">${esc(formatDate(finEffective))}</div></div>
      <div class="kpi"><div class="l">Avancement</div><div class="v">${avancement} %</div><div class="l">${nbTerminees} / ${taches.length} tâches</div></div>
      <div class="kpi"><div class="l">Santé du projet</div><div class="v ${esc(couleurSante)}">${d.sante ? esc(SANTE_LABEL[d.sante.couleur] ?? d.sante.couleur) : "—"}</div>${d.sante ? `<div class="l">retard cumulé : ${pct(d.sante.retardCumulePourcent)}</div>` : ""}</div>
    </div>`;

  /* Constats */
  const constats = construireConstats(d, termine, finEffective);
  const constatsHtml = constats.length > 0 ? `<ul>${constats.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : `<p class="vide">Pas assez de données pour établir des constats.</p>`;

  /* Prévision Monte Carlo */
  let previsionHtml = "";
  if (!termine && d.prevision) {
    const p = d.prevision.initial;
    const max = Math.max(1, ...p.distribution.map((b) => b.nombre));
    const barres = p.distribution
      .map((b) => {
        const ok = echeance === null || b.date <= echeance;
        return `<div class="bar ${ok ? "ok" : "late"}" style="height:${Math.max(4, (b.nombre / max) * 100)}%"></div>`;
      })
      .join("");
    const proba = p.probabiliteAvantEcheance;
    previsionHtml = `
      <h2>Prévision de fin de projet (Monte Carlo)</h2>
      <div class="kpis">
        <div class="kpi"><div class="l">Chances de finir à temps</div><div class="v ${proba === null ? "" : proba >= 80 ? "vert" : proba >= 50 ? "orange" : "rouge"}">${proba === null ? "—" : esc(pct(proba))}</div></div>
        <div class="kpi"><div class="l">Date à 50 %</div><div class="v">${esc(formatDateShort(p.fin50))}</div></div>
        <div class="kpi"><div class="l">Date à 80 %</div><div class="v">${esc(formatDateShort(p.fin80))}</div></div>
        <div class="kpi"><div class="l">Date à 90 %</div><div class="v">${esc(formatDateShort(p.fin90))}</div></div>
      </div>
      <div class="histo" role="img" aria-label="Répartition des dates de fin simulées">${barres}</div>
      <div class="axe"><span>${esc(formatDateShort(p.finMin))}</span><span>${esc(formatDateShort(p.finMax))}</span></div>
      <p class="legende">Chaque barre est un jour de fin possible ; plus elle est haute, plus de simulations finissent ce jour-là. Violet : à temps. Rouge : après l'échéance.
      Calcul sur ${d.prevision.nbSimulations} simulations à partir des durées optimiste, probable et pessimiste de chaque tâche.</p>`;
  }

  /* Tâches : prévu et réel */
  const retardParId = new Map((d.sante?.tachesEvaluees ?? []).map((t) => [t.id, t.retardJours] as const));
  const lignesTaches = taches.map((t) => {
    const r = retardParId.get(t.id);
    const ecart = r === undefined ? "—" : r > 0 ? `<span class="rouge">+${r} j</span>` : r < 0 ? `<span class="vert">${r} j</span>` : "0 j";
    return [
      `${esc(t.titre)}${t.critique ? " <span class=\"badge\">critique</span>" : ""}`,
      `${t.duree} j`,
      esc(formatDateShort(t.debutPlusTot)),
      esc(formatDateShort(t.finPlusTot)),
      esc(formatDateShort(t.dateFinReelle)),
      ecart,
    ];
  });

  /* Jalons */
  const lignesJalons = d.jalons.map((j) => [
    esc(j.nom),
    esc(formatDate(j.dateCible)),
    esc(formatDate(j.dateAtteinte)),
    `<span class="${j.statut === "ATTEINT" ? "vert" : j.statut === "EN_RETARD" ? "rouge" : ""}">${esc(JALON_LABEL[j.statut])}</span>`,
  ]);

  /* Risques */
  const lignesRisques = d.risques.map((r) => [
    esc(r.evenement),
    esc(NIVEAU_LABEL[r.niveau] ?? r.niveau),
    String(r.score),
    esc(statutRisque(r.statut)),
    esc(r.responsableNom ?? "—"),
  ]);

  /* Décisions */
  const lignesDecisions = d.decisions.map((x) => {
    const proba =
      x.probabiliteAvant !== null && x.probabiliteApres !== null
        ? `${pct(x.probabiliteAvant)} → ${pct(x.probabiliteApres)}`
        : "—";
    return [
      esc(formatDate(x.dateDecision)),
      esc(x.titreCarte),
      `${x.ancienneDuree} → ${x.nouvelleDuree} j`,
      esc(proba),
      esc(`${formatDateShort(x.fin80Avant)} → ${formatDateShort(x.fin80Apres)}`),
      esc(x.auteurNom ?? "—"),
    ];
  });

  /* Charte */
  const c = d.charte;
  const charteHtml = c
    ? `<div class="charte">
        <p><b>Objectif :</b> ${texte(c.objectif)}</p>
        <p><b>Problème :</b> ${texte(c.probleme)}</p>
        <p><b>Périmètre inclus :</b> ${texte(c.perimetreInclus)}</p>
        <p><b>Périmètre exclu :</b> ${texte(c.perimetreExclus)}</p>
        <p><b>Indicateurs de réussite :</b> ${texte(c.indicateurs)}</p>
        <p><b>Période :</b> du ${esc(formatDate(c.dateDebut))} au ${esc(formatDate(c.echeance))}</p>
        <p><b>Méthode recommandée :</b> ${c.methodeRecommandee ? esc(METHODE_LABEL[c.methodeRecommandee]) : "—"}${c.justificationMethode ? ` — ${esc(c.justificationMethode)}` : ""}</p>
      </div>`
    : `<p class="vide">La charte du projet n'est pas encore renseignée.</p>`;

  const equipe = d.membres.length > 0
    ? `<p>${d.membres.map((m) => `${esc(m.nom)} (${esc(ROLE_LABEL[m.role] ?? m.role)})`).join(" · ")}</p>`
    : `<p class="vide">Aucun membre.</p>`;

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${esc(titre)} — ${esc(d.nomProjet)}</title>
<style>${CSS}</style>
</head>
<body>
  <span class="badge">${esc(titre)}</span>
  <h1>${esc(d.nomProjet)}</h1>
  <p class="sous-titre">Édité le ${esc(formatDate(todayISO()))} · Généré par Nadhem</p>

  ${kpis}

  <h2>Constats</h2>
  ${constatsHtml}

  ${previsionHtml}

  <h2>Tâches : prévu et réel</h2>
  ${tableau(["Tâche", "Durée", "Début prévu", "Fin prévue", "Fin réelle", "Écart"], lignesTaches, "Aucune tâche planifiée.")}

  <h2>Jalons</h2>
  ${tableau(["Jalon", "Date cible", "Atteint le", "Statut"], lignesJalons, "Aucun jalon défini.")}

  <h2>Risques</h2>
  ${tableau(["Risque", "Niveau", "Score", "Statut", "Responsable"], lignesRisques, "Aucun risque enregistré.")}

  <h2>Décisions prises avec Decision Lab</h2>
  ${tableau(["Date", "Tâche", "Durée", "Chances de finir à temps", "Date à 80 %", "Par"], lignesDecisions, "Aucune décision appliquée.")}

  <h2>Charte du projet</h2>
  ${charteHtml}

  <h2>Équipe</h2>
  ${equipe}

  <p class="pied">Rapport généré automatiquement par Nadhem à partir des données du projet. Les effets des décisions sont des prévisions au moment du choix, pas des résultats mesurés.</p>
</body>
</html>`;
}
