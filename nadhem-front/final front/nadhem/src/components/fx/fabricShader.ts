/**
 * Shaders du fond tissu (WebGL brut, sans dépendance) : plis de soie obtenus par déformation de domaine
 * (bruit fractal), palette lue depuis les tokens, teinte et agitation pilotées par la santé du projet.
 */

export const FABRIC_VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/** `octaves` : 3 (léger) à 5 (riche). */
export function fabricFragment(octaves: number): string {
  return `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define OCT ${octaves}

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uBase;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uTint;
uniform float uAgit;
uniform float uTintAmt;
uniform float uDark;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < OCT; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 m = vec2(uMouse.x * aspect, uMouse.y);

  float t = uTime * (0.045 + 0.2 * uAgit);

  // La souris « pousse » le tissu autour d'elle
  float d = distance(p, m);
  float push = exp(-d * d * 8.0) * (0.3 + 0.5 * uAgit);

  // Déformation de domaine : plis de soie
  vec2 q = vec2(fbm(p * 1.5 + vec2(0.0, t)), fbm(p * 1.5 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(p * 2.1 + q * (1.3 + 1.7 * uAgit) + vec2(1.7, 9.2) + t * 0.7),
    fbm(p * 2.1 + q * 1.8 + vec2(8.3, 2.8) - t * 0.6)
  );
  float f = fbm(p * 1.7 + r * (1.1 + 1.9 * uAgit) + push * vec2(0.6, -0.4));

  float fold = smoothstep(0.30, 0.85, f);
  float ridge = pow(1.0 - abs(2.0 * f - 1.0), 3.2 - 1.3 * uAgit);

  vec3 col = mix(uBase, uA, smoothstep(0.15, 0.7, f));
  col = mix(col, uB, fold * 0.55);
  float cAmt = mix(0.16, 0.34, uDark) * (0.6 + 0.8 * uAgit);
  col = mix(col, uC, ridge * cAmt);

  // Teinte de santé (teal / orange / rouge), surtout dans les plis
  vec3 tint = uTint * mix(1.0, 0.8, uDark);
  col = mix(col, tint, clamp(uTintAmt * (0.14 + 0.34 * ridge + 0.1 * push) * (0.6 + 0.6 * uAgit), 0.0, 1.0));

  // Éclat de soie près de la souris
  col += (uDark > 0.5 ? 0.05 : 0.035) * push;

  // Vignette douce pour garder le contenu lisible
  float vig = smoothstep(1.25, 0.25, distance(uv, vec2(0.5)));
  col = mix(uBase, col, 0.78 + 0.22 * vig);

  gl_FragColor = vec4(col, 1.0);
}
`;
}
