import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Gavel, Info, Shuffle } from "lucide-react";
import { errorMessage } from "@/api/client";
import { construireQuestions, resumeContexte, type Gravite, type QuestionJury } from "@/lib/jury";
import { useCurrentWorkspaceId } from "@/store/workspace";
import { useCharte } from "@/hooks/useCharte";
import { useEvaluerReponse, useIaStatut } from "@/hooks/useCopilot";
import { useDecisionLab, useHistoriqueDecisions } from "@/hooks/useDecisionLab";
import { useJalons } from "@/hooks/useJalons";
import { usePlanning, useSante } from "@/hooks/usePlanning";
import { useRisques } from "@/hooks/useRisques";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

const GRAVITE_BADGE: Record<Gravite, { variant: "rouge" | "orange" | "neutral"; label: string }> = {
  haute: { variant: "rouge", label: "Question importante" },
  moyenne: { variant: "orange", label: "À préparer" },
  basse: { variant: "neutral", label: "Bonus" },
};

/* ── Une question ──────────────────────────────────────────────────────── */

function QuestionCard({
  q,
  contexte,
  iaDisponible,
  focus,
}: {
  q: QuestionJury;
  contexte: string;
  iaDisponible: boolean;
  focus: boolean;
}) {
  const wsId = useCurrentWorkspaceId();
  const evaluer = useEvaluerReponse(wsId);
  const [reponse, setReponse] = useState("");
  const ref = useRef<HTMLElement>(null);
  const badge = GRAVITE_BADGE[q.gravite];

  useEffect(() => {
    if (focus) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus]);

  function lancer() {
    evaluer.mutate(
      { question: q.question, contexte, piste: q.piste, reponse },
      { onError: (e) => toast.error(errorMessage(e)) },
    );
  }

  return (
    <article
      ref={ref}
      aria-label={q.question}
      className={`space-y-3 rounded-xl border bg-card p-5 shadow-sm ${focus ? "ring-2 ring-primary" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
        <Badge variant="outline" size="sm">{q.categorie}</Badge>
      </div>
      <h3 className="font-display text-lg leading-snug">{q.question}</h3>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Pourquoi cette question : </span>
        {q.constat}
      </p>

      <details className="rounded-lg border bg-background/60">
        <summary className="cursor-pointer list-none rounded-lg px-4 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Voir une piste de réponse
        </summary>
        <p className="border-t px-4 py-3 text-sm">{q.piste}</p>
      </details>

      {iaDisponible && (
        <div className="space-y-2 border-t pt-3">
          <label htmlFor={`rep-${q.id}`} className="text-sm font-medium">Ta réponse (entraîne-toi avant de lire la piste)</label>
          <Textarea
            id={`rep-${q.id}`}
            rows={4}
            maxLength={2000}
            value={reponse}
            onChange={(e) => setReponse(e.target.value)}
            placeholder="Écris ce que tu répondrais au jury…"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" loading={evaluer.isPending} disabled={reponse.trim().length < 10} onClick={lancer}>
              Faire évaluer par l'IA
            </Button>
            <span className="text-xs text-muted-foreground">Ta réponse est envoyée à Google (offre gratuite) : n'écris rien de confidentiel.</span>
          </div>
          {evaluer.data && (
            <div aria-live="polite" className="whitespace-pre-wrap rounded-lg border bg-secondary/50 px-4 py-3 text-sm">
              {evaluer.data.retour}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/* ── Onglet ────────────────────────────────────────────────────────────── */

export function JuryTab() {
  const wsId = useCurrentWorkspaceId();
  const planning = usePlanning(wsId);
  const sante = useSante(wsId);
  const risques = useRisques(wsId);
  const jalons = useJalons(wsId);
  const charte = useCharte(wsId);
  const decisions = useHistoriqueDecisions(wsId);
  const lab = useDecisionLab(wsId);
  const statut = useIaStatut();

  const [questions, setQuestions] = useState<QuestionJury[] | null>(null);
  const [contexte, setContexte] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [categorie, setCategorie] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  const chargement = [planning, sante, risques, jalons, charte, decisions].some((q) => q.isLoading);

  async function preparer() {
    if (!planning.data) return;
    setEnCours(true);
    try {
      // La prévision enrichit les questions ; si elle échoue (pas de date de début...), on s'en passe.
      const prevision = planning.data.taches.length > 0 ? await lab.mutateAsync({ nbSimulations: 1000 }).catch(() => null) : null;
      const data = {
        charte: charte.data ?? null,
        planning: planning.data,
        sante: sante.data ?? null,
        risques: risques.data ?? [],
        jalons: jalons.data ?? [],
        decisions: decisions.data ?? [],
        prevision,
      };
      setQuestions(construireQuestions(data));
      setContexte(resumeContexte(data));
      setCategorie(null);
      setFocusId(null);
    } finally {
      setEnCours(false);
    }
  }

  function auHasard() {
    if (!questions) return;
    // On préfère les questions qui comptent : importantes et à préparer.
    const pool = questions.filter((q) => q.gravite !== "basse");
    const liste = pool.length > 0 ? pool : questions;
    const choisie = liste[Math.floor(Math.random() * liste.length)];
    if (!choisie) return;
    setCategorie(null);
    setFocusId(choisie.id);
  }

  const categories = questions ? [...new Set(questions.map((q) => q.categorie))] : [];
  const visibles = questions ? questions.filter((q) => categorie === null || q.categorie === categorie) : [];
  const nbImportantes = questions ? questions.filter((q) => q.gravite === "haute").length : 0;
  const iaDisponible = statut.data?.iaDisponible === true;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5 shadow-sm">
        <Button loading={enCours} disabled={chargement} onClick={() => void preparer()}>
          <Gavel aria-hidden className="h-4 w-4" /> {questions ? "Préparer à nouveau" : "Préparer le jury"}
        </Button>
        {questions && (
          <Button variant="outline" onClick={auHasard}>
            <Shuffle aria-hidden className="h-4 w-4" /> Une question au hasard
          </Button>
        )}
        <span className="text-sm text-muted-foreground">
          Le jury lit ton projet (charte, planning, risques, prévision) et prépare les questions qu'il pourrait te poser. Chaque question montre ce qui la provoque.
        </span>
      </div>

      {!statut.isLoading && !iaDisponible && (
        <Alert tone="info">
          <span className="inline-flex items-center gap-2">
            <Info aria-hidden className="h-4 w-4" /> L'évaluation de tes réponses par l'IA n'est pas activée (aucune clé gratuite configurée). Les questions et les pistes marchent quand même, sans IA ni internet.
          </span>
        </Alert>
      )}

      {questions && (
        <div aria-live="polite" className="space-y-5">
          <p className="text-sm text-muted-foreground">
            {questions.length} questions préparées, dont <strong className="text-foreground">{nbImportantes}</strong> importante{nbImportantes > 1 ? "s" : ""}. Entraîne-toi à répondre à voix haute avant de lire la piste.
          </p>

          <div role="group" aria-label="Filtrer par thème" className="flex flex-wrap gap-2">
            <Button variant={categorie === null ? "primary" : "outline"} size="sm" aria-pressed={categorie === null} onClick={() => setCategorie(null)}>
              Tout
            </Button>
            {categories.map((c) => (
              <Button key={c} variant={categorie === c ? "primary" : "outline"} size="sm" aria-pressed={categorie === c} onClick={() => setCategorie(c)}>
                {c}
              </Button>
            ))}
          </div>

          <div className="space-y-4">
            {visibles.map((q) => (
              <QuestionCard key={q.id} q={q} contexte={contexte} iaDisponible={iaDisponible} focus={focusId === q.id} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
