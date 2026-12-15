import { useRef } from "react";
import { Sparkles } from "lucide-react";
import type { Methode } from "@/api/types";
import { gsap, useGSAP } from "@/lib/gsap";
import { METHODE_LABEL, METHODE_TAGLINE } from "@/lib/labels";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { RevealText } from "@/components/fx/RevealText";

interface MethodeResultProps {
  methode: Methode;
  justification: string;
  /** Présents juste après le questionnaire (non conservés par la charte). */
  votes?: { agile: number; planifiee: number; mixte: number };
}

/** Résultat mis en scène : méthode révélée, justification, puis votes en barres animées. */
export function MethodeResult({ methode, justification, votes }: MethodeResultProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const total = votes ? votes.agile + votes.planifiee + votes.mixte : 0;
  const rows = votes
    ? [
        { label: "Agile", value: votes.agile, cls: "bg-accent" },
        { label: "Planifiée", value: votes.planifiee, cls: "bg-primary" },
        { label: "Mixte", value: votes.mixte, cls: "bg-brand-secondary" },
      ]
    : [];

  useGSAP(
    () => {
      if (!ref.current) return;
      const bars = ref.current.querySelectorAll<HTMLElement>("[data-bar]");
      if (reduced) return;
      gsap.from(ref.current, { opacity: 0, y: 20, duration: 0.6 });
      gsap.from(bars, { scaleX: 0, transformOrigin: "0% 50%", duration: 1, ease: "expo.out", stagger: 0.12, delay: 0.5 });
      ref.current.querySelectorAll<HTMLElement>("[data-count]").forEach((el, i) => {
        const target = Number(el.dataset.count);
        const o = { v: 0 };
        gsap.to(o, { v: target, duration: 0.9, delay: 0.5 + i * 0.12, ease: "power2.out", onUpdate: () => (el.textContent = String(Math.round(o.v))) });
      });
    },
    { scope: ref, dependencies: [methode, justification, total, reduced] },
  );

  return (
    <div ref={ref} className="fabric-fallback relative overflow-hidden rounded-xl border p-6 shadow-md sm:p-10" aria-live="polite">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        <Sparkles aria-hidden className="h-4 w-4 text-primary" /> Méthode recommandée
      </p>
      <RevealText key={methode} as="h3" className="mt-3 text-display-xl text-primary">
        {METHODE_LABEL[methode]}
      </RevealText>
      <p className="mt-2 text-lg font-medium text-foreground">{METHODE_TAGLINE[methode]}</p>
      <p className="mt-4 max-w-2xl text-muted-foreground">{justification}</p>

      {votes && (
        <div className="mt-8 max-w-xl space-y-3">
          <p className="text-sm font-semibold">Répartition des réponses</p>
          <ul className="space-y-2.5">
            {rows.map((r) => (
              <li key={r.label} className="grid grid-cols-[88px_1fr_auto] items-center gap-3 text-sm">
                <span className="font-medium">{r.label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-card/70">
                  <span data-bar className={`block h-full rounded-full ${r.cls}`} style={{ width: `${total ? (r.value / total) * 100 : 0}%` }} />
                </span>
                <span className="tabular w-16 text-right text-muted-foreground">
                  <span data-count={r.value}>{r.value}</span> vote{r.value > 1 ? "s" : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
