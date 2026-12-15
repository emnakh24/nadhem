import { Link } from "react-router-dom";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { scrollToSelector } from "@/lib/smooth-scroll";
import { useUiStore } from "@/store/ui";

const LINKS = [
  { href: "#fonctions", label: "Fonctionnalités" },
  { href: "#sante", label: "Santé du projet" },
] as const;

export function LandingNav({ authed }: { authed: boolean }) {
  const theme = useUiStore((s) => s.resolvedTheme);
  const setTheme = useUiStore((s) => s.setTheme);
  return (
    <header className="surface-glass fixed inset-x-0 top-0 z-40 border-b">
      <nav aria-label="Navigation principale" className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5 sm:px-8">
        <Link to="/" aria-label="nadhem, accueil" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo variant="lockup" decorative className="h-8 text-primary" />
        </Link>
        <ul className="ml-6 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSelector(l.href);
                }}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </Button>
          {authed ? (
            <Button asChild size="sm">
              <Link to="/app">
                Mes espaces <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/login">Se connecter</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register">Commencer</Link>
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
