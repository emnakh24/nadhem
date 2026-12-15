import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";
import { resetDb } from "./db";

export const worker = setupWorker(...handlers);

declare global {
  interface Window {
    /** Outils du mode démo, accessibles depuis la console du navigateur. */
    nadhemDemo?: { reset: () => void };
  }
}

window.nadhemDemo = {
  reset: () => {
    resetDb();
    window.location.reload();
  },
};
