import { lazy, Suspense, type ComponentType, type LazyExoticComponent, type ReactElement } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { RedirectIfAuthenticated, RequireAuth, WorkspaceGate } from "@/components/layout/guards";
import { RouteError } from "@/components/layout/RouteError";
import { LoadingBlock } from "@/components/layout/QueryState";
import { NotFoundPage } from "@/pages/NotFoundPage";

/** Chaque page est un chunk séparé ; la 3D / le WebGL ne chargent qu'à la demande. */
function page(loader: () => Promise<{ default: ComponentType }>): ReactElement {
  const Component: LazyExoticComponent<ComponentType> = lazy(loader);
  return (
    <Suspense
      fallback={
        <div className="container py-16">
          <LoadingBlock />
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: "/", element: page(() => import("@/pages/LandingPage")) },
      {
        element: <RedirectIfAuthenticated />,
        children: [
          { path: "/login", element: page(() => import("@/pages/LoginPage")) },
          { path: "/register", element: page(() => import("@/pages/RegisterPage")) },
        ],
      },
      // Accessibles connecté ou non
      { path: "/verify", element: page(() => import("@/pages/VerifyPage")) },
      { path: "/invitation", element: page(() => import("@/pages/InvitationPage")) },
      {
        path: "/app",
        element: (
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        ),
        children: [
          { index: true, element: page(() => import("@/pages/WorkspacesPage")) },
          { path: "enseignant", element: page(() => import("@/pages/enseignant/EnseignantPage")) },
          { path: "enseignant/:id", element: page(() => import("@/pages/enseignant/SynthesePage")) },
          {
            path: "w/:id",
            element: (
              <WorkspaceGate>{page(() => import("@/pages/workspace/WorkspaceLayout"))}</WorkspaceGate>
            ),
            children: [
              { index: true, element: page(() => import("@/pages/workspace/OverviewPage")) },
              { path: "kanban", element: page(() => import("@/pages/workspace/KanbanPage")) },
              { path: "planning", element: page(() => import("@/pages/workspace/PlanningPage")) },
              { path: "jalons", element: page(() => import("@/pages/workspace/JalonsPage")) },
              { path: "risques", element: page(() => import("@/pages/workspace/RisquesPage")) },
              { path: "demarrage", element: page(() => import("@/pages/workspace/DemarragePage")) },
              { path: "charte", element: page(() => import("@/pages/workspace/ChartePage")) },
              { path: "simulateur", element: page(() => import("@/pages/workspace/SimulateurPage")) },
              { path: "decision-lab", element: page(() => import("@/pages/workspace/DecisionLabPage")) },
              { path: "rapport", element: page(() => import("@/pages/workspace/RapportPage")) },
              { path: "copilot", element: page(() => import("@/pages/workspace/CopilotPage")) },
              { path: "notes", element: page(() => import("@/pages/workspace/NotesPage")) },
              { path: "membres", element: page(() => import("@/pages/workspace/MembresPage")) },
              { path: "*", element: <NotFoundPage /> },
            ],
          },
          { path: "w", element: <Navigate to="/app" replace /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
