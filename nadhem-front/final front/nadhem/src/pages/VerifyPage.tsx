import { Link, useSearchParams } from "react-router-dom";
import { errorMessage } from "@/api/client";
import { useVerifyEmail } from "@/hooks/useAuth";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AnimatedResult } from "@/components/fx/AnimatedResult";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function VerifyPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const verify = useVerifyEmail(token);

  const cta = (label = "Aller à la connexion") => (
    <Button asChild size="lg" className="w-full">
      <Link to="/login">{label}</Link>
    </Button>
  );

  if (!token) {
    return (
      <AuthLayout title="Lien incomplet" subtitle="Ce lien de vérification ne contient pas de jeton. Ouvre directement le lien reçu par e-mail.">
        <div className="space-y-6">
          <AnimatedResult tone="error" />
          {cta()}
        </div>
      </AuthLayout>
    );
  }
  if (verify.isPending) {
    return (
      <AuthLayout title="Activation en cours…" subtitle="On vérifie ton lien, un instant.">
        <div role="status" className="space-y-4">
          <span className="sr-only">Vérification en cours</span>
          <Skeleton className="h-28 w-28 rounded-full" />
          <Skeleton className="h-14" />
        </div>
      </AuthLayout>
    );
  }
  if (verify.isError) {
    return (
      <AuthLayout title="Activation impossible" subtitle={errorMessage(verify.error)}>
        <div className="space-y-6">
          <AnimatedResult tone="error" />
          <p className="text-muted-foreground">Le lien a peut-être expiré ou déjà été utilisé. Si ton compte est actif, connecte-toi simplement.</p>
          {cta()}
        </div>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Compte activé" subtitle={verify.data}>
      <div className="space-y-6">
        <AnimatedResult tone="success" />
        <p className="text-muted-foreground">Bienvenue sur nadhem. Tu peux maintenant te connecter et créer ton premier espace.</p>
        {cta("Se connecter")}
      </div>
    </AuthLayout>
  );
}

export default VerifyPage;
