import { useState } from "react";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useCharte } from "@/hooks/useCharte";
import { usePageTitle } from "@/hooks/usePageTitle";
import { METHODE_LABEL } from "@/lib/labels";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorBlock } from "@/components/layout/QueryState";
import { CharteWizard } from "@/components/charter/CharteWizard";
import { MethodeQuiz } from "@/components/charter/MethodeQuiz";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ChartePage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Charte", useWorkspaceStore((s) => s.nom));
  const { canWrite } = usePermissions();
  const charte = useCharte(wsId);
  const [tab, setTab] = useState<"charte" | "methode">("charte");

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Cadrage"
        title="Charte de projet"
        description="Remplis-la progressivement : chaque étape est enregistrée, et la vérification SMART t'aide à formuler un objectif solide."
        actions={
          charte.data && (
            <>
              <Badge variant={charte.data.verificationSmart.conforme ? "vert" : "soft"}>SMART {charte.data.verificationSmart.score}/5</Badge>
              {charte.data.methodeRecommandee && <Badge variant="outline">Méthode : {METHODE_LABEL[charte.data.methodeRecommandee]}</Badge>}
            </>
          )
        }
      />
      {charte.isLoading ? (
        <div className="grid gap-8 xl:grid-cols-[1fr_380px]" role="status">
          <span className="sr-only">Chargement de la charte</span>
          <Skeleton className="h-[480px] rounded-xl" />
          <Skeleton className="h-[480px] rounded-xl" />
        </div>
      ) : charte.error || !charte.data ? (
        <ErrorBlock error={charte.error} onRetry={() => void charte.refetch()} />
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(v as "charte" | "methode")}>
          <TabsList aria-label="Sections de la charte">
            <TabsTrigger value="charte">Charte</TabsTrigger>
            <TabsTrigger value="methode">Méthode</TabsTrigger>
          </TabsList>
          <TabsContent value="charte" forceMount className="data-[state=inactive]:hidden">
            <CharteWizard wsId={wsId} charte={charte.data} canWrite={canWrite} onFinish={() => setTab("methode")} />
          </TabsContent>
          <TabsContent value="methode">
            <MethodeQuiz wsId={wsId} charte={charte.data} canWrite={canWrite} />
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}

export default ChartePage;
