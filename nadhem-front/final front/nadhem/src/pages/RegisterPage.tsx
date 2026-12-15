import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ApiError, errorMessage } from "@/api/client";
import { useRegister } from "@/hooks/useAuth";
import { registerSchema, type RegisterForm } from "@/lib/schemas";
import { USE_MOCKS } from "@/lib/env";
import { cn } from "@/lib/cn";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AnimatedResult } from "@/components/fx/AnimatedResult";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, PasswordInput } from "@/components/ui/input";

/** Indication de robustesse (aide, non bloquante : seule la règle des 8 caractères est imposée). */
function strength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  const score = Math.min(4, s) as 0 | 1 | 2 | 3 | 4;
  return { score, label: ["Trop court", "Faible", "Correct", "Solide", "Excellent"][score] ?? "" };
}
const BAR = ["bg-sante-rouge", "bg-sante-rouge", "bg-sante-orange", "bg-sante-vert", "bg-sante-vert"];

export function RegisterPage() {
  const register = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RegisterForm>({ resolver: zodResolver(registerSchema), defaultValues: { nom: "", email: "", password: "" } });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });
  const pw = strength(password ?? "");

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    register.mutate(values, {
      onError: (e) => {
        if (e instanceof ApiError && e.status === 409) form.setError("email", { message: e.message });
        else if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof RegisterForm, { message: e.fieldMessage });
        else setFormError(errorMessage(e));
      },
    });
  });

  if (register.isSuccess) {
    return (
      <AuthLayout title="Vérifie ta boîte mail" subtitle={register.data}>
        <div className="space-y-6">
          <AnimatedResult tone="mail" />
          <p className="text-muted-foreground">
            Un lien d'activation a été envoyé à <strong className="text-foreground">{form.getValues("email")}</strong>. Clique dessus pour activer ton compte, puis
            connecte-toi.
          </p>
          {USE_MOCKS && <Alert tone="info">Mode démo : le lien d'activation est affiché dans la console du navigateur.</Alert>}
          <Button asChild size="lg" className="w-full">
            <Link to="/login">Aller à la connexion</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Quelques secondes, et ton équipe peut commencer."
      footer={
        <>
          Déjà inscrit·e ?{" "}
          <Link className="font-semibold text-primary underline-offset-4 hover:underline" to="/login">
            Se connecter
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <Field label="Nom complet" error={errors.nom?.message} required>
          {(a) => <Input {...a} autoComplete="name" placeholder="Yasmine Ben Ali" {...form.register("nom")} />}
        </Field>
        <Field label="E-mail" error={errors.email?.message} required hint="Un lien d'activation y sera envoyé.">
          {(a) => <Input {...a} type="email" autoComplete="email" inputMode="email" placeholder="prenom@ecole.tn" {...form.register("email")} />}
        </Field>
        <Field label="Mot de passe" error={errors.password?.message} required hint="8 caractères minimum.">
          {(a) => (
            <div className="space-y-2">
              <PasswordInput {...a} autoComplete="new-password" {...form.register("password")} />
              {password && (
                <div className="flex items-center gap-3" aria-live="polite">
                  <div className="flex flex-1 gap-1" aria-hidden>
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={cn("h-1.5 flex-1 rounded-full bg-muted transition-colors duration-base", i <= pw.score && BAR[pw.score])} />
                    ))}
                  </div>
                  <span className="w-20 text-right text-xs font-medium text-muted-foreground">Robustesse : {pw.label}</span>
                </div>
              )}
            </div>
          )}
        </Field>
        {formError && <Alert tone="error">{formError}</Alert>}
        <Button type="submit" size="lg" className="w-full" loading={register.isPending}>
          Créer mon compte <ArrowRight aria-hidden />
        </Button>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
