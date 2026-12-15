import type { CouleurSante } from "@/api/types";
import { SanteDial } from "@/components/sante/SanteDial";
import { SANTE_META } from "@/components/domain/badges";
import { ScrollReveal } from "@/components/fx/ScrollReveal";
import { cn } from "@/lib/cn";

const STATES: { value: CouleurSante; pourcent: number; text: string }[] = [
  { value: "VERT", pourcent: 6, text: "Le projet avance au rythme prévu. Le tissu se calme et se teinte de teal." },
  { value: "ORANGE", pourcent: 18, text: "Des retards s'accumulent. Le tissu s'agite et se réchauffe." },
  { value: "ROUGE", pourcent: 33, text: "Retard important ou risques forts : le tissu devient nerveux et rougeoie." },
];

const TONE: Record<CouleurSante, string> = {
  VERT: "border-sante-vert bg-sante-vert text-sante-foreground",
  ORANGE: "border-sante-orange bg-sante-orange text-sante-foreground",
  ROUGE: "border-sante-rouge bg-sante-rouge text-sante-foreground",
};

/** Démonstration interactive : le fond de la page réagit au choix de santé (même mécanique que dans l'application). */
export function HealthDemo({ value, onChange }: { value: CouleurSante | null; onChange: (v: CouleurSante) => void }) {
  const current = STATES.find((s) => s.value === value) ?? STATES[0]!;
  return (
    <section id="sante" tabIndex={-1} aria-labelledby="sante-demo-titre" className="mx-auto max-w-6xl px-5 py-28 focus:outline-none sm:px-8">
      <ScrollReveal className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,24rem)]">
        <div className="space-y-6">
          <p data-reveal className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-secondary">Santé du projet</p>
          <h2 data-reveal id="sante-demo-titre" className="text-display-lg">
            Le fond de l'application respire avec ton projet
          </h2>
          <p data-reveal className="max-w-xl text-lg text-muted-foreground">
            Retard cumulé et risques forts se résument en une couleur, calculée par le serveur. Dans chaque espace, l'ambiance visuelle la reflète : essaie ci-contre, regarde le tissu derrière cette page.
          </p>
          <div data-reveal role="radiogroup" aria-label="État de santé à simuler" className="flex flex-wrap gap-2">
            {STATES.map((s) => {
              const selected = s.value === value;
              return (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange(s.value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition-[background-color,color,transform] duration-fast active:scale-95",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    selected ? TONE[s.value] : "bg-card text-foreground hover:bg-muted",
                  )}
                >
                  {SANTE_META[s.value].label}
                </button>
              );
            })}
          </div>
          <p data-reveal aria-live="polite" className="min-h-[3rem] max-w-xl text-muted-foreground">
            {value ? current.text : "Choisis un état pour voir le fond réagir."}
          </p>
        </div>

        <div data-reveal className="surface-glass rounded-2xl border p-6 shadow-lg">
          <SanteDial pourcent={current.pourcent} couleur={current.value} />
          <p className="-mt-1 text-center text-sm text-muted-foreground">Exemple : {current.pourcent} % de retard cumulé</p>
        </div>
      </ScrollReveal>
    </section>
  );
}
