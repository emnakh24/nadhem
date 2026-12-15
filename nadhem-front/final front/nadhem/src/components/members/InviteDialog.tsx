import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { ApiError, errorMessage } from "@/api/client";
import { useCreateInvitation } from "@/hooks/useMembres";
import { invitationSchema, type InvitationForm } from "@/lib/schemas";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY: InvitationForm = { email: "", role: "MEMBRE" };

/** Invitation par e-mail. Le rôle RESPONSABLE est refusé par le serveur : seuls Membre et Enseignant sont proposés. */
export function InviteDialog({ wsId, open, onOpenChange }: { wsId: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  const create = useCreateInvitation(wsId);
  const form = useForm<InvitationForm>({ resolver: zodResolver(invitationSchema), defaultValues: EMPTY });
  const { errors } = form.formState;

  useEffect(() => {
    if (!open) {
      form.reset(EMPTY);
      create.reset();
    }
    // reset à la fermeture uniquement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = form.handleSubmit((values) =>
    create.mutate(
      { email: values.email.trim(), role: values.role },
      {
        onSuccess: () => onOpenChange(false),
        onError: (e) => {
          if (e instanceof ApiError && e.field === "email") form.setError("email", { message: e.fieldMessage });
        },
      },
    ),
  );

  const rootError = create.error && !(create.error instanceof ApiError && create.error.field === "email") ? errorMessage(create.error) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Inviter dans l'espace</DialogTitle>
          <DialogDescription>La personne reçoit un lien par e-mail. Elle doit se connecter (ou créer un compte) pour accepter.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          {rootError && <Alert tone="error">{rootError}</Alert>}
          <Field label="Adresse e-mail" required error={errors.email?.message}>
            {(a) => <Input {...a} type="email" autoFocus autoComplete="off" inputMode="email" placeholder="prenom.nom@exemple.tn" {...form.register("email")} />}
          </Field>
          <Field label="Rôle" hint="Un enseignant suit le projet en lecture seule." error={errors.role?.message}>
            {(a) => (
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger {...a}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MEMBRE">Membre : peut tout modifier</SelectItem>
                      <SelectItem value="ENSEIGNANT">Enseignant : lecture seule</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={create.isPending}>
              <Mail aria-hidden /> Envoyer l'invitation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
