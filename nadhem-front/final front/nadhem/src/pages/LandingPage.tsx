import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { CouleurSante } from "@/api/types";
import { LogoReveal } from "@/components/brand/LogoReveal";
import { CountUp } from "@/components/fx/CountUp";
import { FabricBackground } from "@/components/fx/FabricBackground";
import { RevealText } from "@/components/fx/RevealText";
import { ScrollReveal } from "@/components/fx/ScrollReveal";
import { FeatureStory } from "@/components/landing/FeatureStory";
import { HealthDemo } from "@/components/landing/HealthDemo";
import { LandingNav } from "@/components/landing/LandingNav";
import { Button } from "@/components/ui/button";
import { useIsAuthenticated } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { scrollToSelector } from "@/lib/smooth-scroll";

/** Chiffres clés : valeur 0 tant que le bloc n'est pas visible, puis le compteur s'anime. */
const FIGURES = [
  { value: 3, label: "rôles", detail: "responsable, membre, enseignant" },
  { value: 5, label: "critères SMART", detail: "évalués en direct" },
  { value: 9, label: "cases de la matrice", detail: "probabilité × impact" },
  { value: 4, label: "méthodes", detail: "recommandées selon ton projet" },
] as const;

function Figures() {
  const ref = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ul ref={ref} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {FIGURES.map((f) => (
        <li key={f.label} data-reveal className="surface-glass rounded-2xl border p-6 text-center shadow-md">
          <p className="font-display text-display-xl text-primary">
            <CountUp value={seen ? f.value : 0} />
          </p>
          <p className="font-semibold">{f.label}</p>
          <p className="text-sm text-muted-foreground">{f.detail}</p>
        </li>
      ))}
    </ul>
  );
}

/** Landing : le spectacle (tissu WebGL, titres animés, sections épinglées, Lenis). L'application, elle, reste sobre. */
export function LandingPage() {
  usePageTitle("Gestion de projet étudiant");
  useSmoothScroll();
  const authed = useIsAuthenticated();
  const [demo, setDemo] = useState<CouleurSante | null>(null);

  return (
    <div className="relative isolate">
      <FabricBackground variant="hero" sante={demo} />
      <a href="#contenu-landing" className="skip-link">
        Aller au contenu
      </a>
      <LandingNav authed={authed} />

      <main id="contenu-landing">
        {/* Hero */}
        <section aria-labelledby="hero-titre" className="grid min-h-dvh place-items-center px-5 pb-20 pt-28 sm:px-8">
          <div className="max-w-3xl space-y-8 text-center">
            <LogoReveal variant="mark" decorative className="mx-auto h-32 w-32 text-primary sm:h-40 sm:w-40" delay={0.1} />
            <RevealText as="h1" delay={0.5} className="text-display-2xl text-primary">
              <span id="hero-titre">
                Organise ton projet. <span className="text-brand-secondary">Ensemble.</span>
              </span>
            </RevealText>
            <p className="mx-auto max-w-xl text-lg text-muted-foreground">
              Kanban, charte SMART, chemin critique, risques et santé du projet : tout ce qu'il faut à une équipe étudiante et à son enseignant.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {authed ? (
                <Button asChild size="lg">
                  <Link to="/app">
                    Ouvrir mes espaces <ArrowRight aria-hidden />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg">
                    <Link to="/register">
                      Créer un compte <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link to="/login">Se connecter</Link>
                  </Button>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => scrollToSelector("#fonctions")}
              className="mx-auto flex flex-col items-center gap-1 rounded-md text-sm text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Découvrir
              <ChevronDown aria-hidden className="h-5 w-5 animate-bounce motion-reduce:animate-none" />
            </button>
          </div>
        </section>

        <FeatureStory />

        <section aria-label="Chiffres clés" className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <ScrollReveal>
            <Figures />
          </ScrollReveal>
        </section>

        <HealthDemo value={demo} onChange={setDemo} />

        {/* Appel final */}
        <section aria-labelledby="cta-titre" className="mx-auto max-w-4xl px-5 pb-32 pt-12 text-center sm:px-8">
          <ScrollReveal className="surface-glass space-y-6 rounded-3xl border p-10 shadow-xl sm:p-14">
            <h2 data-reveal id="cta-titre" className="text-display-lg">
              Prêt à lancer ton projet ?
            </h2>
            <p data-reveal className="mx-auto max-w-lg text-lg text-muted-foreground">
              Crée un espace, invite ton équipe et ton enseignant : la première charte se fait en quelques minutes.
            </p>
            <div data-reveal className="flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link to={authed ? "/app" : "/register"}>
                  {authed ? "Ouvrir mes espaces" : "Créer mon espace"} <ArrowRight aria-hidden />
                </Link>
              </Button>
              {!authed && (
                <Button asChild size="lg" variant="ghost">
                  <Link to="/login">J'ai déjà un compte</Link>
                </Button>
              )}
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t bg-background/70 px-5 py-8 text-center text-sm text-muted-foreground backdrop-blur-md sm:px-8">
        nadhem · نظّم — gestion de projet pour équipes étudiantes
      </footer>
    </div>
  );
}

export default LandingPage;
