import { clientsClaim } from "workbox-core"
import {
  cleanupOutdatedCaches,
  matchPrecache,
  precacheAndRoute,
} from "workbox-precaching"
import { z } from "zod"

import { isBackendPath } from "@/lib/backend-path"

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: (string | { url: string; revision?: string | null })[]
}

precacheAndRoute(self.__WB_MANIFEST, { cleanURLs: false, directoryIndex: "" })

cleanupOutdatedCaches()

clientsClaim()

const updateMessage = z.object({ type: z.literal("SKIP_WAITING") })

self.addEventListener("message", (event) => {
  if (updateMessage.safeParse(event.data).success) void self.skipWaiting()
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (
    request.mode !== "navigate" ||
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    isBackendPath(url.pathname)
  )
    return

  event.respondWith(
    fetch(request).catch(async () => {
      const fallback = await matchPrecache("/offline.html")

      return fallback ?? Response.error()
    }),
  )
})
