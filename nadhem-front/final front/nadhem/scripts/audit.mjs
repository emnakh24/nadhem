// Audit statique : accessibilité, mouvement, typage, chargement. Complète `npm run check:contrast` et `npm run typecheck`.
// Usage : node scripts/audit.mjs   (code de sortie 1 si une règle bloquante échoue ; les « à relire » sont informatifs)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("../src/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(name)) files.push(p);
  }
})(ROOT);
const rel = (p) => relative(ROOT, p).replace(/\\/g, "/");
const src = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const line = (text, idx) => text.slice(0, idx).split("\n").length;

const blocking = [];
const review = [];
const push = (list, rule, f, text, idx, extra = "") => list.push(`${rule} — ${rel(f)}:${line(text, idx)} ${extra}`.trim());

for (const [f, t] of src) {
  if (!/\.tsx?$/.test(f)) continue;
  const isMock = rel(f).startsWith("mocks/");

  // 1. Boutons icône sans nom accessible
  for (const m of t.matchAll(/<Button\b[^>]*\bsize="icon(?:-sm)?"[^>]*>/g)) if (!/aria-label|aria-labelledby/.test(m[0])) push(blocking, "Bouton icône sans aria-label", f, t, m.index);
  // 2. Images sans alt
  for (const m of t.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) push(blocking, "<img> sans alt", f, t, m.index);
  // 3. Éléments non interactifs cliquables
  for (const m of t.matchAll(/<(div|span|li|p|section)\b[^>]*\bonClick=/g)) if (!/role=/.test(m[0])) push(blocking, "Élément non interactif avec onClick et sans role", f, t, m.index);
  // 4. Couleurs figées
  // Exceptions justifiées : la poignée du Switch est blanche dans les deux thèmes (l'état est aussi porté par la position et aria-checked)
  if (!isMock && !/components\/ui\/switch\.tsx$/.test(rel(f))) for (const m of t.matchAll(/\b(?:text|bg|border)-(?:white|black)\b/g)) push(blocking, "Couleur figée (utiliser les tokens)", f, t, m.index, m[0]);
  // Exceptions : tracés du logo, et <meta name="theme-color"> qui exige une valeur littérale (store/ui.ts)
  if (!isMock && !/logo-paths|brand\/Logo|store\/ui\.ts$/.test(rel(f))) for (const m of t.matchAll(/["'`]#[0-9a-fA-F]{6}\b/g)) push(review, "Couleur hexadécimale en dur", f, t, m.index, m[0]);
  // 5. Typage
  for (const m of t.matchAll(/:\s*any\b|\bas any\b|@ts-ignore|@ts-nocheck/g)) push(blocking, "Typage laxiste", f, t, m.index, m[0]);
  // 6. Liens externes
  for (const m of t.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel=/.test(m[0])) push(blocking, "target=_blank sans rel", f, t, m.index);
  // 7. Focus : outline-none sans indicateur de remplacement (anneau, fond de survol clavier) dans les 6 lignes voisines.
  // Les conteneurs non interactifs (contenu de popover) sont exemptés.
  if (!/components\/ui\/popover\.tsx$/.test(rel(f))) {
    const lines = t.split("\n");
    lines.forEach((l, i) => {
      if (!/\boutline-none\b/.test(l)) return;
      const win = lines.slice(Math.max(0, i - 3), i + 4).join("\n");
      if (!/focus-visible:ring|focus:ring|focus:bg-|focus-visible:outline|focus-visible:bg-/.test(win)) review.push(`outline-none sans indicateur de focus — ${rel(f)}:${i + 1}`);
    });
  }
  // 8. Mouvement : GSAP sans prise en compte de reduced-motion
  if (/from "@\/lib\/gsap"/.test(t) && /gsap\.(from|to|fromTo|timeline|set)\(|ScrollTrigger\.create|SplitText\.create/.test(t) && !/useReducedMotion|prefersReducedMotion|prefers-reduced-motion/.test(t) && !rel(f).startsWith("lib/")) push(review, "GSAP sans test reduced-motion visible", f, t, 0);
  // 9. 3D : import statique hors fichiers chargés à la demande
  if (/from "(three|@react-three\/(fiber|drei|rapier))"/.test(t) && !/RiskPhysicsCanvas/.test(f)) push(blocking, "Import 3D statique hors chunk à la demande", f, t, 0);
  if (/RiskPhysicsCanvas/.test(t) && /^import .*RiskPhysicsCanvas/m.test(t)) push(blocking, "RiskPhysicsCanvas importé statiquement (doit être lazy)", f, t, 0);
}

// 10. CSS : reduced-motion présent
const css = [...src].filter(([f]) => f.endsWith("globals.css")).map(([, t]) => t).join("");
if (!/prefers-reduced-motion:\s*reduce/.test(css)) blocking.push("globals.css : règle prefers-reduced-motion absente");

const out = (title, list) => {
  console.log(`\n${title} (${list.length})`);
  for (const l of list) console.log("  ✗", l);
};
console.log(`Fichiers analysés : ${files.length}`);
out("Bloquant", blocking);
out("À relire (informatif)", review);
if (blocking.length === 0) console.log("\n✓ Aucune règle bloquante en échec.");
process.exit(blocking.length ? 1 : 0);
