import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { LogoReveal } from "./LogoReveal";

const SEEN_KEY = "nadhem-splash-seen";
const MIN_DURATION = 1400; // ms

function alreadySeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

/**
 * Écran de chargement initial (une fois par session) : apparition du logo, attente des polices,
 * puis l'écran se retire vers le haut comme un rideau. Décoratif : masqué aux lecteurs d'écran.
 */
export function Splash() {
  const [visible, setVisible] = useState(() => !alreadySeen());
  const [revealed, setRevealed] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setMinElapsed(true), reduced ? 300 : MIN_DURATION);
    void document.fonts.ready.then(() => setFontsReady(true));
    return () => window.clearTimeout(t);
  }, [visible, reduced]);

  const ready = revealed && fontsReady && minElapsed;

  useGSAP(
    () => {
      if (!ready || !overlay.current) return;
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* sans stockage : le splash réapparaîtra au prochain chargement */
      }
      const done = () => setVisible(false);
      if (reduced) {
        gsap.to(overlay.current, { opacity: 0, duration: 0.25, onComplete: done });
        return;
      }
      const tl = gsap.timeline({ onComplete: done });
      const mark = overlay.current.querySelector("svg");
      if (mark) tl.to(mark, { scale: 0.92, opacity: 0, duration: 0.45, ease: "power2.in" });
      tl.to(overlay.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.75, ease: "expo.inOut" }, mark ? "-=0.15" : 0);
    },
    { dependencies: [ready, reduced], scope: overlay },
  );

  if (!visible) return null;
  return (
    <div
      ref={overlay}
      aria-hidden
      className="fabric-fallback fixed inset-0 z-[90] grid place-items-center"
      style={{ clipPath: "inset(0% 0% 0% 0%)", pointerEvents: ready ? "none" : "auto" }}
    >
      <LogoReveal variant="mark" decorative className="h-44 w-44 text-primary" delay={0.15} onRevealed={() => setRevealed(true)} />
    </div>
  );
}
