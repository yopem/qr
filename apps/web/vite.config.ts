import type { Plugin } from "vite"

import babel from "@rolldown/plugin-babel"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"
import { z } from "zod"

const source = fileURLToPath(new URL("./src", import.meta.url))

function singleServiceWorkerOutput(): Plugin {
  return {
    name: "single-service-worker-output",
    config(config) {
      const output = config.build?.rolldownOptions?.output

      if (
        !output ||
        Array.isArray(output) ||
        output.inlineDynamicImports !== true
      )
        throw new Error("Unexpected service worker output configuration")

      delete output.inlineDynamicImports
      output.codeSplitting = false
    },
  }
}

const createStylexPostcss = z
  .function({
    input: [
      z.strictObject({
        cwd: z.string(),
        include: z.array(z.string()),
        babelConfig: z.record(z.string(), z.unknown()),
        useCSSLayers: z.boolean(),
      }),
    ],
    output: z.looseObject({
      postcssPlugin: z.literal("@stylexjs/postcss-plugin"),
    }),
  })
  .parse(createRequire(import.meta.url)("@stylexjs/postcss-plugin"))

export default defineConfig(({ command }) => {
  const stylexPlugins = [
    [
      "@stylexjs/babel-plugin",
      {
        aliases: { "@/*": [source + "/*"] },
        dev: command === "serve",
        runtimeInjection: false,
        treeshakeCompensation: true,
        unstable_moduleResolution: { type: "commonJS" },
      },
    ],
  ]

  const stylexPostcss = createStylexPostcss({
    cwd: fileURLToPath(new URL(".", import.meta.url)),
    include: ["src/**/*.{js,jsx,ts,tsx}"],
    babelConfig: {
      babelrc: false,
      parserOpts: { plugins: ["typescript", "jsx"] },
      plugins: stylexPlugins,
    },
    useCSSLayers: true,
  })

  return {
    envPrefix: "PUBLIC_",
    envDir: fileURLToPath(new URL("../..", import.meta.url)),
    server: {
      host: "localhost",
      port: 13002,
      strictPort: true,
    },
    resolve: { tsconfigPaths: true, alias: { "@": source } },
    plugins: [
      babel({
        plugins: [
          ["babel-plugin-react-compiler", { target: "19" }],
          ...stylexPlugins,
        ],
      }),
      tanstackStart(),
      nitro({
        preset: "bun",
        // Nitro handles these requests before Vite's development proxy.
        devProxy: {
          "/api": "http://127.0.0.1:18002",
          "/api/**": "http://127.0.0.1:18002",
          "/auth": "http://127.0.0.1:18002",
          "/auth/authorize": "http://127.0.0.1:18002",
          "/auth/callback": "http://127.0.0.1:18002",
          "/auth/logout": "http://127.0.0.1:18002",
          "/r": "http://127.0.0.1:18002",
          "/r/**": "http://127.0.0.1:18002",
          "/openapi.json": "http://127.0.0.1:18002",
          "/health": "http://127.0.0.1:18002",
          "/ready": "http://127.0.0.1:18002",
        },
        routeRules: {
          "/sw.js": {
            headers: {
              "Cache-Control": "no-cache",
              "Service-Worker-Allowed": "/",
            },
          },
        },
      }),
      viteReact(),
      ...VitePWA({
        strategies: "injectManifest",
        srcDir: "src/service-worker",
        outDir: ".output/public",
        filename: "sw.ts",
        registerType: "prompt",
        injectRegister: false,
        manifest: false,
        includeAssets: [
          "manifest.webmanifest",
          "offline.html",
          "offline.css",
          "icons/*.png",
        ],
        injectManifest: {
          buildPlugins: { vite: [singleServiceWorkerOutput()] },
          globPatterns: ["**/*.{js,css,woff2,png,svg}"],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        },
      }).map((plugin): Plugin => ({
        ...plugin,
        // Build the worker before Nitro records the public asset metadata.
        applyToEnvironment: (environment) => environment.name === "client",
      })),
    ],
    css: { postcss: { plugins: [stylexPostcss] } },
  }
})
