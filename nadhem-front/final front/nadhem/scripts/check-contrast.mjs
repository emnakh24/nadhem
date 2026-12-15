// Vérifie les couples texte/fond (WCAG AA) dans les deux thèmes à partir de src/styles/tokens.css.
// Usage : node scripts/check-contrast.mjs   (code de sortie 1 si un couple échoue)
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const block = (sel) => css.match(new RegExp(`${sel.replace(".", "\\.")}\\s*\\{([\\s\\S]*?)\\n\\}`))[1];
const parse = (body) => Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const root = parse(block(":root"));
const themes = { clair: root, sombre: { ...root, ...parse(block(".dark")) } };
const resolve = (t, v) => { const m = v.match(/^var\(--([\w-]+)\)$/); return m ? resolve(t, t[m[1]]) : v.split(/\s+/).map(Number); };
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// [texte, fond, seuil] — 4.5 = texte normal, 3 = grands textes / éléments d'interface
const PAIRS = [
  ["foreground", "background", 4.5], ["foreground", "surface", 4.5], ["card-foreground", "card", 4.5],
  ["popover-foreground", "popover", 4.5], ["surface-foreground", "surface", 4.5],
  ["muted-foreground", "background", 4.5], ["muted-foreground", "muted", 4.5], ["muted-foreground", "card", 4.5], ["muted-foreground", "surface", 4.5],
  ["primary", "background", 4.5], ["primary", "card", 4.5], ["primary", "surface", 4.5],
  ["primary-foreground", "primary", 4.5], ["primary-foreground", "primary-hover", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["accent-foreground", "accent", 4.5], ["accent-strong-foreground", "accent-strong", 4.5],
  ["destructive-foreground", "destructive", 4.5], ["destructive", "background", 4.5],
  ["success-foreground", "success", 4.5], ["warning-foreground", "warning", 4.5],
  ["sante-foreground", "sante-vert", 4.5], ["sante-foreground", "sante-orange", 4.5], ["sante-foreground", "sante-rouge", 4.5],
  ["sante-vert", "sante-vert-soft", 4.5], ["sante-orange", "sante-orange-soft", 4.5], ["sante-rouge", "sante-rouge-soft", 4.5],
  ["sante-vert", "card", 3], ["sante-orange", "card", 3], ["sante-rouge", "card", 3],
  ["brand-secondary", "background", 3], ["ring", "background", 3], ["border", "background", 1.2],
];
let fail = 0;
for (const [name, t] of Object.entries(themes)) {
  console.log(`\n— Thème ${name}`);
  for (const [fg, bg, min] of PAIRS) {
    const r = ratio(resolve(t, t[fg]), resolve(t, t[bg]));
    const ok = r >= min; if (!ok) fail++;
    console.log(`${ok ? "✓" : "✗"} ${fg.padEnd(26)} sur ${bg.padEnd(18)} ${r.toFixed(2).padStart(5)}:1  (min ${min})`);
  }
}
console.log(fail ? `\n${fail} couple(s) sous le seuil.` : "\nTous les couples atteignent AA.");
process.exit(fail ? 1 : 0);
