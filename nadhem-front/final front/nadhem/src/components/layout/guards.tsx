import { useLayoutEffect, type ReactNode } from "react";
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { ApiError } from "@/api/client";
import { useIsAuthenticated } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { safeNextPath } from "@/lib/guards";
import { useWorkspaceStore } from "@/store/workspace";
import { ErrorBlock, LoadingBlock } from "./QueryState";
import { NotFoundPage } from "@/pages/NotFoundPage";

/** Routes protégées : sans jeton, redirige vers /login?next=<page demandée>. */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const authed = useIsAuthenticated();
  const location = useLocation();
  if (!authed) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <>{children ?? <Outlet />}</>;
}

/** Pages d'auth : un utilisateur déjà connecté est renvoyé vers ?next ou /app. */
export function RedirectIfAuthenticated({ children }: { children?: ReactNode }) {
  const authed = useIsAuthenticated();
  const location = useLocation();
  if (authed) {
    const next = new URLSearchParams(location.search).get("next");
    return <Navigate to={safeNextPath(next)} replace />;
  }
  return <>{children ?? <Outlet />}</>;
}

/**
 * Charge l'espace `:id`, enregistre le rôle courant (canWrite / canManage) dans le store,
 * puis rend les pages de l'espace. Gère 403 (pas membre) et 404.
 */
export function WorkspaceGate({ children }: { children?: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const wsId = id && /^\d+$/.test(id) ? Number(id) : null;
  const query = useWorkspace(wsId);
  const setCurrent = useWorkspaceStore((s) => s.setCurrent);
  const reset = useWorkspaceStore((s) => s.reset);
  const currentId = useWorkspaceStore((s) => s.workspaceId);

  useLayoutEffect(() => {
    if (query.data) setCurrent(query.data);
  }, [query.data, setCurrent]);
  useLayoutEffect(() => () => reset(), [reset]);

  if (wsId === null) return <NotFoundPage />;
  if (query.error && !query.data) {
    if (query.error instanceof ApiError && query.error.status === 404) return <NotFoundPage />;
    if (query.error instanceof ApiError && query.error.status === 403) {
      return (
        <div className="container max-w-xl py-24">
          <ErrorBlock error={new Error("Tu n'es pas membre de cet espace. Demande une invitation à son responsable.")} />
        </div>
      );
    }
    return (
      <div className="container max-w-xl py-24">
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (!query.data || currentId !== query.data.id) {
    return (
      <div className="container py-16">
        <LoadingBlock lines={4} />
      </div>
    );
  }
  return <>{children ?? <Outlet />}</>;
}
