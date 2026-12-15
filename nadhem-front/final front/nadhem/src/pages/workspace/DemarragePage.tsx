import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useCharte } from "@/hooks/useCharte";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cadrageManque, isCadrageComplet } from "@/lib/charte";
import type { Charte } from "@/api/types";
import { CharteWizard } from "@/components/charter/CharteWizard";
import { MethodeQuiz } from "@/components/charter/MethodeQuiz";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { workspacePath } from "@/components/layout/nav";
import { ErrorBlock } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { OnboardingStepper, type DemarrageEtape } from "@/components/onboarding/OnboardingStepper";
import { OnboardingSummary } from "@/components/onboarding/OnboardingSummary";
import { Skeleton } from "@/components/ui/skeleton";

/** Étape de départ : on reprend là où le cadrage s'est arrêté. */
function etapeInitiale(c: Charte): DemarrageEtape {
  const manque = cadrageManque(c);
  if (manque.some((m) => m.key !== "methode")) return "cadrage";
  return manque.length > 0 ? "methode" : "pret";
}

function Parcours({ wsId, charte }: { wsId: number; charte: Charte }) {
  const navigate = useNavigate();
  const [etape, setEtape] = useState<DemarrageEtape>(() => etapeInitiale(charte));

  // On ne peut aller plus loin que si les étapes précédentes sont faites (ce que le serveur exige pour planifier)
  const manque = cadrageManque(charte);
  const cadrageOk = !manque.some((m) => m.key !== "methode");
  const canGoTo = (e: DemarrageEtape) => e === "cadrage" || (e === "methode" && cadrageOk) || (e === "pret" && isCadrageComplet(charte));

  return (
    <div className="space-y-8">
      <OnboardingStepper current={etape} onGo={setEtape} canGoTo={canGoTo} />

      {etape === "cadrage" && <CharteWizard wsId={wsId} charte={charte} canWrite onFinish={() => setEtape("methode")} />}

      {etape === "methode" && (
        <MethodeQuiz wsId={wsId} charte={charte} canWrite onDone={() => setEtape("pret")} doneLabel="Voir le récapitulatif" />
      )}

      {etape === "pret" && <OnboardingSummary wsId={wsId} charte={charte} onBack={setEtape} onStart={() => navigate(workspacePath(wsId, "kanban"))} />}
    </div>
  );
}

/**
 * Démarrage guidé, réservé au responsable : charte SMART → méthode → récapitulatif → travail.
 * Ouvert automatiquement à la création de l'espace ; on peut aussi y revenir tant que le cadrage est incomplet.
 */
export function DemarragePage() {
  const wsId = useCurrentWorkspaceId();
  const nom = useWorkspaceStore((s) => s.nom);
  usePageTitle("Démarrage", nom);
  const { canManage } = usePermissions();
  const charte = useCharte(wsId);

  if (!canManage) return <Navigate to={workspacePath(wsId, "charte")} replace />;

  return (
    <RevealGroup as="section" className="space-y-8">
      <div data-reveal>
        <PageHeader eyebrow="Bienvenue" title={`Lançons « ${nom ?? "ton projet"} »`} description="Trois étapes pour cadrer le projet avant de commencer : un objectif SMART, une méthode adaptée, puis c'est parti." />
      </div>
      <div data-reveal>
        {charte.isLoading ? (
          <div role="status" className="space-y-4">
            <span className="sr-only">Chargement du cadrage</span>
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-[420px] rounded-xl" />
          </div>
        ) : charte.error || !charte.data ? (
          <ErrorBlock error={charte.error} onRetry={() => void charte.refetch()} />
        ) : (
          <Parcours wsId={wsId} charte={charte.data} />
        )}
      </div>
    </RevealGroup>
  );
}

export default DemarragePage;
