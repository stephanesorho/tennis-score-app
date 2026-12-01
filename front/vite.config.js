import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "build", emptyOutDir: true },
  server: {
    fs: { allow: [".."] },                       // shared/score.js lives one level up
    proxy: { "/api": "http://localhost:3001" },
  },
});
