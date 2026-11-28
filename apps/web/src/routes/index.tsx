import { publicConfig } from "@qr/env/client"
import * as stylex from "@stylexjs/stylex"
import { createFileRoute } from "@tanstack/react-router"
import { QrCodeIcon } from "lucide-react"
import { z } from "zod"

import { CardHeader } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Text } from "@/components/ui/text"
import { DynamicEditor } from "@/features/dynamic-codes/components/dynamic-editor"
import { LocalEditor } from "@/features/qr/components/local-editor"

const editorSearch = z.object({
  mode: z.literal("dynamic").optional().catch(undefined),
})

const styles = stylex.create({
  shell: { inlineSize: "min(100%, 48rem)", marginBlock: "2rem" },
  panel: { marginBlockStart: "1.25rem" },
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
    <Container xstyle={styles.shell}>
      <CardHeader render={<header />}>
        <HStack>
          <QrCodeIcon aria-hidden="true" size={18} />
          <Text>Yopem QR</Text>
        </HStack>
        <Heading render={<h1>QR Studio</h1>} />
        <Text>
          Make a QR code that works offline, or save one whose destination you
          can change after printing.
        </Text>
      </CardHeader>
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
  )
}
