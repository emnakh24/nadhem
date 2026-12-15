/** Configuration lue depuis les variables d'environnement Vite (voir .env.example). */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");

/** Mode démo : MSW intercepte toutes les requêtes /api/** avec des données simulées. */
export const USE_MOCKS: boolean = import.meta.env.VITE_USE_MOCKS === "true";
