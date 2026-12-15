import { useEffect, useRef, useState } from "react";
import type { CouleurSante } from "@/api/types";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useUiStore } from "@/store/ui";
import { cn } from "@/lib/cn";
import { FABRIC_VERTEX, fabricFragment } from "./fabricShader";

/**
 * hero  : landing, plein effet.
 * calm  : écrans de l'application, discret.
 * faint : écrans de travail denses (Kanban, Gantt) : très discret, basse résolution, cadence réduite.
 */
export type FabricVariant = "hero" | "calm" | "faint";

const VARIANT = {
  hero: { opacity: 1, scale: 1, fps: 60, mouse: true },
  calm: { opacity: 0.6, scale: 0.7, fps: 30, mouse: true },
  faint: { opacity: 0.38, scale: 0.5, fps: 20, mouse: false },
} as const satisfies Record<FabricVariant, { opacity: number; scale: number; fps: number; mouse: boolean }>;

/** Humeur : agitation du tissu et teinte, interpolées en douceur. Teintes tirées de la charte (teal / orange / rouge). */
const MOOD = {
  NEUTRE: { agit: 0.3, tint: 0, rgb: [0.5, 0.2, 0.45] },
  VERT: { agit: 0.18, tint: 1, rgb: [0.05, 0.58, 0.53] }, // #0D9488
  ORANGE: { agit: 0.6, tint: 1, rgb: [0.92, 0.48, 0.15] },
  ROUGE: { agit: 1, tint: 1, rgb: [0.84, 0.22, 0.38] },
} as const;

type Rgb = readonly [number, number, number];

function readToken(name: string, fallback: Rgb): Rgb {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
  const n = raw.match(/[\d.]+/g)?.map(Number);
  return n && n.length >= 3 ? [n[0]! / 255, n[1]! / 255, n[2]! / 255] : fallback;
}

function readPalette() {
  return {
    base: readToken("--fabric-base", [0.99, 0.98, 0.99]),
    a: readToken("--fabric-a", [0.96, 0.87, 0.93]),
    b: readToken("--fabric-b", [0.8, 0.55, 0.72]),
    c: readToken("--fabric-c", [0.49, 0.2, 0.45]),
  };
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("[fabric] shader :", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function link(gl: WebGLRenderingContext, octaves: number): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, FABRIC_VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fabricFragment(octaves));
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("[fabric] programme :", gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

interface FabricBackgroundProps {
  variant?: FabricVariant;
  /** Santé du projet ; null = ambiance neutre (landing, liste des espaces). */
  sante?: CouleurSante | null;
  className?: string;
}

/**
 * Fond tissu plein écran. Un dégradé CSS (`fabric-fallback`) est toujours dessiné dessous : il reste seul
 * en reduced-motion, sans WebGL, ou quand une scène 3D réclame le contexte. Un seul contexte WebGL à la fois :
 * il est explicitement libéré au démontage. Rendu en pause quand l'onglet est caché.
 */
export function FabricBackground({ variant = "calm", sante = null, className }: FabricBackgroundProps) {
  const reduced = useReducedMotion();
  const paused = useUiStore((s) => s.fabricPaused);
  const theme = useUiStore((s) => s.resolvedTheme);
  const hostRef = useRef<HTMLDivElement>(null);
  const [epoch, setEpoch] = useState(0); // incrémenté après une perte de contexte

  // Paramètres vivants lus par la boucle de rendu
  const mood = useRef({ agit: MOOD.NEUTRE.agit, tint: 0, r: 0.5, g: 0.2, b: 0.45 });
  const palette = useRef<ReturnType<typeof readPalette> | null>(null);
  const dark = useRef(theme === "dark" ? 1 : 0);

  // Palette : relue au changement de thème (les classes sont déjà appliquées)
  useEffect(() => {
    palette.current = readPalette();
    dark.current = theme === "dark" ? 1 : 0;
  }, [theme]);

  // Humeur : transition douce (GSAP) vers la nouvelle santé
  useEffect(() => {
    const target = MOOD[sante ?? "NEUTRE"];
    const tween = gsap.to(mood.current, {
      agit: target.agit,
      tint: target.tint,
      r: target.rgb[0],
      g: target.rgb[1],
      b: target.rgb[2],
      duration: reduced ? 0 : 1.8,
      ease: "power2.inOut",
      overwrite: true,
    });
    return () => {
      tween.kill();
    };
  }, [sante, reduced]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || reduced || paused) return;
    const cfg = VARIANT[variant];
    // Canvas créé à chaque montage : un contexte libéré (loseContext) ne peut pas être réutilisé, notamment avec StrictMode
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full transition-opacity duration-slower ease-out";
    canvas.style.opacity = "0";
    host.appendChild(canvas);
    const dispose = () => {
      host.removeChild(canvas);
    };
    const low = window.matchMedia("(max-width: 767px)").matches || (navigator.hardwareConcurrency ?? 8) <= 2;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) {
      dispose();
      return;
    }
    const program = link(gl, low ? 3 : 5);
    if (!program) {
      dispose();
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // un seul grand triangle
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const loc = { res: u("uRes"), time: u("uTime"), mouse: u("uMouse"), base: u("uBase"), a: u("uA"), b: u("uB"), c: u("uC"), tint: u("uTint"), agit: u("uAgit"), tintAmt: u("uTintAmt"), dark: u("uDark") };

    const dprCap = low ? 1 : 1.5;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * cfg.scale;
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const target = { x: 0.5, y: 0.5 };
    const smooth = { x: 0.5, y: 0.5 };
    const onMove = (e: PointerEvent) => {
      target.x = e.clientX / window.innerWidth;
      target.y = 1 - e.clientY / window.innerHeight;
    };
    if (cfg.mouse) window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let last = performance.now();
    let elapsed = Math.random() * 40; // ne démarre pas toujours sur le même pli
    let first = true;
    const frameGap = 1000 / cfg.fps;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = now - last;
      if (dt < frameGap - 1) return;
      last = now;
      elapsed += Math.min(dt, 100) / 1000;
      smooth.x += (target.x - smooth.x) * 0.06;
      smooth.y += (target.y - smooth.y) * 0.06;
      const p = palette.current ?? (palette.current = readPalette());
      const m = mood.current;
      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, elapsed);
      gl.uniform2f(loc.mouse, smooth.x, smooth.y);
      gl.uniform3f(loc.base, ...p.base);
      gl.uniform3f(loc.a, ...p.a);
      gl.uniform3f(loc.b, ...p.b);
      gl.uniform3f(loc.c, ...p.c);
      gl.uniform3f(loc.tint, m.r, m.g, m.b);
      gl.uniform1f(loc.agit, m.agit);
      gl.uniform1f(loc.tintAmt, m.tint);
      gl.uniform1f(loc.dark, dark.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (first) {
        first = false;
        canvas.style.opacity = String(cfg.opacity);
      }
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(render);
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    document.addEventListener("visibilitychange", onVisibility);
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      canvas.style.opacity = "0";
    };
    const onRestored = () => setEpoch((n) => n + 1);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    if (!document.hidden) start();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // libère le contexte : un seul à la fois
      dispose();
    };
  }, [variant, reduced, paused, epoch]);

  return <div ref={hostRef} aria-hidden className={cn("fabric-fallback pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)} />;
}

export default FabricBackground;
