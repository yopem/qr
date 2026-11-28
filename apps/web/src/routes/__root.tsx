import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@/styles/styles.css"

import type { QueryClient } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { CSPProvider } from "@base-ui/react/csp-provider"
import * as stylex from "@stylexjs/stylex"
import { QueryClientProvider } from "@tanstack/react-query"
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"
import { QrCodeIcon } from "lucide-react"

import { AnalyticsPreference } from "@/components/analytics-preference"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { ToastProvider } from "@/components/ui/toast"
import { editorStyles } from "@/features/qr/components/editor-layout"
import { canonicalHome } from "@/lib/metadata"
import { rootStyles, tokens } from "@/styles/tokens.stylex"

const title = "Yopem QR — QR code generator"

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title },
        { name: "theme-color", content: "#ffffff" },
        ...(canonicalHome
          ? [
              {
                property: "og:image",
                content: new URL("/icons/qr-512.png", canonicalHome).href,
              },
              {
                name: "twitter:image",
                content: new URL("/icons/qr-512.png", canonicalHome).href,
              },
            ]
          : []),
      ],
      links: [
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "icon", href: "/icons/qr-192.png", type: "image/png" },
        { rel: "apple-touch-icon", href: "/icons/qr-192.png" },
      ],
    }),
    component: RootContent,
    shellComponent: RootDocument,
    errorComponent: RouteError,
    notFoundComponent: RouteNotFound,
  },
)

export function RootContent() {
  const { queryClient } = Route.useRouteContext()

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <Outlet />
      </ToastProvider>
    </QueryClientProvider>
  )
}

export function RootDocument({ children }: { children: ReactNode }) {
  const nonce = useRouter().options.ssr?.nonce

  const isLogin = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId === "/auth/login/",
  })

  return (
    <html lang="en" data-type="software" {...stylex.props(rootStyles.html)}>
      <head>
        <HeadContent />
      </head>
      <body {...stylex.props(rootStyles.body)}>
        <CSPProvider nonce={nonce}>
          {!isLogin && (
            <>
              <a href="#page-content" {...stylex.props(styles.skipLink)}>
                Skip to content
              </a>
              <header className="qr-shell-header">
                <Container xstyle={editorStyles.shell} className="wrap">
                  <HStack className="qr-wordmark">
                    <QrCodeIcon aria-hidden="true" size={20} />
                    Yopem QR
                  </HStack>
                </Container>
              </header>
            </>
          )}
          <main id="page-content" tabIndex={-1}>
            {children}
          </main>
          <footer className="qr-shell-footer" hidden={isLogin}>
            <Container xstyle={editorStyles.shell} className="wrap">
              <AnalyticsPreference />
              <div id="pwa-update" hidden>
                <output>An app update is available.</output>
                <Button id="apply-pwa-update" variant="outline">
                  Reload to update
                </Button>
              </div>
            </Container>
          </footer>
        </CSPProvider>
        <Scripts />
      </body>
    </html>
  )
}

export function RouteNotFound() {
  return (
    <RouteFeedback title="Page not found">
      Check the address or return to the QR editor.
    </RouteFeedback>
  )
}

export function RouteError() {
  return (
    <RouteFeedback title="This page could not load">
      Reload the page or return to the QR editor.
    </RouteFeedback>
  )
}

export function RouteFeedback({
  title: heading,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Container>
      <section {...stylex.props(styles.feedback)}>
        <Stack>
          <Heading render={<h1>{heading}</h1>} />
          <Text>{children}</Text>
          <Button variant="outline" render={<Link to="/" reloadDocument />}>
            Return to the QR editor
          </Button>
        </Stack>
      </section>
    </Container>
  )
}

const styles = stylex.create({
  feedback: {
    paddingBlock: "3rem",
  },
  skipLink: {
    position: "fixed",
    insetBlockStart: 12,
    insetInlineStart: 12,
    zIndex: 100,
    padding: 12,
    backgroundColor: tokens["--background"],
    color: tokens["--foreground"],
    transform: { default: "translateY(-200%)", ":focus": "translateY(0)" },
  },
})
