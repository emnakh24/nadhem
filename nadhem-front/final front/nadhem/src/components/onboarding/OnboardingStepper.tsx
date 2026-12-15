import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export type DemarrageEtape = "cadrage" | "methode" | "pret";

const STEPS: { id: DemarrageEtape; title: string; hint: string }[] = [
  { id: "cadrage", title: "Cadrage SMART", hint: "Problème, objectif, moyens, dates" },
  { id: "methode", title: "Méthode", hint: "5 questions, 1 recommandation" },
  { id: "pret", title: "C'est parti", hint: "Vérifier et commencer" },
];

/** Progression du démarrage. Les étapes passées sont cliquables pour revenir en arrière. */
export function OnboardingStepper({ current, onGo, canGoTo }: { current: DemarrageEtape; onGo: (e: DemarrageEtape) => void; canGoTo: (e: DemarrageEtape) => boolean }) {
  const index = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Étapes du démarrage">
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => {
          const done = i < index;
          const active = i === index;
          const enabled = canGoTo(s.id);
          return (
            <li key={s.id}>
              <button
                type="button"
                disabled={!enabled || active}
                onClick={() => onGo(s.id)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-colors duration-fast",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "border-primary bg-primary/10" : "bg-card",
                  enabled && !active && "hover:border-brand-secondary/60",
                  !enabled && !active && "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold",
                    done ? "bg-sante-vert text-sante-foreground" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check aria-label="terminée" className="h-4 w-4" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{s.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{s.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
