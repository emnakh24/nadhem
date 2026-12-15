import { Link, useLocation, useMatch } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { LogoReveal } from "@/components/brand/LogoReveal";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

/**
 * Page introuvable. Dans l'application (/app/…), version compacte qui garde la barre latérale et propose de revenir
 * à l'espace en cours ; hors application, version plein écran.
 */
export function NotFoundPage() {
  usePageTitle("Page introuvable");
  const { pathname } = useLocation();
  const inApp = pathname.startsWith("/app");
  const ws = useMatch("/app/w/:id/*");
  const wsId = ws?.params.id && /^\d+$/.test(ws.params.id) ? ws.params.id : null;

  const actions = (
    <div className="flex flex-wrap justify-center gap-3">
      {wsId && (
        <Button asChild size={inApp ? "md" : "lg"}>
          <Link to={`/app/w/${wsId}`}>
            <Compass aria-hidden /> Vue d'ensemble de l'espace
          </Link>
        </Button>
      )}
      <Button asChild variant={wsId ? "outline" : "primary"} size={inApp ? "md" : "lg"}>
        <Link to="/app">
          <ArrowLeft aria-hidden /> Retour à mes espaces
        </Link>
      </Button>
    </div>
  );

  if (inApp) {
    return (
      <main className="grid min-h-[70dvh] place-items-center px-5 py-16">
        <div className="max-w-lg space-y-5 text-center">
          <p aria-hidden className="font-display text-display-xl text-brand-secondary">404</p>
          <h1 className="text-display-sm">Cette page n'existe pas (ou plus)</h1>
          <p className="text-muted-foreground">Le lien est peut-être erroné, ou la ressource a été supprimée ou ne t'est pas accessible.</p>
          {actions}
        </div>
      </main>
    );
  }

  return (
    <main className="grain fabric-fallback grid min-h-dvh place-items-center p-6">
      <div className="max-w-lg space-y-6 text-center">
        <LogoReveal variant="check" decorative className="mx-auto h-16 w-16 text-primary" />
        <p aria-hidden className="font-display text-display-2xl text-primary">404</p>
        <h1 className="text-display-sm">Cette page n'existe pas (ou plus)</h1>
        <p className="text-muted-foreground">Le lien est peut-être erroné, ou la ressource a été supprimée.</p>
        {actions}
      </div>
    </main>
  );
}

export default NotFoundPage;
