import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import { getGlobalStartContext } from "@tanstack/react-start"
import { z } from "zod"

import { initializeAnalytics } from "@/lib/analytics"
import { registerPwa } from "@/lib/pwa"
import { routeTree } from "@/routeTree.gen"

const serverContextSchema = z.object({ nonce: z.string() })

export function getRouter() {
  const queryClient = new QueryClient()
  const context = getGlobalStartContext()
  const nonce = serverContextSchema.safeParse(context).data?.nonce

  const router = createRouter({
    ssr: { nonce },
    routeTree,
    context: { queryClient },
    defaultPreload: "intent",
    defaultPendingComponent: RoutePending,
    scrollRestoration: true,
  })

  if (typeof window !== "undefined") {
    const trackPageView = initializeAnalytics()

    if (trackPageView) {
      trackPageView(window.location.pathname)
    }

    router.subscribe("onResolved", ({ fromLocation, toLocation }) => {
      trackPageView?.(toLocation.pathname)

      if (fromLocation && fromLocation.pathname !== toLocation.pathname) {
        document.getElementById("page-content")?.focus({ preventScroll: true })
      }
    })
    registerPwa()
  }

  return router
}

export function RoutePending() {
  return <output>Loading page…</output>
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
