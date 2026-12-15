import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { toast } from "sonner";
import type { Charte, CharteRequest } from "@/api/types";
import { useSaveCharte } from "@/hooks/useCharte";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { charteSchema, type CharteForm } from "@/lib/schemas";
import { formatRelative } from "@/lib/dates";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { SmartPanel } from "./SmartPanel";

type TextKey = "probleme" | "perimetreInclus" | "perimetreExclus" | "objectif" | "indicateurs" | "ressources" | "contraintes";
type DateKey = "dateDebut" | "echeance";
type StepField = { name: TextKey; label: string; hint: string; placeholder: string } | { name: DateKey; label: string; hint: string; date: true };

const STEPS: { title: string; intro: string; fields: StepField[] }[] = [
  {
    title: "Le problème",
    intro: "Quel problème réel ton projet résout-il, et pour qui ?",
    fields: [{ name: "probleme", label: "Problème", hint: "Décris la situation actuelle et ce qui ne va pas.", placeholder: "Les étudiants du campus peinent à…" }],
  },
  {
    title: "Le périmètre",
    intro: "Ce que le projet fera — et, tout aussi important, ce qu'il ne fera pas.",
    fields: [
      { name: "perimetreInclus", label: "Inclus", hint: "Fonctionnalités, livrables, publics concernés.", placeholder: "Application mobile Android et iOS…" },
      { name: "perimetreExclus", label: "Exclu", hint: "Ce qui est volontairement laissé de côté.", placeholder: "Paiement en ligne…" },
    ],
  },
  {
    title: "L'objectif",
    intro: "Le résultat attendu, et comment on saura qu'il est atteint.",
    fields: [
      { name: "objectif", label: "Objectif", hint: "Une phrase précise : quoi, pour qui, d'ici quand.", placeholder: "Livrer d'ici juin une application utilisée par…" },
      { name: "indicateurs", label: "Indicateurs", hint: "Des mesures chiffrées (%, nombre d'utilisateurs, délais…).", placeholder: "50 utilisateurs actifs, 80 % de…" },
    ],
  },
  {
    title: "Les moyens",
    intro: "Ce dont l'équipe dispose, et ce qui la limite.",
    fields: [
      { name: "ressources", label: "Ressources", hint: "Membres, compétences, outils, budget, matériel.", placeholder: "4 étudiants, Flutter, serveur de l'école…" },
      { name: "contraintes", label: "Contraintes", hint: "Délais, budget, technique, réglementation.", placeholder: "Budget nul, examens en janvier…" },
    ],
  },
  {
    title: "Le calendrier",
    intro: "Les bornes du projet. Le planning et le simulateur s'appuient sur ces dates.",
    fields: [
      { name: "dateDebut", label: "Date de début", hint: "Point de départ du planning.", date: true },
      { name: "echeance", label: "Échéance", hint: "Date de livraison finale (soutenance, rendu…).", date: true },
    ],
  },
];

const MAX = 1000;

const toForm = (c: Charte): CharteForm => ({
  probleme: c.probleme ?? "",
  perimetreInclus: c.perimetreInclus ?? "",
  perimetreExclus: c.perimetreExclus ?? "",
  objectif: c.objectif ?? "",
  indicateurs: c.indicateurs ?? "",
  ressources: c.ressources ?? "",
  contraintes: c.contraintes ?? "",
  dateDebut: c.dateDebut ?? "",
  echeance: c.echeance ?? "",
});

/** Formulaire → requête : les dates vides ne sont pas envoyées. */
function toRequest(v: Partial<CharteForm>): CharteRequest {
  return {
    probleme: v.probleme ?? "",
    perimetreInclus: v.perimetreInclus ?? "",
    perimetreExclus: v.perimetreExclus ?? "",
    objectif: v.objectif ?? "",
    indicateurs: v.indicateurs ?? "",
    ressources: v.ressources ?? "",
    contraintes: v.contraintes ?? "",
    dateDebut: v.dateDebut || undefined,
    echeance: v.echeance || undefined,
  };
}

/**
 * Charte par étapes : chaque étape est une carte qui se retourne. Le score SMART se met à jour
 * pendant la saisie ; l'enregistrement est progressif (bouton, ou automatiquement en changeant d'étape).
 */
