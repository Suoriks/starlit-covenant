import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { createRequire } from "node:module";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";

const require = createRequire(import.meta.url);
const renderI18nPlugin = require("./scripts/babel-render-i18n.cjs");

function omitRuntimePngSources() {
  return {
    name: "omit-runtime-png-sources",
    apply: "build" as const,
    closeBundle() {
      const assetsDirectory = fileURLToPath(new URL("./dist/assets", import.meta.url));
      if (!existsSync(assetsDirectory)) return;
      for (const entry of readdirSync(assetsDirectory, { recursive: true, withFileTypes: true })) {
        if (entry.isFile() && entry.name.toLowerCase().endsWith(".png")) {
          rmSync(join(entry.parentPath, entry.name));
        }
      }
    }
  };
}

function modeSpecificCsp(command: "build" | "serve") {
  return {
    name: "mode-specific-csp",
    enforce: "pre" as const,
    transformIndexHtml(html: string) {
      const devConnect = command === "serve" ? " http://127.0.0.1:5174 ws://127.0.0.1:5174" : "";
      return html.replace("__STARLIT_DEV_CONNECT__", devConnect);
    }
  };
}

export default defineConfig(({ command }) => ({
  base: "./",
  plugins: [
    modeSpecificCsp(command),
    react({
      babel: {
        plugins: [renderI18nPlugin]
      }
    }),
    omitRuntimePngSources()
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  test: {
    environment: "jsdom",
    globals: true,
    coverage: {
      provider: "v8",
      include: ["src/game/**/*.ts"],
      exclude: ["src/game/types.ts"],
      reporter: ["text", "json-summary", "html"],
      thresholds: {
        // Baseline for the persistence/schema files not claimed by the stricter core glob below.
        statements: 65,
        branches: 45,
        functions: 80,
        lines: 65,
        // Keep the deterministic combat, progression, economy, and deck rules well exercised.
        "src/game/{actFourCombat,actThreeCombat,actTwoCombat,bossPhase,combat,combatPassives,combatPresentation,deckAnalysis,energyPenalty,gacha,progression,rng,rosterCombat}.ts": {
          statements: 85,
          branches: 74,
          functions: 88,
          lines: 85
        }
      }
    }
  },
  build: {
    target: "es2022",
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "i18n-dictionary",
              test: /src[\\/]i18n[\\/]ruEnDictionary\.generated\.ts$/,
              priority: 20
            },
            {
              name: "react-vendor",
              test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
              priority: 10
            },
            {
              name: "icons",
              test: /node_modules[\\/]lucide-react[\\/]/,
              priority: 5
            }
          ]
        }
      }
    }
  }
}));
