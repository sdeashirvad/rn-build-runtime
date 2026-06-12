import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: "all",
    proxy: {
      "/events": "http://localhost:4321",
      "/api": "http://localhost:4321",
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
