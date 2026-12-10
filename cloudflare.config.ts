import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { bindings, defineConfig } from "cf/config";
import { loadEnv } from "vite";

const optionalOverrides = [
  "GOOGLE_AI_MODEL_ID",
  "RATE_LIMITER_MAX_REQUESTS_PER_WINDOW",
  "RATE_LIMITER_WINDOW_MS",
  "RESUME_CACHE_DURATION",
  "RESUME_URL",
];

function getDevOverrides(
  mode: string | undefined
): Record<string, ReturnType<typeof bindings.secret>> {
  if (mode !== "development") {
    return {};
  }

  // Match the local runtime's precedence for .dev.vars and the Vite env files.
  const envDir = import.meta.dirname;
  const varsFile = [".dev.vars.development", ".dev.vars"]
    .map((name) => join(envDir, name))
    .find((path) => existsSync(path));
  const values = varsFile
    ? parseEnv(readFileSync(varsFile, "utf8"))
    : loadEnv(mode, envDir, optionalOverrides);

  return Object.fromEntries(
    optionalOverrides
      .filter((name) => values[name] !== undefined)
      .map((name) => [name, bindings.secret()])
  );
}

export default defineConfig(({ mode }) => ({
  worker: {
    name: "personal-website",
    compatibilityDate: "2026-08-04",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    observability: {
      enabled: true,
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        name: "personal-website",
        id: "2e8348e0-3fde-4361-9445-a77814e4fc6e",
      }),
      GOOGLE_API_KEY: bindings.secret(),
      MEDIA: bindings.r2({ name: "personal-website-media" }),
      ...getDevOverrides(mode),
    },
  },
}));
