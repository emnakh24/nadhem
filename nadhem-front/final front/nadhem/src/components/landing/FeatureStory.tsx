import { useRef, type ReactNode } from "react";
import { Check, Flame } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";

/* ── Illustrations décoratives (aria-hidden) : le texte porte le sens */

function KanbanArt() {
  const cols = [
    { t: "À faire", n: 3 },
    { t: "En cours", n: 2 },
    { t: "Terminé", n: 2 },
  ];
  return (
    <div aria-hidden className="grid grid-cols-3 gap-3">
      {cols.map((c, ci) => (
        <div key={c.t} className="space-y-2 rounded-lg bg-muted/60 p-2.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">{c.t}</p>
          {Array.from({ length: c.n }, (_, i) => (
            <div key={i} data-pop className={cn("space-y-1.5 rounded-md border bg-card p-2.5 shadow-xs", ci === 1 && i === 0 && "-rotate-2 shadow-md")}>
              <div className="h-2 w-4/5 rounded-full bg-foreground/20" />
              <div className="h-2 w-1/2 rounded-full bg-foreground/10" />
              <div className="flex gap-1 pt-1">
                <span className="h-4 w-4 rounded-full bg-primary/70" />
                {i % 2 === 0 && <span className="h-4 w-4 rounded-full bg-accent" />}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function SmartArt() {
  const letters = ["S", "M", "A", "R", "T"];
  return (
    <div aria-hidden className="space-y-4">
      <div className="flex justify-between gap-2">
        {letters.map((l, i) => (
          <div key={l} data-pop className={cn("grid h-14 w-14 place-items-center rounded-xl border font-display text-xl", i < 4 ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
            {i < 4 ? <Check className="h-6 w-6" /> : l}
          </div>
        ))}
      </div>
      <div data-pop className="h-3 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-4/5 rounded-full bg-primary" />
      </div>
      <p data-pop className="text-sm text-muted-foreground">Score SMART : 4 / 5 — il reste à dater l'objectif.</p>
    </div>
  );
}

function CriticalArt() {
  const bars = [
    { l: 0, w: 22, c: true },
    { l: 22, w: 30, c: true },
    { l: 22, w: 18, c: false, slack: 14 },
    { l: 52, w: 26, c: true },
    { l: 40, w: 20, c: false, slack: 18 },
  ];
  return (
    <div aria-hidden className="relative space-y-2.5">
      <span className="absolute inset-y-0 left-[38%] w-0.5 bg-primary/50" />
      {bars.map((b, i) => (
        <div key={i} className="relative h-7">
          <div data-pop className={cn("absolute top-0 flex h-7 items-center rounded-md px-2 shadow-sm", b.c ? "bg-sante-rouge text-sante-foreground" : "bg-primary text-primary-foreground")} style={{ left: `${b.l}%`, width: `${b.w}%` }}>
            {b.c && <Flame className="h-3.5 w-3.5" />}
          </div>
          {b.slack && <div data-pop className="absolute top-1.5 h-4 rounded-r border border-dashed border-primary/40" style={{ left: `${b.l + b.w}%`, width: `${b.slack}%` }} />}
        </div>
      ))}
    </div>
  );
}

function RiskArt() {
  const zone = (r: number, c: number) => (r + c <= 2 ? "bg-sante-vert-soft" : r + c <= 4 ? "bg-sante-orange-soft" : "bg-sante-rouge-soft");
  const dots: Record<string, string> = { "0-1": "bg-sante-vert", "1-1": "bg-sante-orange", "2-2": "bg-sante-rouge", "2-1": "bg-sante-orange" };
  return (
    <div aria-hidden className="mx-auto grid w-56 grid-cols-3 gap-1.5">
      {[2, 1, 0].flatMap((r) =>
        [0, 1, 2].map((c) => (
          <div key={`${r}-${c}`} data-pop className={cn("grid aspect-square place-items-center rounded-lg border", zone(r, c))}>
            {dots[`${r}-${c}`] && <span className={cn("h-4 w-4 rounded-full ring-2 ring-card", dots[`${r}-${c}`])} />}
          </div>
        )),
      )}
    </div>
  );
}

interface Feature {
  id: string;
  label: string;
  title: string;
  text: string;
  points: string[];
  art: ReactNode;
}

const FEATURES: Feature[] = [
  {
    id: "kanban",
    label: "Kanban",
    title: "Un tableau qui garde l'équipe alignée",
    text: "Colonnes, cartes, sous-tâches à cocher, responsables : tout le monde voit qui fait quoi, et une carte déposée dans la dernière colonne se fête.",
    points: ["Glisser-déposer fluide, au clavier aussi", "Durées, prédécesseurs et dates réelles dans chaque carte"],
    art: <KanbanArt />,
  },
  {
    id: "charte",
    label: "Charte",
    title: "Une charte SMART qui te guide pas à pas",
    text: "Écris l'objectif du projet et vois son score SMART évoluer en direct, critère par critère. Un court questionnaire recommande ensuite la méthode adaptée.",
    points: ["5 critères avec conseils immédiats", "Agile, planifiée, modèle en V ou hybride"],
    art: <SmartArt />,
  },
  {
    id: "planning",
    label: "Planning",
    title: "Le chemin critique, enfin visible",
    text: "Un diagramme de Gantt calculé à partir des durées et des dépendances : les tâches sans marge ressortent, et le simulateur montre l'effet d'un retard avant qu'il n'arrive.",
    points: ["Marges, dates au plus tôt et au plus tard", "« Et si cette tâche prenait 3 jours de plus ? »"],
    art: <CriticalArt />,
  },
  {
    id: "risques",
    label: "Risques",
    title: "Des risques sous contrôle, une santé claire",
    text: "Une matrice 3 × 3 classe chaque risque par probabilité et impact. La santé du projet passe au vert, à l'orange ou au rouge, et ton enseignant suit tout en lecture seule.",
    points: ["Plan de prévention et plan de secours", "Vue enseignant dédiée"],
    art: <RiskArt />,
  },
];

/**
 * Présentation des fonctionnalités. Écran large : la section est épinglée et les panneaux se succèdent au scroll (ScrollTrigger).
 * Mobile ou reduced-motion : simple liste verticale, tout le contenu est lisible sans animation.
 */
export function FeatureStory() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
        const panels = gsap.utils.toArray<HTMLElement>("[data-panel]", el);
        const dots = gsap.utils.toArray<HTMLElement>("[data-dot]", el);
        const stage = el.querySelector<HTMLElement>("[data-stage]");
        if (!stage || panels.length === 0) return;

        gsap.set(stage, { height: "min(30rem, 62vh)" });
        gsap.set(panels, { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", autoAlpha: 0 });
        gsap.set(panels[0]!, { autoAlpha: 1 });

        const tl = gsap.timeline({ defaults: { ease: "none" } });
        panels.forEach((panel, i) => {
          if (i === 0) return;
          const prev = panels[i - 1]!;
          tl.to(prev, { autoAlpha: 0, y: -48, duration: 0.45, ease: "power2.in" }, i - 0.45);
          tl.fromTo(panel, { autoAlpha: 0, y: 56 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power3.out" }, i - 0.2);
          tl.from(panel.querySelectorAll("[data-pop]"), { scale: 0.8, opacity: 0, duration: 0.35, stagger: 0.05, ease: "back.out(1.6)" }, i - 0.05);
        });
        tl.to({}, { duration: 0.5 }, panels.length - 0.5); // le dernier panneau reste un instant

        const setActive = (idx: number) => dots.forEach((d, i) => d.setAttribute("data-active", String(i === idx)));
        setActive(0);

        ScrollTrigger.create({
          trigger: el,
          start: "top top",
          end: () => `+=${panels.length * 85}%`,
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          animation: tl,
          onUpdate: (self) => setActive(Math.min(panels.length - 1, Math.floor(self.progress * panels.length * 0.999))),
        });
      });

      mm.add("(max-width: 899px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-panel]", el).forEach((panel) =>
          gsap.from(panel, { opacity: 0, y: 36, duration: 0.8, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: panel, start: "top 85%", once: true } }),
        );
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section id="fonctions" ref={root} tabIndex={-1} aria-labelledby="fonctions-titre" className="relative focus:outline-none">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col justify-center px-5 pb-16 pt-28 sm:px-8">
        <header className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-secondary">Tout au même endroit</p>
          <h2 id="fonctions-titre" className="text-display-lg">
            Un seul outil pour mener ton projet jusqu'au bout
          </h2>
        </header>

        <div data-stage className="relative mt-10 space-y-16 min-[900px]:space-y-0">
          {FEATURES.map((f) => (
            <article key={f.id} data-panel aria-labelledby={`f-${f.id}`} className="grid items-center gap-8 min-[900px]:content-center md:grid-cols-2 md:gap-14">
              <div className="space-y-4">
                <p className="text-sm font-semibold text-primary">{f.label}</p>
                <h3 id={`f-${f.id}`} className="text-display-md">
                  {f.title}
                </h3>
                <p className="text-lg text-muted-foreground">{f.text}</p>
                <ul className="space-y-1.5 text-sm">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" /> {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="surface-glass rounded-2xl border p-5 shadow-lg sm:p-7">{f.art}</div>
            </article>
          ))}
        </div>

        <ol aria-hidden className="mt-10 hidden gap-2 min-[900px]:flex">
          {FEATURES.map((f) => (
            <li key={f.id} data-dot data-active="false" className="flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors duration-base data-[active=true]:text-foreground">
              <span className="h-1.5 w-10 rounded-full bg-muted transition-colors duration-base [[data-active=true]_&]:bg-primary" />
              {f.label}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
