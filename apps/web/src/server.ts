import { publicConfig } from "@qr/env/client"
import handler, { createServerEntry } from "@tanstack/react-start/server-entry"
import { nanoid } from "nanoid"

import { isBackendPath, isLoginPath } from "@/lib/backend-path"
import { canonicalHome } from "@/lib/metadata"

function searchDiscovery(request: Request, path: string) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } })
  }

  if (path === "/robots.txt") {
    const robots = canonicalHome
      ? `User-agent: *\nAllow: /\nDisallow: /api\nDisallow: /auth\nAllow: /auth/login\nDisallow: /r/\nSitemap: ${new URL("/sitemap.xml", canonicalHome).href}\n`
      : "User-agent: *\nDisallow: /\n"

    return new Response(request.method === "HEAD" ? null : robots, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${canonicalHome ? `<url><loc>${canonicalHome}</loc></url>` : ""}</urlset>`

  return new Response(request.method === "HEAD" ? null : xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  })
}

function contentSecurityPolicy(nonce: string) {
  const scriptSources = ["'self'", `'nonce-${nonce}'`]
  const analyticsConnections: string[] = []

  if (publicConfig.analyticsEnabled === "true") {
    if (publicConfig.gaMeasurementId) {
      scriptSources.push("https://www.googletagmanager.com")
      analyticsConnections.push(
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
        "https://www.googletagmanager.com",
      )
    }

    if (publicConfig.umamiScriptUrl && publicConfig.umamiWebsiteId) {
      const origin = new URL(publicConfig.umamiScriptUrl).origin
      scriptSources.push(origin)
      analyticsConnections.push(origin)
    }
  }

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob: ${analyticsConnections.join(" ")}`,
    "font-src 'self'",
    `connect-src ${["'self'", ...analyticsConnections].join(" ")}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ")
}

export default createServerEntry({
  async fetch(request, options) {
    const path = new URL(request.url).pathname
    const requestId = nanoid()
    const nonce = nanoid()
    const discovery = path === "/robots.txt" || path === "/sitemap.xml"
    let response: Response

    if (discovery) {
      response = searchDiscovery(request, path)
    } else if (isBackendPath(path)) {
      response = Response.json(
        { error: "Backend route is unavailable", request_id: requestId },
        { status: 404 },
      )
    } else {
      response = await handler.fetch(request, {
        ...options,
        context: { ...options?.context, nonce },
      })
    }

    const headers = new Headers(response.headers)
    headers.set("X-Request-ID", requestId)
    headers.set("X-Content-Type-Options", "nosniff")
    headers.set(
      "Referrer-Policy",
      isLoginPath(path) || /^\/(login|dashboard)(\/|$)/i.test(path)
        ? "no-referrer"
        : "strict-origin-when-cross-origin",
    )
    headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    )
    headers.set("Cache-Control", "no-store")

    if (publicConfig.isProduction)
      headers.set("Content-Security-Policy", contentSecurityPolicy(nonce))

    if (!canonicalHome || (path !== "/" && !discovery))
      headers.set("X-Robots-Tag", "noindex, nofollow")

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  },
})
