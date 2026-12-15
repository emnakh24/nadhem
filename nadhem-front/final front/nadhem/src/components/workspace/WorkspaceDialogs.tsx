import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { ApiError } from "@/api/client";
import type { Workspace } from "@/api/types";
import { useCreateWorkspace, useDeleteWorkspace, useUpdateWorkspace } from "@/hooks/useWorkspaces";
import { workspaceSchema, type WorkspaceForm } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface DialogState {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Création d'un espace ; ouvre le parcours de démarrage de l'espace créé. */
export function CreateWorkspaceDialog({ open, onOpenChange }: DialogState) {
  const create = useCreateWorkspace();
  const navigate = useNavigate();
  const form = useForm<WorkspaceForm>({ resolver: zodResolver(workspaceSchema), defaultValues: { nom: "" } });

  useEffect(() => {
    if (!open) form.reset({ nom: "" });
  }, [open, form]);

  const onSubmit = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: (ws) => {
        onOpenChange(false);
        // Le responsable commence par le cadrage : charte SMART, méthode, puis le travail
        navigate(`/app/w/${ws.id}/demarrage`);
      },
      onError: (e) => {
        if (e instanceof ApiError && e.status === 400) form.setError("nom", { message: e.fieldMessage });
      },
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel espace</DialogTitle>
          <DialogDescription>Un espace réunit l'équipe, le tableau, la charte et le planning d'un projet. Tu en seras responsable.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <Field label="Nom de l'espace" error={form.formState.errors.nom?.message} required hint="Ex. « PFE — Application de covoiturage »">
            {(a) => <Input {...a} autoFocus autoComplete="off" maxLength={100} {...form.register("nom")} />}
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={create.isPending}>
              Créer l'espace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Renommer l'espace (responsable). */
export function RenameWorkspaceDialog({ open, onOpenChange, workspace }: DialogState & { workspace: Pick<Workspace, "id" | "nom"> }) {
  const update = useUpdateWorkspace(workspace.id);
  const form = useForm<WorkspaceForm>({ resolver: zodResolver(workspaceSchema), defaultValues: { nom: workspace.nom } });

  useEffect(() => {
    if (open) form.reset({ nom: workspace.nom });
  }, [open, workspace.nom, form]);

  const onSubmit = form.handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: () => onOpenChange(false),
      onError: (e) => {
        if (e instanceof ApiError && e.status === 400) form.setError("nom", { message: e.fieldMessage });
      },
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renommer l'espace</DialogTitle>
          <DialogDescription>Le nouveau nom sera visible par tous les membres et l'enseignant.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <Field label="Nom de l'espace" error={form.formState.errors.nom?.message} required>
            {(a) => <Input {...a} autoFocus autoComplete="off" maxLength={100} {...form.register("nom")} />}
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={update.isPending}>
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Suppression définitive de l'espace (responsable). */
export function DeleteWorkspaceDialog({ open, onOpenChange, workspace }: DialogState & { workspace: Pick<Workspace, "id" | "nom"> }) {
  const remove = useDeleteWorkspace();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState("");
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(o) => {
        setConfirmText("");
        onOpenChange(o);
      }}
      destructive
      title={`Supprimer « ${workspace.nom} » ?`}
      description="Cartes, charte, jalons, risques, notes et membres seront définitivement supprimés. Cette action est irréversible."
      confirmLabel="Supprimer l'espace"
      confirmDisabled={confirmText.trim() !== workspace.nom.trim()}
      pending={remove.isPending}
      onConfirm={() => {
        if (confirmText.trim() !== workspace.nom.trim()) return;
        remove.mutate(workspace.id, {
          onSuccess: () => {
            onOpenChange(false);
            navigate("/app", { replace: true });
          },
        });
      }}
    >
      <Field label="Tape le nom de l'espace pour confirmer">
        {(a) => <Input {...a} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" placeholder={workspace.nom} />}
      </Field>
    </ConfirmDialog>
  );
}
