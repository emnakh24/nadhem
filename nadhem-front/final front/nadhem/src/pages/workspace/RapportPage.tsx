import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { FileDown, Info, RefreshCw } from "lucide-react";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { useCharte } from "@/hooks/useCharte";
import { useDecisionLab, useHistoriqueDecisions } from "@/hooks/useDecisionLab";
import { useJalons } from "@/hooks/useJalons";
import { useMembres } from "@/hooks/useMembres";
import { usePageTitle } from "@/hooks/usePageTitle";
import { usePlanning, useSante } from "@/hooks/usePlanning";
import { useRisques } from "@/hooks/useRisques";
import { construireRapportHtml } from "@/lib/rapportProjet";
import { workspacePath } from "@/components/layout/nav";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function RapportPage() {
  const wsId = useCurrentWorkspaceId();
  const nom = useWorkspaceStore((s) => s.nom);
  usePageTitle("Rapport", nom);

  const planning = usePlanning(wsId);
  const sante = useSante(wsId);
  const jalons = useJalons(wsId);
  const risques = useRisques(wsId);
  const membres = useMembres(wsId);
  const charte = useCharte(wsId);
  const decisions = useHistoriqueDecisions(wsId);
  const lab = useDecisionLab(wsId);

  const [html, setHtml] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const chargementEnCours = [planning, sante, jalons, risques, membres, charte, decisions].some((q) => q.isLoading);

  async function generer() {
    if (!planning.data) return;
    setEnCours(true);
    try {
      // La prévision n'a de sens que si des tâches restent à faire ; en cas d'échec on s'en passe.
      const aDesTachesAFaire = planning.data.taches.some((t) => !t.dateFinReelle);
      const prevision = aDesTachesAFaire ? await lab.mutateAsync({ nbSimulations: 1000 }).catch(() => null) : null;

      setHtml(
        construireRapportHtml({
          nomProjet: nom ?? "Projet",
          charte: charte.data ?? null,
          planning: planning.data,
          sante: sante.data ?? null,
          jalons: jalons.data ?? [],
          risques: risques.data ?? [],
          membres: membres.data ?? [],
          decisions: decisions.data ?? [],
          prevision,
        }),
      );
    } catch {
      toast.error("Impossible de générer le rapport. Réessaie dans un instant.");
    } finally {
      setEnCours(false);
    }
  }

  function imprimer() {
    const fenetre = iframeRef.current?.contentWindow;
    if (!fenetre) return;
    fenetre.focus();
    fenetre.print();
  }

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Bilan"
        title="Rapport de projet"
        description="Un document prêt à être rendu : constats, prévision, tâches prévues et réelles, jalons, risques et décisions."
        actions={
          <Badge variant="soft">
            <Info aria-hidden /> Lecture seule, aucune donnée modifiée
          </Badge>
        }
      />

      <QueryState
        query={planning}
        isEmpty={(p) => p.taches.length === 0}
        empty={
          <EmptyBlock
            title="Pas encore de rapport possible"
            description="Le rapport a besoin de tâches planifiées (avec une durée). Ajoute des durées depuis le planning."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={workspacePath(wsId, "planning")}>Aller au planning</Link>
              </Button>
            }
          />
        }
      >
        {() => (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5 shadow-sm">
              <Button loading={enCours} disabled={chargementEnCours} onClick={() => void generer()}>
                {html ? (
                  <>
                    <RefreshCw aria-hidden className="h-4 w-4" /> Mettre à jour le rapport
                  </>
                ) : (
                  "Générer le rapport"
                )}
              </Button>
              {html && (
                <Button variant="outline" onClick={imprimer}>
                  <FileDown aria-hidden className="h-4 w-4" /> Enregistrer en PDF
                </Button>
              )}
              <span className="text-sm text-muted-foreground">
                {html
                  ? "Dans la fenêtre d'impression, choisis « Enregistrer au format PDF » comme imprimante."
                  : "Le rapport est « de clôture » quand toutes les tâches sont terminées, « d'avancement » sinon."}
              </span>
            </div>

            {html && (
              <>
                <Alert tone="info">Aperçu du document. Le PDF aura la même mise en page, en pages A4.</Alert>
                <iframe
                  ref={iframeRef}
                  title="Aperçu du rapport de projet"
                  srcDoc={html}
                  className="h-[75vh] w-full rounded-xl border bg-white shadow-sm"
                />
              </>
            )}
          </div>
        )}
      </QueryState>
    </section>
  );
}

export default RapportPage;
