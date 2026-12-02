import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Absolute base: pages live at real paths (/interviews/IIM-A), so assets must load from the site root.
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
});
