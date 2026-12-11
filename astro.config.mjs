import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages serves a project site under /<repo>/; set SITE_BASE in the deploy workflow.
export default defineConfig({
  site: process.env.SITE_URL || "https://filipeneves.github.io",
  base: process.env.SITE_BASE || "/",
  trailingSlash: "ignore",
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
