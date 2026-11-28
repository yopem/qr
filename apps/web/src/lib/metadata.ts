import { publicConfig } from "@qr/env/client"

export const canonicalHome =
  publicConfig.isProduction && publicConfig.publicOrigin
    ? new URL("/", publicConfig.publicOrigin).href
    : undefined
