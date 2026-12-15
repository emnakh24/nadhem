import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { USE_MOCKS } from "@/lib/env";
import { App } from "./App";

async function enableMocks(): Promise<void> {
  if (!USE_MOCKS) return;
  const { worker } = await import("@/mocks/browser");
  await worker.start({
    onUnhandledRequest: "bypass",
    serviceWorker: { url: "/mockServiceWorker.js" },
    quiet: true,
  });
  console.info("%cnadhem · mode démo", "color:#7E3274;font-weight:600", "— données simulées par MSW (VITE_USE_MOCKS=true)");
}

const container = document.getElementById("root");
if (!container) throw new Error("Élément #root introuvable dans index.html");

void enableMocks().then(() => {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
