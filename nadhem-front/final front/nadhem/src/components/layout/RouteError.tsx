import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { RotateCw } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/api/client";

/** Filet de sécurité du routeur : erreur de rendu ou de chargement de module. */
export function RouteError() {
  const error = useRouteError();
  const isChunkError = error instanceof Error && /Failed to fetch dynamically imported module|Importing a module script failed/i.test(error.message);
  const message = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText}`
    : isChunkError
      ? "Une nouvelle version de nadhem est disponible. Recharge la page."
      : errorMessage(error);

  return (
    <main className="grain fabric-fallback grid min-h-dvh place-items-center p-6">
      <div role="alert" className="max-w-md space-y-6 rounded-xl border bg-card p-8 text-center shadow-lg">
        <Logo variant="check" className="mx-auto h-12 w-12 text-primary" decorative />
        <h1 className="text-display-sm">Quelque chose s'est mal passé</h1>
        <p className="text-muted-foreground">{message}</p>
        <div className="flex justify-center gap-3">
          <Button onClick={() => window.location.reload()}>
            <RotateCw aria-hidden /> Recharger
          </Button>
          <Button asChild variant="secondary">
            <Link to="/app">Mes espaces</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
