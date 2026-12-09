// @ts-check

import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { d1, r2 } from "@emdash-cms/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";
import icon from "astro-icon";
import emdash from "emdash/astro";
import svgr from "vite-plugin-svgr";

// https://astro.build/config
export default defineConfig({
  site: "https://edwardvaisman.ca",
  trailingSlash: "never",

  // The dev toolbar overlays the dock and intercepts Playwright clicks.
  devToolbar: {
    enabled: !process.env.PLAYWRIGHT_TEST,
  },

  vite: {
    plugins: [tailwindcss(), svgr({ include: "**/*.svg?react" })],
    // EmDash writes declarations on startup. They do not affect runtime modules.
    server: { watch: { ignored: ["**/emdash-env.d.ts"] } },
    ssr: {
      optimizeDeps: {
        // workerd's module runner does not define `module`/`require` as
        // globals, so externalized CJS deps (e.g. `debug` via astro-icon,
        // `picomatch` via astro's glob loader) crash dev with "module is not
        // defined" unless pre-bundled. Clear node_modules/.vite and .astro
        // when changing this list.
        include: [
          "astro/zod",
          "astro/env/runtime",
          "astro/assets/services/noop",
          "astro-seo",
          "astro-icon/components",
          "debug",
          "picomatch",
          "tinyglobby",
          // Pre-bundle these together so the first SSR request does not
          // restart the module runner midway through rendering.
          "@emdash-cms/cloudflare/db/d1",
          "@emdash-cms/cloudflare/storage/r2",
          "@google/genai",
          "emdash",
          "emdash/media/local-runtime",
          "emdash/ui",
          "emdash/middleware",
          "emdash/middleware/auth",
          "emdash/middleware/redirect",
          "emdash/middleware/request-context",
          "emdash/middleware/setup",
          "emdash/runtime",
          "@astrojs/cloudflare/entrypoints/server",
        ],
      },
    },
  },

  env: {
    schema: {
      GOOGLE_API_KEY: envField.string({ context: "server", access: "secret" }),
      GOOGLE_AI_MODEL_ID: envField.string({
        context: "server",
        access: "secret",
        default: "gemini-3.5-flash-lite",
      }),
      RESUME_URL: envField.string({
        context: "server",
        access: "secret",
        default:
          "https://raw.githubusercontent.com/eddyv/awesome_cv/main/cv.pdf",
      }),
      RESUME_CACHE_DURATION: envField.number({
        context: "server",
        access: "secret",
        default: 1000 * 60 * 60,
      }),
      RATE_LIMITER_WINDOW_MS: envField.number({
        context: "server",
        access: "secret",
        default: 15 * 60 * 1000,
      }),
      RATE_LIMITER_MAX_REQUESTS_PER_WINDOW: envField.number({
        context: "server",
        access: "secret",
        default: 100,
      }),
    },
  },

  integrations: [
    // Local dev uses miniflare's local D1/R2 simulation (state lives in
    // .cloudflare/state/); production provisioning is a separate deploy step.
    emdash({
      database: d1({ binding: "DB" }),
      storage: r2({ binding: "MEDIA" }),
    }),
    react(),
    sitemap(),
    icon({
      include: {
        mdi: [
          "apple",
          "spotify",
          "github",
          "file-pdf-box",
          "console",
          "email",
          "linkedin",
        ],
      },
    }),
  ],

  output: "server",
  adapter: cloudflare({
    imageService: "passthrough",
  }),
});
