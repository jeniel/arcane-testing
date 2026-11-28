import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the API runs on :3000 and this dev server proxies to it.
// In production the API serves the built files from ./dist, same origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:3000", changeOrigin: true },
      "/files": { target: "http://localhost:3000", changeOrigin: true },
      "/health": { target: "http://localhost:3000", changeOrigin: true },
    },
  },
  build: { outDir: "dist" },
});