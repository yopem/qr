import { publicConfig } from "@qr/env/client"
import * as stylex from "@stylexjs/stylex"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { Box } from "@/components/ui/box"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Text } from "@/components/ui/text"
import { DynamicEditor } from "@/features/dynamic-codes/components/dynamic-editor"
import { editorStyles } from "@/features/qr/components/editor-layout"
import { LocalEditor } from "@/features/qr/components/local-editor"

const editorSearch = z.object({
  mode: z.literal("dynamic").optional().catch(undefined),
})

const styles = stylex.create({
  heading: {
    marginBlockEnd: "1.25rem",
  },
  panel: { marginBlockStart: "1rem" },
})

export const Route = createFileRoute("/")({
  validateSearch: editorSearch,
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
  const { mode } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <Box
      render={<section aria-labelledby="qr-title" />}
      data-enter=""
      className="qr-workspace"
    >
      <Container xstyle={editorStyles.shell} className="wrap">
        <Box render={<header />} xstyle={styles.heading}>
          <Heading id="qr-title" render={<h1>Create a QR code</h1>} />
          <Text>
            Make a QR code on this device and export it as SVG or PNG.
          </Text>
        </Box>
        <Tabs
          value={mode ?? "local"}
          onValueChange={(value) => {
            void navigate({
              search: { mode: value === "dynamic" ? "dynamic" : undefined },
            })
          }}
        >
          <TabsList aria-label="QR editor mode">
            <TabsTab value="local">Local code</TabsTab>
            <TabsTab value="dynamic">Dynamic codes</TabsTab>
          </TabsList>
          <TabsPanel value="local" keepMounted xstyle={styles.panel}>
            <LocalEditor />
          </TabsPanel>
          <TabsPanel value="dynamic" xstyle={styles.panel}>
            <DynamicEditor />
          </TabsPanel>
        </Tabs>
      </Container>
    </Box>
  )
}
