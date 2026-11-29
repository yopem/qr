import { publicConfig } from "@qr/env/client"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"

import { Box } from "@/components/ui/box"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { Text } from "@/components/ui/text"
import { editorStyles } from "@/features/qr/components/editor-layout"
import { LocalEditor } from "@/features/qr/components/local-editor"

const editorSearch = z.object({
  mode: z.literal("dynamic").optional().catch(undefined),
})

export const Route = createFileRoute("/")({
  validateSearch: editorSearch,
  beforeLoad: ({ search }) => {
    if (search.mode === "dynamic")
      redirect({ to: "/dashboard", replace: true, throw: true })
  },
  component: QrStudio,
  head: () => {
    const title = "Yopem QR Studio — Create and manage QR codes"

    const description =
      "Create a QR code on your device, export it as SVG or PNG, or save dynamic codes with editable destinations and scan counts."

    const canonical =
      publicConfig.isProduction && publicConfig.publicOrigin
        ? new URL("/", publicConfig.publicOrigin).href
        : undefined

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "page-type", content: "software" },
        { name: "site-kind", content: "software" },
        {
          name: "robots",
          content: canonical ? "index, follow" : "noindex, nofollow",
        },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Yopem QR" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(canonical ? [{ property: "og:url", content: canonical }] : []),
        { name: "twitter:card", content: "summary" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: canonical ? [{ rel: "canonical", href: canonical }] : [],
    }
  },
})

export function QrStudio() {
  return (
    <Box
      render={<section aria-labelledby="qr-title" />}
      data-enter=""
      className="hero qr-studio"
    >
      <Container xstyle={editorStyles.shell} className="wrap">
        <LocalEditor>
          <Box render={<header />} className="hero-text qr-studio-intro">
            <Heading
              id="qr-title"
              render={<h1>Create a QR code</h1>}
              className="qr-page-title qr-studio-title"
            />
            <Text className="qr-studio-description" tone="muted">
              Make QR codes for 7 content types, including links, Wi-Fi, and
              contacts.
            </Text>
          </Box>
        </LocalEditor>
      </Container>
    </Box>
  )
}
