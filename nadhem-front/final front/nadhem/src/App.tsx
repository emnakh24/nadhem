import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "react-router-dom";
import { queryClient } from "@/hooks/queryClient";
import { installSessionHandlers } from "@/lib/session";
import { initThemeListener } from "@/store/ui";
import { router } from "@/router";
import { Splash } from "@/components/brand/Splash";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

installSessionHandlers();

export function App() {
  useEffect(() => initThemeListener(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={250} skipDelayDuration={150}>
        <RouterProvider router={router} />
        <Toaster />
        <Splash />
      </TooltipProvider>
      {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
