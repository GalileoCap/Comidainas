import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { cn } from "cn/vite"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"

export default defineConfig({
  // Served at the root of its own domain, comidainas.smplworks.net.
  base: "/",
  plugins: [
    // Writes the class-merging tables that src/lib/cn.ts loads, fitted to the classes in src.
    cn({ content: ["src/**/*.{ts,tsx}"], out: "generated/cn-tables.ts" }),
    react(),
    tailwindcss(),
    // The service worker precaches the whole build, so the app opens with no network (C1).
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Comidainas",
        short_name: "Comidainas",
        lang: "es-AR",
        start_url: ".",
        display: "standalone",
        theme_color: "#b03a34",
        background_color: "#faf2e0",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"] },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    testTimeout: 2000,
    // The sync server for the tests that call it (src/effects/api.test.ts).
    globalSetup: ["scripts/test-server.ts"],
    projects: [
      {
        extends: true,
        test: { name: "node", include: ["src/**/*.test.ts"], environment: "node" },
      },
      {
        extends: true,
        test: { name: "dom", include: ["src/**/*.test.tsx"], environment: "happy-dom" },
      },
    ],
  },
})
