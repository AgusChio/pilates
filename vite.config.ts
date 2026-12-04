import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // En GitHub Pages el sitio vive en /pilates/
  base: process.env.GITHUB_PAGES ? "/pilates/" : "/",
  plugins: [react(), tailwindcss()],
});
