import { create } from "zustand";
import type { CouleurSante } from "@/api/types";

/** État d'interface : thème, navigation, panneau de détail de carte, humeur du fond tissu. */

export type ThemePref = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const THEME_KEY = "nadhem-theme"; // partagée avec le script anti-flash d'index.html
const SIDEBAR_KEY = "nadhem-sidebar";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readTheme(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function resolve(pref: ThemePref): ResolvedTheme {
  if (pref !== "system") return pref;
  return typeof window !== "undefined" && window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
  if (meta) meta.content = theme === "dark" ? "#12060F" : "#FDF9FC";
}

interface UiState {
  theme: ThemePref;
  resolvedTheme: ResolvedTheme;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  /** Carte ouverte dans le panneau latéral (null = fermé). */
  openCardId: number | null;
  /** Santé du projet courant : pilote le fond tissu (null hors espace). */
  fabricMood: CouleurSante | null;
  /** Vrai quand une scène 3D a besoin du seul contexte WebGL : le tissu se met en repos. */
  fabricPaused: boolean;
  setFabricMood: (m: CouleurSante | null) => void;
  setFabricPaused: (p: boolean) => void;
  setTheme: (t: ThemePref) => void;
  toggleSidebar: () => void;
  setMobileNav: (open: boolean) => void;
  openCard: (id: number) => void;
  closeCard: () => void;
}

const initialTheme = readTheme();

export const useUiStore = create<UiState>((set) => ({
  theme: initialTheme,
  resolvedTheme: resolve(initialTheme),
  sidebarCollapsed: (() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === "1";
    } catch {
      return false;
    }
  })(),
  mobileNavOpen: false,
  openCardId: null,
  fabricMood: null,
  fabricPaused: false,
  setFabricMood: (fabricMood) => set({ fabricMood }),
  setFabricPaused: (fabricPaused) => set({ fabricPaused }),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* préférence non persistée */
    }
    const resolvedTheme = resolve(theme);
    applyTheme(resolvedTheme);
    set({ theme, resolvedTheme });
  },
  toggleSidebar: () =>
    set((s) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, s.sidebarCollapsed ? "0" : "1");
      } catch {
        /* préférence non persistée */
      }
      return { sidebarCollapsed: !s.sidebarCollapsed };
    }),
  setMobileNav: (mobileNavOpen) => set({ mobileNavOpen }),
  openCard: (openCardId) => set({ openCardId }),
  closeCard: () => set({ openCardId: null }),
}));

/** Suit le thème système quand la préférence est « system ». À appeler une fois au démarrage. */
export function initThemeListener(): () => void {
  applyTheme(useUiStore.getState().resolvedTheme);
  const mql = window.matchMedia(DARK_QUERY);
  const onChange = () => {
    const { theme } = useUiStore.getState();
    if (theme !== "system") return;
    const resolvedTheme = resolve("system");
    applyTheme(resolvedTheme);
    useUiStore.setState({ resolvedTheme });
  };
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}
