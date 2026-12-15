import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, RotateCcw, Wand2 } from "lucide-react";
import type { Charte, MethodeResultat } from "@/api/types";
import { useRecommendMethode } from "@/hooks/useCharte";
import { reponsesMethodeSchema, type ReponsesMethodeForm } from "@/lib/schemas";
import { QUESTIONS_METHODE } from "@/lib/labels";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { MethodeResult } from "./MethodeResult";

/** Questionnaire (5 réponses) → recommandation de méthode, mise en scène avec les votes. */
interface MethodeQuizProps {
  wsId: number;
  charte: Charte;
  canWrite: boolean;
  /** Parcours de démarrage : affiche un bouton pour passer à l'étape suivante une fois la méthode obtenue. */
  onDone?: () => void;
  doneLabel?: string;
}

export function MethodeQuiz({ wsId, charte, canWrite, onDone, doneLabel = "Continuer" }: MethodeQuizProps) {
  const recommend = useRecommendMethode(wsId);
  const [result, setResult] = useState<MethodeResultat | null>(null);
  const [editing, setEditing] = useState(!charte.methodeRecommandee);
  const form = useForm<ReponsesMethodeForm>({
    resolver: zodResolver(reponsesMethodeSchema),
    defaultValues: charte.reponses ?? undefined,
  });
  const answers = useWatch({ control: form.control });
  const answered = QUESTIONS_METHODE.filter((q) => answers[q.key] !== undefined).length;

  const onSubmit = form.handleSubmit((values) =>
    recommend.mutate(values, {
      onSuccess: (res) => {
        setResult(res);
        setEditing(false);
      },
    }),
  );

  const shown = result ?? (charte.methodeRecommandee ? { methode: charte.methodeRecommandee, justification: charte.justificationMethode ?? "" } : null);

  if (!editing && shown) {
    return (
      <div className="space-y-6">
        <MethodeResult
          methode={shown.methode}
          justification={shown.justification}
          votes={result ? { agile: result.votesAgile, planifiee: result.votesPlanifiee, mixte: result.votesMixte } : undefined}
        />
        <div className="flex flex-wrap gap-3">
          {onDone && (
            <Button size="lg" onClick={onDone}>
              {doneLabel} <ArrowRight aria-hidden />
            </Button>
          )}
          {canWrite && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <RotateCcw aria-hidden /> Refaire le questionnaire
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!canWrite) {
    return <Alert tone="info">L'équipe n'a pas encore déterminé sa méthode de travail.</Alert>;
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-display-sm">Quelle méthode pour ce projet ?</h2>
          <p className="text-muted-foreground">Cinq questions, une recommandation argumentée. Rien n'est figé : tu pourras refaire le questionnaire.</p>
        </div>
        <p className="tabular text-sm font-medium text-muted-foreground" aria-live="polite">
          {answered}/5 réponses
        </p>
      </div>
      <ol className="grid gap-5 lg:grid-cols-2">
        {QUESTIONS_METHODE.map((q, i) => {
          const err = form.formState.errors[q.key]?.message;
          const labelId = `q-${q.key}`;
          return (
            <li key={q.key} className="space-y-3 rounded-xl border bg-card p-5 shadow-xs">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Question {i + 1}</p>
                <h3 id={labelId} className="mt-1 font-display text-lg">
                  {q.question}
                </h3>
                <p className="text-sm text-muted-foreground">{q.aide}</p>
              </div>
              <Controller
                control={form.control}
                name={q.key}
                render={({ field }) => (
                  <RadioGroup aria-labelledby={labelId} aria-invalid={err ? true : undefined} value={field.value ?? ""} onValueChange={field.onChange}>
                    {q.options.map((o) => (
                      <RadioCard key={o.value} value={o.value} title={o.label} description={o.description} />
                    ))}
                  </RadioGroup>
                )}
              />
              {err && <p className="text-sm font-medium text-destructive">{err}</p>}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" loading={recommend.isPending}>
          <Wand2 aria-hidden /> Obtenir la recommandation
        </Button>
        {shown && (
          <Button variant="ghost" size="lg" onClick={() => setEditing(false)}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  );
}
