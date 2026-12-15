import { useState } from "react";
import { toast } from "sonner";
import { Info, Skull, Sparkles } from "lucide-react";
import { errorMessage } from "@/api/client";
import { useCurrentWorkspaceId, useWorkspaceStore } from "@/store/workspace";
import { useCharte } from "@/hooks/useCharte";
import { useIaStatut, useIdeesRisquesIa } from "@/hooks/useCopilot";
import { useDecisionLab } from "@/hooks/useDecisionLab";
import { useMembres } from "@/hooks/useMembres";
import { usePlanning } from "@/hooks/usePlanning";
import { useCreateRisque, useRisques } from "@/hooks/useRisques";
import {
  construireIdees,
  contextePreMortem,
  ideesDeLIa,
  niveauIdee,
  risquesConnus,
  scoreIdee,
  versRisqueRequest,
  type IdeeRisque,
  type PreMortemData,
} from "@/lib/premortem";
import { formatDate } from "@/lib/dates";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const NIVEAU_BADGE = {
  fort: { variant: "rouge", label: "Risque fort" },
  moyen: { variant: "orange", label: "Risque moyen" },
  faible: { variant: "vert", label: "Risque faible" },
} as const;

/* ── Une idée de risque ────────────────────────────────────────────────── */

function IdeeCard({
  idee,
  canWrite,
  enCours,
  onAjouter,
  onIgnorer,
}: {
  idee: IdeeRisque;
  canWrite: boolean;
  enCours: boolean;
  onAjouter: () => void;
  onIgnorer: () => void;
}) {
  const niveau = NIVEAU_BADGE[niveauIdee(scoreIdee(idee))];
  const champs: [string, string][] = [
    ["Cause", idee.cause],
    ["Effet", idee.effet],
    ["Prévention", idee.prevention],
    ["Plan de secours", idee.planSecours],
  ];
  return (
    <article aria-label={idee.evenement} className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={niveau.variant} size="sm">{niveau.label}</Badge>
        <Badge variant="outline" size="sm">probabilité {idee.probabilite} × impact {idee.impact}</Badge>
        {idee.source === "ia" && (
          <Badge variant="soft" size="sm">
            <Sparkles aria-hidden /> Idée de l'IA
          </Badge>
        )}
      </div>
      <h3 className="font-display text-lg leading-snug">{idee.evenement}</h3>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Pourquoi cette idée : </span>
        {idee.raison}
      </p>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {champs.map(([nom, valeur]) => (
          <div key={nom}>
            <dt className="font-medium">{nom}</dt>
            <dd className="text-muted-foreground">{valeur || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2 pt-1">
        {canWrite && (
          <Button size="sm" loading={enCours} onClick={onAjouter}>
            Ajouter au registre des risques
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={onIgnorer}>
          Ignorer
        </Button>
      </div>
    </article>
  );
}

/* ── Onglet ────────────────────────────────────────────────────────────── */

export function PreMortemTab() {
  const wsId = useCurrentWorkspaceId();
  const canWrite = useWorkspaceStore((s) => s.canWrite);
  const planning = usePlanning(wsId);
  const charte = useCharte(wsId);
  const risques = useRisques(wsId);
  const membres = useMembres(wsId);
  const lab = useDecisionLab(wsId);
  const statut = useIaStatut();
  const creer = useCreateRisque(wsId);
  const ia = useIdeesRisquesIa(wsId);

  const [donnees, setDonnees] = useState<PreMortemData | null>(null);
  const [idees, setIdees] = useState<IdeeRisque[]>([]);
  const [ajoutees, setAjoutees] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [idEnCours, setIdEnCours] = useState<string | null>(null);

  const chargement = [planning, charte, risques, membres].some((q) => q.isLoading);
  const iaDisponible = statut.data?.iaDisponible === true;

  async function lancer() {
    if (!planning.data) return;
    setEnCours(true);
    try {
      // La prévision rend les idées plus précises ; si elle échoue (pas de date de début...), on s'en passe.
      const prevision = planning.data.taches.length > 0 ? await lab.mutateAsync({ nbSimulations: 1000 }).catch(() => null) : null;
      const d: PreMortemData = {
        charte: charte.data ?? null,
        planning: planning.data,
        risques: risques.data ?? [],
        membres: membres.data ?? [],
        prevision,
      };
      setDonnees(d);
      setIdees(construireIdees(d));
      setAjoutees(0);
    } finally {
      setEnCours(false);
    }
  }

  function ajouter(idee: IdeeRisque) {
    setIdEnCours(idee.id);
    creer.mutate(versRisqueRequest(idee), {
      onSuccess: () => {
        setIdees((l) => l.filter((x) => x.id !== idee.id));
        setAjoutees((n) => n + 1);
        setIdEnCours(null);
      },
      onError: (e) => {
        setIdEnCours(null);
        toast.error(errorMessage(e));
      },
    });
  }

  function demanderALIa() {
    if (!donnees) return;
    ia.mutate(
      { contexte: contextePreMortem(donnees), risquesConnus: risquesConnus(donnees, idees) },
      {
        onSuccess: (res) => {
          const nouvelles = ideesDeLIa(res.idees, donnees, idees);
          if (nouvelles.length === 0) toast.info("L'IA n'a rien proposé de nouveau par rapport à ce que tu as déjà.");
          setIdees((l) => [...l, ...nouvelles]);
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  const echeance = donnees?.charte?.echeance ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5 shadow-sm">
        <Button loading={enCours} disabled={chargement} onClick={() => void lancer()}>
          <Skull aria-hidden className="h-4 w-4" /> {donnees ? "Relancer le pré-mortem" : "Lancer le pré-mortem"}
        </Button>
        <span className="text-sm text-muted-foreground">
          Technique de gestion de projet : on imagine que le projet a échoué, et on cherche pourquoi. Le copilote propose des causes que ton registre ne couvre pas encore.
        </span>
      </div>

      {!statut.isLoading && !iaDisponible && (
        <Alert tone="info">
          <span className="inline-flex items-center gap-2">
            <Info aria-hidden className="h-4 w-4" /> Les idées de l'IA ne sont pas activées (aucune clé gratuite configurée). Le pré-mortem marche quand même avec les données de ton projet, sans IA ni internet.
          </span>
        </Alert>
      )}

      {donnees && (
        <div aria-live="polite" className="space-y-5">
          <section className="rounded-xl border bg-secondary/40 px-5 py-4">
            <p className="font-display text-lg leading-snug">
              Imagine : {echeance ? `l'échéance du ${formatDate(echeance)} est passée` : "la date de fin est passée"} et le projet a échoué.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Voici les causes les plus probables d'après tes données, de la plus dangereuse à la moins dangereuse. Garde celles qui te semblent justes : « Ignorer » ne supprime rien.
            </p>
          </section>

          {ajoutees > 0 && (
            <Alert tone="success">
              {ajoutees} idée{ajoutees > 1 ? "s" : ""} ajoutée{ajoutees > 1 ? "s" : ""} au registre des risques. Pense à désigner un responsable pour chacune.
            </Alert>
          )}

          {idees.length === 0 ? (
            <Alert tone="info">
              Aucune idée à proposer pour l'instant : ton registre couvre déjà les sujets que je sais détecter.
              {iaDisponible ? " Tu peux demander des idées à l'IA, plus propres au sujet de ton projet." : ""}
            </Alert>
          ) : (
            <div className="space-y-4">
              {idees.map((i) => (
                <IdeeCard
                  key={i.id}
                  idee={i}
                  canWrite={canWrite}
                  enCours={idEnCours === i.id}
                  onAjouter={() => ajouter(i)}
                  onIgnorer={() => setIdees((l) => l.filter((x) => x.id !== i.id))}
                />
              ))}
            </div>
          )}

          {iaDisponible && (
            <div className="space-y-2 rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" loading={ia.isPending} onClick={demanderALIa}>
                  <Sparkles aria-hidden className="h-4 w-4" /> Demander des idées à l'IA
                </Button>
                <span className="text-sm text-muted-foreground">
                  L'IA cherche des causes d'échec propres au sujet de ton projet (technologies, périmètre, équipe).
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Le résumé de ton projet est envoyé à Google (offre gratuite) : n'y mets rien de confidentiel. Les idées de l'IA sont à vérifier : c'est toi qui juges.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
