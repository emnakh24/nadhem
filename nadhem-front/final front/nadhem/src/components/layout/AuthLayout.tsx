import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarRange, KanbanSquare, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { LogoReveal } from "@/components/brand/LogoReveal";
import { RevealText } from "@/components/fx/RevealText";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePageTitle } from "@/hooks/usePageTitle";

const FEATURES = [
  { Icon: KanbanSquare, text: "Un Kanban vivant pour toute l'équipe" },
  { Icon: CalendarRange, text: "Le chemin critique calculé pour vous" },
  { Icon: ShieldCheck, text: "Risques et santé du projet d'un coup d'œil" },
];

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Écrans d'authentification : panneau de marque à gauche (logo animé, manifeste),
 * formulaire à droite. Le panneau accueillera le fond tissu WebGL en Phase 7.
 */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  usePageTitle(title);
  const formRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (!formRef.current) return;
      gsap.from(formRef.current.querySelectorAll("[data-enter]"), {
        opacity: 0,
        y: reduced ? 0 : 16,
        duration: reduced ? 0.2 : 0.7,
        stagger: reduced ? 0 : 0.07,
        delay: 0.1,
        clearProps: "transform",
      });
    },
    { scope: formRef, dependencies: [title] },
  );

  return (
    <div className="grain min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="fabric-fallback relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16" aria-label="nadhem">
        <Link to="/" className="relative z-10 w-fit rounded-md" aria-label="nadhem — accueil">
          <Logo variant="lockup" decorative className="h-10 text-primary" />
        </Link>

        <div className="relative z-10 max-w-lg space-y-10">
          <LogoReveal variant="mark" decorative className="h-36 w-36 text-primary" delay={0.2} />
          <RevealText as="p" delay={0.6} className="font-display text-display-lg text-foreground">
            Organise. Livre. <span className="text-primary">Respire.</span>
          </RevealText>
          <ul className="space-y-4">
            {FEATURES.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[1.05rem] text-muted-foreground">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-card/80 text-primary shadow-sm">
                  <Icon aria-hidden className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-sm text-muted-foreground">
          <span lang="ar" dir="rtl" className="font-arabic text-base text-primary">
            نظّم
          </span>{" "}
          — « organise », en arabe.
        </p>
        {/* Halo décoratif */}
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-secondary/20 blur-3xl" />
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-5 py-12 sm:px-10">
        <div ref={formRef} className="w-full max-w-[26rem] space-y-8">
          <Link to="/" data-enter className="inline-block rounded-md lg:hidden" aria-label="nadhem — accueil">
            <Logo variant="lockup" decorative className="h-10 text-primary" />
          </Link>
          <header data-enter className="space-y-2">
            <h1 className="text-display-md">{title}</h1>
            {subtitle && <p className="text-[1.05rem] text-muted-foreground">{subtitle}</p>}
          </header>
          <div data-enter>{children}</div>
          {footer && (
            <div data-enter className="border-t pt-6 text-sm text-muted-foreground">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
