import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Flame } from "lucide-react";
import type { TachePlanning } from "@/api/types";
import { formatDateShort } from "@/lib/dates";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import { workspacePath } from "@/components/layout/nav";
import { Tooltip } from "@/components/ui/tooltip";
import { BAR_H, BAR_TOP, ROW_H, buildGanttLayout, type GanttBar } from "./ganttLayout";

interface GanttChartProps {
  wsId: number;
  taches: TachePlanning[];
  debutProjet: string | null;
  finProjet: string | null;
}

const LABEL_W = 232;
const HEADER_H = 56;
const ZOOMS = [
  { id: "compact", label: "Compact", px: 20 },
  { id: "normal", label: "Normal", px: 32 },
  { id: "large", label: "Large", px: 48 },
] as const;
type ZoomId = (typeof ZOOMS)[number]["id"];

const SLACK_PATTERN = "repeating-linear-gradient(135deg, rgb(var(--primary) / 0.32) 0 3px, transparent 3px 7px)";

function BarTip({ t }: { t: TachePlanning }) {
  return (
    <div className="space-y-1.5 text-left">
      <p className="text-[0.8rem] font-semibold">{t.titre}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <dt className="opacity-70">Durée</dt>
        <dd>{t.duree} j ouvrés</dd>
        <dt className="opacity-70">Au plus tôt</dt>
        <dd className="tabular">{formatDateShort(t.debutPlusTot)} → {formatDateShort(t.finPlusTot)}</dd>
        <dt className="opacity-70">Au plus tard</dt>
        <dd className="tabular">{formatDateShort(t.debutPlusTard)} → {formatDateShort(t.finPlusTard)}</dd>
        <dt className="opacity-70">Marge</dt>
        <dd>{t.critique ? "0 j · chemin critique" : `${t.marge} j`}</dd>
        {t.dateDebutReelle && (
          <>
            <dt className="opacity-70">Réel</dt>
            <dd className="tabular">{formatDateShort(t.dateDebutReelle)} → {t.dateFinReelle ? formatDateShort(t.dateFinReelle) : "en cours"}</dd>
          </>
        )}
      </dl>
      <p className="opacity-70">Clique pour ouvrir la carte.</p>
    </div>
  );
}

function barLabel(t: TachePlanning): string {
  const parts = [
    `${t.titre}`,
    `au plus tôt du ${formatDateShort(t.debutPlusTot)} au ${formatDateShort(t.finPlusTot)}`,
    `${t.duree} jours ouvrés`,
    t.critique ? "sur le chemin critique" : `marge de ${t.marge} jours`,
  ];
  return `${parts.join(", ")}. Ouvrir la carte.`;
}

/**
 * Diagramme de Gantt : barres au plus tôt, marge hachurée, dates réelles, dépendances, chemin critique lumineux.
 * Les barres sont des boutons (clavier + lecteur d'écran) ; le tableau de la page en est l'équivalent détaillé.
 * Toutes les dates viennent du serveur.
 */
