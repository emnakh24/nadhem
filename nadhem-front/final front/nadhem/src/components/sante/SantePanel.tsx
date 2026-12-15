import { AlertTriangle, CalendarClock, ShieldAlert } from "lucide-react";
import type { Sante } from "@/api/types";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { CountUp } from "@/components/fx/CountUp";
import { SANTE_META, SanteBadge } from "@/components/domain/badges";
import { SanteDial } from "./SanteDial";

const TONE: Record<Sante["couleur"], string> = {
  VERT: "from-sante-vert-soft",
  ORANGE: "from-sante-orange-soft",
  ROUGE: "from-sante-rouge-soft",
};

const HEADLINE: Record<Sante["couleur"], string> = {
  VERT: "Le projet avance au rythme prévu.",
  ORANGE: "Quelques signaux demandent de l'attention.",
  ROUGE: "Le projet est en danger : il faut agir.",
};

function Metric({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border bg-card/80 px-4 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-display text-display-sm tabular">{children}</dd>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Santé du projet : cadran, verdict du serveur, indicateurs et règle de calcul. Rien n'est recalculé côté client. */
export function SantePanel({ sante, className }: { sante: Sante; className?: string }) {
  const meta = SANTE_META[sante.couleur];
  return (
    <section
      aria-labelledby="sante-titre"
      className={cn("overflow-hidden rounded-xl border bg-gradient-to-br to-card p-6 shadow-sm md:p-8", TONE[sante.couleur], className)}
    >
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="mx-auto w-full max-w-[22rem]">
          <SanteDial pourcent={sante.retardCumulePourcent} couleur={sante.couleur} />
          <p className="-mt-3 text-center font-display text-display-md tabular" aria-hidden>
            <CountUp value={sante.retardCumulePourcent} decimals={1} suffix="%" />
          </p>
          <p className="text-center text-sm text-muted-foreground">de retard cumulé</p>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Santé du projet</p>
            <h2 id="sante-titre" className="text-display-md">
              {meta.label}
            </h2>
            <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
              <SanteBadge couleur={sante.couleur} solid />
              <span>{HEADLINE[sante.couleur]}</span>
            </p>
          </div>

          <dl className="grid gap-3 sm:grid-cols-3">
            <Metric label="Jours de retard" hint={`sur ${sante.sommeDureesJours} j de travail prévus`}>
              <CountUp value={sante.sommeRetardsJours} suffix="j" />
            </Metric>
            <Metric label="Risques forts ouverts" hint={sante.risquesFortsOuverts >= 2 ? "Seuil critique atteint" : undefined}>
              <span className="inline-flex items-center gap-2">
                {sante.risquesFortsOuverts > 0 && <ShieldAlert aria-hidden className="h-5 w-5 text-sante-rouge" />}
                <CountUp value={sante.risquesFortsOuverts} />
              </span>
            </Metric>
            <Metric label="Tâches évaluées">
              <CountUp value={sante.tachesEvaluees.length} />
            </Metric>
          </dl>

          <div className="space-y-1.5 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong className="font-semibold text-foreground">Règle :</strong> vert sous 10 % de retard et sans risque fort ouvert ; rouge au-delà de 25 % ou à partir de 2 risques forts ouverts ; orange entre les deux.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <CalendarClock aria-hidden className="h-4 w-4 shrink-0" />
              Calculé le <time dateTime={sante.calculeLe}>{formatDate(sante.calculeLe)}</time> par le serveur.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