export function CharteWizard({ wsId, charte, canWrite, onFinish }: { wsId: number; charte: Charte; canWrite: boolean; onFinish: () => void }) {
  const save = useSaveCharte(wsId);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const flipDir = useRef<1 | -1 | 0>(0);
  const animating = useRef(false);
  const mounted = useRef(false);

  const form = useForm<CharteForm>({ resolver: zodResolver(charteSchema), defaultValues: toForm(charte), mode: "onChange" });
  const values = useWatch({ control: form.control });
  const draft = useMemo(() => toRequest(values), [values]);
  const { errors, isDirty } = form.formState;

  // Mise à jour serveur (autre membre) sans modification locale en cours
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(toForm(charte));
  }, [charte, form]);

  const persist = (silent = false) =>
    form.handleSubmit((v) =>
      save.mutate(toRequest(v), {
        onSuccess: (saved) => {
          form.reset(toForm(saved));
          if (!silent) toast.success("Charte enregistrée");
        },
      }),
    )();

  const filled = (i: number) => STEPS[i]?.fields.every((f) => String(values[f.name] ?? "").trim() !== "") ?? false;

  const go = (next: number) => {
    if (next === step || next < 0 || next >= STEPS.length || animating.current) return;
    if (canWrite && isDirty) void persist(true);
    const dir: 1 | -1 = next > step ? 1 : -1;
    const card = cardRef.current;
    if (reduced || !card) {
      setStep(next);
      flipDir.current = 0;
      return;
    }
    animating.current = true;
    gsap.to(card, {
      rotateY: -dir * 90,
      opacity: 0.3,
      duration: 0.24,
      ease: "power2.in",
      onComplete: () => {
        flipDir.current = dir;
        setStep(next);
      },
    });
  };

  useLayoutEffect(() => {
    const card = cardRef.current;
    const dir = flipDir.current;
    flipDir.current = 0;
    if (card && dir !== 0) {
      gsap.fromTo(card, { rotateY: dir * 90, opacity: 0.3 }, { rotateY: 0, opacity: 1, duration: 0.55, ease: "back.out(1.3)", onComplete: () => void (animating.current = false), clearProps: "transform" });
    } else animating.current = false;
    // Déplace le focus sur le titre de l'étape (sauf au premier affichage)
    if (mounted.current) headingRef.current?.focus({ preventScroll: true });
    mounted.current = true;
  }, [step]);

  const current = STEPS[step] ?? STEPS[0];
  if (!current) return null;
  const last = step === STEPS.length - 1;

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <nav aria-label="Étapes de la charte">
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    i === step ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-brand-secondary/60 hover:text-foreground",
                  )}
                >
                  <span className={cn("grid h-5 w-5 place-items-center rounded-full text-xs", i === step ? "bg-primary-foreground/20" : filled(i) ? "bg-sante-vert text-sante-foreground" : "bg-muted")}>
                    {filled(i) && i !== step ? <Check aria-label="complète" className="h-3 w-3" /> : i + 1}
                  </span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void persist();
          }}
          className="[perspective:1600px]"
        >
          <div ref={cardRef} className="rounded-xl border bg-card p-6 shadow-md [backface-visibility:hidden] [transform-style:preserve-3d] sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Étape {step + 1} sur {STEPS.length}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-display-md focus:outline-none">
              {current.title}
            </h2>
            <p className="mt-2 text-muted-foreground">{current.intro}</p>

            <fieldset disabled={!canWrite} className="mt-8 space-y-6">
              <legend className="sr-only">{current.title}</legend>
              {current.fields.map((f) =>
                "date" in f ? (
                  <Field key={f.name} label={f.label} hint={f.hint} error={errors[f.name]?.message}>
                    {(a) => <Input {...a} type="date" className="max-w-xs" {...form.register(f.name)} />}
                  </Field>
                ) : (
                  <Field
                    key={f.name}
                    label={f.label}
                    hint={f.hint}
                    error={errors[f.name]?.message}
                    aside={
                      <span className={cn("tabular text-xs", (values[f.name]?.length ?? 0) > MAX * 0.9 ? "text-destructive" : "text-muted-foreground")}>
                        {values[f.name]?.length ?? 0}/{MAX}
                      </span>
                    }
                  >
                    {(a) => <Textarea {...a} rows={5} maxLength={MAX} placeholder={f.placeholder} {...form.register(f.name)} />}
                  </Field>
                ),
              )}
            </fieldset>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
              <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}>
                <ArrowLeft aria-hidden /> Précédent
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {save.isPending ? "Enregistrement…" : isDirty ? "Modifications non enregistrées" : `Enregistrée ${formatRelative(charte.dateMaj)}`}
                </span>
                {canWrite && (
                  <Button type="submit" variant="outline" loading={save.isPending} disabled={!isDirty}>
                    <Save aria-hidden /> Enregistrer
                  </Button>
                )}
                {last ? (
                  <Button
                    onClick={() => {
                      if (canWrite && isDirty) void persist(true);
                      onFinish();
                    }}
                  >
                    Choisir la méthode <ArrowRight aria-hidden />
                  </Button>
                ) : (
                  <Button onClick={() => go(step + 1)}>
                    Suivant <ArrowRight aria-hidden />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>

      <div className="xl:sticky xl:top-24 xl:self-start">
        <SmartPanel draft={draft} fallback={charte.verificationSmart} />
      </div>
    </div>
  );
}
