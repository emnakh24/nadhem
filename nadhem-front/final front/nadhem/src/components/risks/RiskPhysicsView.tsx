import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Info, Pencil, RotateCcw, Vibrate } from "lucide-react";
import type { Risque } from "@/api/types";
import { usePauseFabric } from "@/hooks/useFabric";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ECHELLE_LABEL } from "@/lib/labels";
import { useUiStore } from "@/store/ui";
import { cn } from "@/lib/cn";
import { NiveauBadge } from "@/components/domain/badges";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NIVEAUX, hasWebGL, readScenePalette } from "./physics";
import { ZONE_CLASS, ZONE_LABEL } from "./zones";

// three, drei et Rapier ne sont téléchargés qu'à l'ouverture de cet onglet
const RiskPhysicsCanvas = lazy(() => import("./RiskPhysicsCanvas"));

function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return visible;
}

/**
 * « Vue physique » : chaque risque est une bille dont la taille et le poids suivent le score ; elle tombe dans le bac
 * du niveau calculé par le serveur. C'est un bonus : la matrice et la liste portent exactement les mêmes informations,
 * et la liste ci-dessous permet de tout sélectionner au clavier.
 */
export function RiskPhysicsView({ risques, onEdit }: { risques: Risque[]; onEdit?: (r: Risque) => void }) {
  const reduced = useReducedMotion();
  const theme = useUiStore((s) => s.resolvedTheme);
  const visible = useDocumentVisible();
  const [optIn, setOptIn] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [replay, setReplay] = useState(0);
  const webgl = useMemo(hasWebGL, []);
  const palette = useMemo(readScenePalette, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const running = webgl && (!reduced || optIn);
  usePauseFabric(running); // un seul contexte WebGL à la fois : le tissu se met en repos

  const sorted = useMemo(() => [...risques].sort((a, b) => b.score - a.score || a.id - b.id), [risques]);
  const selected = sorted.find((r) => r.id === selectedId) ?? null;
  const signature = sorted.map((r) => r.id).join(",");
  const counts = NIVEAUX.map((n) => ({ niveau: n, total: risques.filter((r) => r.niveau === n).length }));

  if (!webgl) return <Alert tone="info" title="Vue physique indisponible">Ton navigateur ne permet pas l'affichage 3D. La matrice et la liste contiennent les mêmes informations.</Alert>;

  return (
    <div className="space-y-5">
      {reduced && !optIn && (
        <Alert tone="info" title="Animations réduites">
          La scène physique est désactivée car tu as demandé de réduire les animations. La matrice et la liste ont les mêmes informations.
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={() => setOptIn(true)}>
              Lancer la scène quand même
            </Button>
          </div>
        </Alert>
      )}

      {running && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info aria-hidden className="h-4 w-4" /> Taille et poids des billes suivent le score. Clique une bille, ou secoue.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShakeTick((n) => n + 1)}>
                <Vibrate aria-hidden /> Secouer
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setReplay((n) => n + 1)}>
                <RotateCcw aria-hidden /> Rejouer la chute
              </Button>
            </div>
          </div>

          <div
            role="img"
            aria-label={`Scène physique : ${risques.length} risques répartis en ${counts.map((c) => `${c.total} en ${ZONE_LABEL[c.niveau]}`).join(", ")}. Équivalent détaillé dans la liste ci-dessous.`}
            className="relative mx-auto aspect-[3/2] w-full max-w-[52rem] overflow-hidden rounded-xl border bg-card shadow-sm"
          >
            <div aria-hidden className="absolute inset-0 grid grid-cols-3 px-[1.6%]">
              {counts.map((c) => (
                <div key={c.niveau} className={cn("flex items-start justify-center border-x border-card pt-2", ZONE_CLASS[c.niveau])}>
                  <span className="rounded-full bg-card/80 px-2.5 py-0.5 text-xs font-semibold capitalize">
                    {ZONE_LABEL[c.niveau]} · <span className="tabular">{c.total}</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="absolute inset-0">
              <Suspense fallback={<Skeleton className="h-full w-full rounded-none" />}>
                <RiskPhysicsCanvas key={`${signature}-${replay}`} risques={sorted} selectedId={selectedId} onPick={setSelectedId} shakeTick={shakeTick} visible={visible} palette={palette} />
              </Suspense>
            </div>
          </div>
        </>
      )}

      {selected && (
        <section aria-live="polite" aria-label="Risque sélectionné" className="space-y-2 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{selected.evenement}</p>
            <div className="flex items-center gap-2">
              <NiveauBadge niveau={selected.niveau} />
              {onEdit && (
                <Button variant="outline" size="sm" onClick={() => onEdit(selected)}>
                  <Pencil aria-hidden /> Modifier
                </Button>
              )}
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Probabilité {ECHELLE_LABEL[selected.probabilite as 1 | 2 | 3].toLowerCase()} × impact {ECHELLE_LABEL[selected.impact as 1 | 2 | 3].toLowerCase()} = score <span className="tabular font-semibold text-foreground">{selected.score}</span>
            {selected.responsableNom ? ` · suivi par ${selected.responsableNom}` : ""}
          </p>
          <p className="text-sm">
            <span className="text-muted-foreground">Cause :</span> {selected.cause} <span className="text-muted-foreground">· Effet :</span> {selected.effet}
          </p>
        </section>
      )}

      <section aria-labelledby="phys-liste" className="space-y-2">
        <h3 id="phys-liste" className="text-sm font-semibold">
          Risques de la scène <span className="tabular font-normal text-muted-foreground">({risques.length})</span>
        </h3>
        <ul className="flex flex-wrap gap-2">
          {sorted.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={r.id === selectedId}
                onClick={() => setSelectedId(r.id === selectedId ? null : r.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm transition-colors duration-fast hover:bg-muted",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  r.id === selectedId && "border-primary bg-primary/10 font-medium",
                )}
              >
                <span className="max-w-[16rem] truncate">{r.evenement}</span>
                <NiveauBadge niveau={r.niveau} size="sm" />
                <span className="tabular text-xs text-muted-foreground">{r.score}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default RiskPhysicsView;
