import { useEffect, useRef } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { useIsAuthenticated } from "@/hooks/useAuth";
import { useAcceptInvitation } from "@/hooks/useMembres";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AnimatedResult } from "@/components/fx/AnimatedResult";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Lien d'invitation : il faut être connecté ; sinon connexion puis retour automatique ici. */
export function InvitationPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const token = params.get("token");
  const authed = useIsAuthenticated();
  const accept = useAcceptInvitation();
  const started = useRef(false);

  useEffect(() => {
    if (!authed || !token || started.current) return;
    started.current = true; // une seule acceptation, même en StrictMode
    accept.mutate(token);
  }, [authed, token, accept]);

  if (!authed) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;

  const back = (
    <Button asChild size="lg" className="w-full">
      <Link to="/app">Mes espaces</Link>
    </Button>
  );

  if (!token) {
    return (
      <AuthLayout title="Invitation incomplète" subtitle="Ce lien ne contient pas de jeton d'invitation.">
        <div className="space-y-6">
          <AnimatedResult tone="error" />
          {back}
        </div>
      </AuthLayout>
    );
  }
  if (accept.isError) {
    return (
      <AuthLayout title="Invitation non valide" subtitle={errorMessage(accept.error)}>
        <div className="space-y-6">
          <AnimatedResult tone="error" />
          <p className="text-muted-foreground">Demande au responsable de l'espace de t'envoyer une nouvelle invitation.</p>
          {back}
        </div>
      </AuthLayout>
    );
  }
  if (accept.isSuccess) return <Navigate to={`/app/w/${accept.data.workspaceId}`} replace />;
  return (
    <AuthLayout title="Invitation" subtitle="Ajout à l'espace en cours…">
      <div role="status" className="space-y-4">
        <span className="sr-only">Acceptation de l'invitation en cours</span>
        <Skeleton className="h-28 w-28 rounded-full" />
      </div>
    </AuthLayout>
  );
}

export default InvitationPage;
