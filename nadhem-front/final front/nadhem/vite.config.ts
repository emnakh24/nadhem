import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5173, // le backend autorise le CORS pour ce port
    strictPort: true,
  },
  preview: { port: 5173, strictPort: true },
  build: {
    target: "es2020",
    sourcemap: true,
    rollupOptions: {
      output: {
        // La 3D et le mouvement sont isolés pour ne pas alourdir le chargement initial de l'app.
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          query: ["@tanstack/react-query", "zustand"],
          motion: ["gsap", "@gsap/react", "lenis"],
          three: ["three", "@react-three/fiber", "@react-three/drei"],
          rapier: ["@react-three/rapier"],
          dnd: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"],
        },
      },
    },
  },
});