export function GanttChart({ wsId, taches, debutProjet, finProjet }: GanttChartProps) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [zoom, setZoom] = useState<ZoomId>("normal");
  const dayWidth = ZOOMS.find((z) => z.id === zoom)?.px ?? 32;
  const scrollRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => buildGanttLayout({ taches, debutProjet, finProjet }, dayWidth, new Date()), [taches, debutProjet, finProjet, dayWidth]);
  const barById = useMemo(() => new Map<number, GanttBar>((layout?.bars ?? []).map((b) => [b.tache.id, b])), [layout]);

  // Mise en scène à l'entrée : barres qui se dessinent, puis lignes de dépendance (le chemin critique en dernier)
  useGSAP(
    () => {
      const root = chartRef.current;
      if (!root || reduced) return;
      const bars = root.querySelectorAll<HTMLElement>("[data-bar]");
      const slacks = root.querySelectorAll<HTMLElement>("[data-slack],[data-reel]");
      const links = root.querySelectorAll<SVGPathElement>("[data-link]");
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(bars, { scaleX: 0, opacity: 0, transformOrigin: "left center", duration: 0.8, stagger: 0.05, clearProps: "transform,opacity" });
      tl.from(slacks, { opacity: 0, duration: 0.4, stagger: 0.03, clearProps: "opacity" }, "-=0.4");
      links.forEach((path, i) => {
        const len = path.getTotalLength();
        const critique = path.hasAttribute("data-critique");
        tl.fromTo(
          path,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: critique ? 0.7 : 0.35, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" },
          critique ? "-=0.1" : i * 0.02,
        );
      });
    },
    { scope: chartRef, dependencies: [reduced] },
  );

  // Amène « aujourd'hui » dans la fenêtre au premier affichage
  useEffect(() => {
    const el = scrollRef.current;
    if (el && layout?.todayX != null) el.scrollLeft = Math.max(0, layout.todayX - el.clientWidth / 3);
    // volontairement une seule fois
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!layout) return null;
  const bodyH = layout.bars.length * ROW_H;
  const center = (b: GanttBar) => b.row * ROW_H + BAR_TOP + BAR_H / 2;

  return (
    <section aria-labelledby="gantt-titre" className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <div>
          <h2 id="gantt-titre" className="font-display text-lg">Diagramme de Gantt</h2>
          <p className="text-sm text-muted-foreground">{taches.length} tâche{taches.length > 1 ? "s" : ""} · clique une barre pour ouvrir la carte</p>
        </div>
        <div role="group" aria-label="Échelle du diagramme" className="inline-flex rounded-lg border bg-muted/50 p-0.5">
          {ZOOMS.map((z) => (
            <button
              key={z.id}
              type="button"
              aria-pressed={zoom === z.id}
              onClick={() => setZoom(z.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                zoom === z.id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} role="region" aria-label="Diagramme de Gantt, défilement horizontal" tabIndex={0} className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <div ref={chartRef} className="relative" style={{ width: LABEL_W + layout.width }}>
          {/* En-tête : mois puis jours */}
          <div className="flex border-b bg-muted/40" style={{ height: HEADER_H }}>
            <div className="sticky left-0 z-20 flex shrink-0 items-end border-r bg-muted px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground" style={{ width: LABEL_W }}>
              Tâches
            </div>
            <div className="relative shrink-0" style={{ width: layout.width }}>
              {layout.months.map((m) => (
                <div key={m.key} className="absolute top-0 flex h-7 items-center overflow-hidden border-l px-2 text-xs font-semibold capitalize text-foreground" style={{ left: m.left, width: m.width }}>
                  <span className="truncate">{m.label}</span>
                </div>
              ))}
              <div className="absolute inset-x-0 bottom-0 flex h-7">
                {layout.days.map((d, i) => (
                  <div
                    key={i}
                    aria-current={d.today ? "date" : undefined}
                    title={format(d.date, "EEEE d MMMM", { locale: fr })}
                    className={cn(
                      "flex shrink-0 items-center justify-center text-[10px] tabular",
                      d.weekend ? "bg-muted text-muted-foreground" : "text-muted-foreground",
                      d.today && "rounded-sm bg-primary font-bold text-primary-foreground",
                    )}
                    style={{ width: dayWidth }}
                  >
                    {format(d.date, "d")}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Corps */}
          <div className="flex">
            <div className="sticky left-0 z-10 shrink-0 border-r bg-card" style={{ width: LABEL_W }}>
              {layout.bars.map((b) => (
                <div key={b.tache.id} className="flex items-center gap-2 border-b px-4 last:border-b-0" style={{ height: ROW_H }}>
                  {b.tache.critique && <Flame aria-hidden className="h-4 w-4 shrink-0 text-sante-rouge" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-medium" title={b.tache.titre}>
                    {b.tache.titre}
                  </span>
                  {b.tache.critique && <span className="sr-only">(chemin critique)</span>}
                  <span className="tabular shrink-0 text-xs text-muted-foreground">{b.tache.duree} j</span>
                </div>
              ))}
            </div>

            <div
              className="relative shrink-0"
              style={{
                width: layout.width,
                height: bodyH,
                backgroundImage: `linear-gradient(to bottom, transparent calc(100% - 1px), rgb(var(--border)) 0)`,
                backgroundSize: `100% ${ROW_H}px`,
              }}
            >
              {/* Week-ends */}
              {layout.days.map((d, i) =>
                d.weekend ? <div key={i} aria-hidden className="absolute inset-y-0 bg-muted/60" style={{ left: i * dayWidth, width: dayWidth }} /> : null,
              )}

              {/* Aujourd'hui */}
              {layout.todayX !== null && <div aria-hidden className="absolute inset-y-0 z-[1] w-0.5 bg-primary/60" style={{ left: layout.todayX - 1 }} />}

              {/* Marges, réel */}
              {layout.bars.map((b) => (
                <div key={`s-${b.tache.id}`}>
                  {b.slackWidth > 0 && !b.tache.critique && (
                    <div
                      data-slack
                      aria-hidden
                      className="absolute rounded-r-md border border-dashed border-primary/40"
                      style={{ left: b.slackLeft, width: b.slackWidth, top: b.row * ROW_H + BAR_TOP + 6, height: BAR_H - 12, backgroundImage: SLACK_PATTERN }}
                    />
                  )}
                  {b.reel && <div data-reel aria-hidden className="absolute z-[2] h-1 rounded-full bg-accent" style={{ left: b.reel.left, width: b.reel.width, top: b.row * ROW_H + BAR_TOP + BAR_H + 3 }} />}
                </div>
              ))}

              {/* Dépendances */}
              <svg aria-hidden className="pointer-events-none absolute left-0 top-0 z-[3] overflow-visible" width={layout.width} height={bodyH}>
                <defs>
                  <marker id="gantt-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M0 0 L8 4 L0 8 z" style={{ fill: "rgb(var(--muted-foreground) / 0.7)" }} />
                  </marker>
                  <marker id="gantt-arrow-crit" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M0 0 L8 4 L0 8 z" style={{ fill: "rgb(var(--sante-rouge))" }} />
                  </marker>
                </defs>
                {[...layout.links].sort((a, b) => Number(a.critique) - Number(b.critique)).map((l) => {
                  const from = barById.get(l.fromId);
                  const to = barById.get(l.toId);
                  if (!from || !to) return null;
                  const x1 = from.left + from.width;
                  const y1 = center(from);
                  const x2 = to.left - 2;
                  const y2 = center(to);
                  const k = Math.max(14, Math.min(36, Math.abs(x2 - x1) / 2));
                  return (
                    <path
                      key={`${l.fromId}-${l.toId}`}
                      data-link
                      data-critique={l.critique ? "" : undefined}
                      d={`M ${x1} ${y1} C ${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      strokeLinecap="round"
                      markerEnd={l.critique ? "url(#gantt-arrow-crit)" : "url(#gantt-arrow)"}
                      style={
                        l.critique
                          ? { stroke: "rgb(var(--sante-rouge))", strokeWidth: 2.5, filter: "drop-shadow(0 0 4px rgb(var(--sante-rouge) / 0.55))" }
                          : { stroke: "rgb(var(--muted-foreground) / 0.5)", strokeWidth: 1.5 }
                      }
                    />
                  );
                })}
              </svg>

              {/* Barres */}
              {layout.bars.map((b) => {
                const t = b.tache;
                return (
                  <Tooltip key={t.id} label={<BarTip t={t} />} side="top">
                    <button
                      type="button"
                      data-bar
                      aria-label={barLabel(t)}
                      onClick={() => navigate(`${workspacePath(wsId, "kanban")}?carte=${t.id}`)}
                      className={cn(
                        "absolute z-[4] flex items-center gap-1 overflow-hidden rounded-md px-2 text-[11px] font-semibold shadow-sm",
                        "transition-[filter,box-shadow] duration-fast hover:brightness-110 hover:shadow-md",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                        t.critique ? "bg-sante-rouge text-sante-foreground" : "bg-primary text-primary-foreground",
                      )}
                      style={{ left: b.left, width: b.width, top: b.row * ROW_H + BAR_TOP, height: BAR_H }}
                    >
                      {t.critique && b.width >= 64 && <Flame aria-hidden className="h-3.5 w-3.5 shrink-0" />}
                      {b.width >= 44 && <span className="tabular truncate">{t.duree} j</span>}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground sm:px-5" aria-label="Légende">
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-6 rounded-sm bg-primary" /> Tâche (au plus tôt)</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="flex h-3 w-6 items-center justify-center rounded-sm bg-sante-rouge text-sante-foreground"><Flame className="h-2.5 w-2.5" /></span> Chemin critique</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-6 rounded-sm border border-dashed border-primary/40" style={{ backgroundImage: SLACK_PATTERN }} /> Marge avant de retarder le projet</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-1 w-6 rounded-full bg-accent" /> Période réelle</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-0.5 bg-primary/60" /> Aujourd'hui</li>
      </ul>
    </section>
  );
}

export default GanttChart;
