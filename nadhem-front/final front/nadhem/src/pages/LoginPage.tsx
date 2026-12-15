import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ApiError, errorMessage } from "@/api/client";
import { useLogin } from "@/hooks/useAuth";
import { loginSchema, type LoginForm } from "@/lib/schemas";
import { safeNextPath } from "@/lib/guards";
import { USE_MOCKS } from "@/lib/env";
import { useAuthStore } from "@/store/auth";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, PasswordInput } from "@/components/ui/input";

const isUnverified = (msg: string) => /v[ée]rifi/i.test(msg);

export function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lastEmail = useAuthStore((s) => s.lastEmail);
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const next = params.get("next");
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: lastEmail ?? (USE_MOCKS ? "yasmine@nadhem.tn" : ""), password: USE_MOCKS ? "demo1234" : "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    login.mutate(values, {
      onSuccess: () => navigate(safeNextPath(next), { replace: true }),
      onError: (e) => {
        if (e instanceof ApiError && e.field && e.field in values) form.setError(e.field as keyof LoginForm, { message: e.fieldMessage });
        else setFormError(errorMessage(e));
      },
    });
  });

  return (
    <AuthLayout
      title="Bon retour"
      subtitle="Connecte-toi pour retrouver ton équipe et tes projets."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link className="font-semibold text-primary underline-offset-4 hover:underline" to={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>
            Créer un compte
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {params.get("expired") === "1" && <Alert tone="warning" title="Session expirée">Reconnecte-toi pour reprendre là où tu en étais.</Alert>}
        {USE_MOCKS && (
          <Alert tone="info" title="Mode démo">
            Identifiants pré-remplis. Essaie aussi <strong>leila.haddad@nadhem.tn</strong> (enseignante) — mot de passe <strong>demo1234</strong>.
          </Alert>
        )}
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <Field label="E-mail" error={errors.email?.message} required>
            {(a) => <Input {...a} type="email" autoComplete="email" inputMode="email" placeholder="prenom@ecole.tn" {...form.register("email")} />}
          </Field>
          <Field label="Mot de passe" error={errors.password?.message} required>
            {(a) => <PasswordInput {...a} autoComplete="current-password" {...form.register("password")} />}
          </Field>
          {formError &&
            (isUnverified(formError) ? (
              <Alert tone="warning" title="Compte pas encore activé">
                {formError} Ouvre le lien reçu par e-mail, puis reviens te connecter.
              </Alert>
            ) : (
              <Alert tone="error">{formError}</Alert>
            ))}
          <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
            Se connecter <ArrowRight aria-hidden />
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
