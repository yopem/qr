import { z } from "zod"

declare global {
  interface ImportMetaEnv {
    readonly PUBLIC_ORIGIN?: string
    readonly PUBLIC_ANALYTICS_ENABLED?: string
    readonly PUBLIC_GA_MEASUREMENT_ID?: string
    readonly PUBLIC_UMAMI_SCRIPT_URL?: string
    readonly PUBLIC_UMAMI_WEBSITE_ID?: string
  }
}

const optionalText = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
)

const originSchema = z.url({ protocol: /^https?$/ }).refine((value) => {
  const url = new URL(value)

  return url.href === `${url.origin}/`
}, "Use an HTTP origin without credentials, a path, query, or fragment")

const publicConfigSchema = z
  .object({
    isProduction: z.boolean(),
    publicOrigin: z.preprocess(
      (value) => (value === "" ? undefined : value),
      originSchema.optional(),
    ),
    analyticsEnabled: z.enum(["true", "false"]).default("false"),
    gaMeasurementId: optionalText.pipe(
      z
        .string()
        .regex(/^G-[A-Z0-9]+$/)
        .optional(),
    ),
    umamiScriptUrl: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.url({ protocol: /^https$/ }).optional(),
    ),
    umamiWebsiteId: optionalText.pipe(z.uuid().optional()),
  })
  .refine(
    ({ isProduction, publicOrigin }) => {
      if (!isProduction) return true

      if (!publicOrigin) return false

      try {
        const origin = new URL(publicOrigin)

        return (
          origin.protocol === "https:" ||
          (origin.protocol === "http:" &&
            ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
        )
      } catch {
        return false
      }
    },
    {
      message:
        "Set PUBLIC_ORIGIN to an HTTPS origin or a local loopback origin",
      path: ["publicOrigin"],
    },
  )

export const publicConfig = publicConfigSchema.parse({
  isProduction: import.meta.env.PROD,
  publicOrigin: import.meta.env.PUBLIC_ORIGIN,
  analyticsEnabled: import.meta.env.PUBLIC_ANALYTICS_ENABLED,
  gaMeasurementId: import.meta.env.PUBLIC_GA_MEASUREMENT_ID,
  umamiScriptUrl: import.meta.env.PUBLIC_UMAMI_SCRIPT_URL,
  umamiWebsiteId: import.meta.env.PUBLIC_UMAMI_WEBSITE_ID,
})
