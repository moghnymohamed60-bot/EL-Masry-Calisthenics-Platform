import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const backend = "http://127.0.0.1:4000";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@shared": path.resolve(import.meta.dirname, "../shared"),
    },
  },
  build: {
    // The content security policy does not allow fonts from data: URLs.
    assetsInlineLimit: 0,
  },
  server: {
    port: 3000,
    // The Host header is kept, because the API compares it with the page's origin.
    proxy: { "/api": { target: backend }, "/uploads": { target: backend } },
  },
});
