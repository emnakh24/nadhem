// Génère les échelles 50→950 en interpolant dans l'espace OKLab entre des ancres de marque.
// Usage : node scripts/generate-palette.mjs  → imprime les variables CSS (canaux "R G B").
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgb2hex = (c) => "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const delin = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
function toOklab([r, g, b]) {
  [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(delin);
}
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
function scale(anchors) {
  const pts = Object.entries(anchors).map(([k, h]) => [Number(k), toOklab(hex2rgb(h))]).sort((a, b) => a[0] - b[0]);
  return Object.fromEntries(STEPS.map((s) => {
    if (anchors[s]) return [s, anchors[s].toUpperCase()];
    const i = pts.findIndex(([k]) => k > s);
    const [k0, c0] = pts[i - 1], [k1, c1] = pts[i];
    const t = (s - k0) / (k1 - k0);
    return [s, rgb2hex(fromOklab(c0.map((v, j) => v + (c1[j] - v) * t)))];
  }));
}
export const SCALES = {
  // Toutes les ancres sont les couleurs exactes de la marque.
  plum: scale({ 50: "#FDF9FC", 100: "#F5DFEE", 500: "#A85C98", 700: "#7E3274", 950: "#1A0A17" }),
  teal: scale({ 50: "#F0FDFA", 100: "#CCFBF1", 600: "#0D9488", 700: "#0F766E", 950: "#04211F" }),
};
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [name, s] of Object.entries(SCALES)) {
    for (const [k, h] of Object.entries(s)) console.log(`  --${name}-${k}: ${hex2rgb(h).map((v) => Math.round(v * 255)).join(" ")}; /* ${h} */`);
  }
}
