import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import { errorMessage } from "@/api/client";
import { cn } from "@/lib/cn";

/**
 * Gestion systématique des états chargement / erreur / vide pour une requête.
 * `children` n'est rendu qu'avec des données.
 */
interface QueryStateProps<T> {
  query: { data: T | undefined; isLoading: boolean; error: Error | null; refetch: () => unknown };
  /** Considère les données comme vides (liste vide, etc.). */
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  loading?: ReactNode;
  children: (data: T) => ReactNode;
}

export function QueryState<T>({ query, isEmpty, empty, loading, children }: QueryStateProps<T>) {
  if (query.isLoading) return <>{loading ?? <LoadingBlock />}</>;
  if (query.error && query.data === undefined) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data === undefined) return <>{loading ?? <LoadingBlock />}</>;
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyBlock title="Rien pour l'instant" />}</>;
  return <>{children(query.data)}</>;
}

export function LoadingBlock({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("space-y-3", className)}>
      <span className="sr-only">Chargement…</span>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton h-14" style={{ opacity: 1 - i * 0.2 }} />
      ))}
    </div>
  );
}

export function ErrorBlock({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4", className)}>
      <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
      <div className="flex-1 space-y-2">
        <p className="font-medium text-foreground">Impossible de charger ces données</p>
        <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <RotateCw aria-hidden className="h-4 w-4" /> Réessayer
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyBlock({ title, description, action, className }: { title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center", className)}>
      <Inbox aria-hidden className="h-8 w-8 text-brand-secondary" />
      <p className="font-display text-lg">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
