import { Head } from "@inertiajs/react"
import * as stylex from "@stylexjs/stylex"

import type { SavedCode } from "@/components/saved-codes"

import { QrStudio } from "@/components/qr-studio"
import { SavedCodes } from "@/components/saved-codes"
import { Box } from "@/components/ui/box"
import { Heading } from "@/components/ui/heading"
import { Text } from "@/components/ui/text"
import { QrLayout } from "@/layouts/qr-layout"

interface Props {
  canManageCodes: boolean
  codes?: SavedCode[]
  canonicalUrl: string
  signInEnabled: boolean
  socialImageUrl: string
}

const title = "QR code generator | Yopem QR"

const description =
  "Create QR codes for links, Wi-Fi, contacts, and text in your browser. Download PNG or SVG files, or create a dynamic code with an editable destination."

export function Welcome({
  canManageCodes,
  codes,
  canonicalUrl,
  signInEnabled,
  socialImageUrl,
}: Props) {
  return (
    <QrLayout active="create" authEnabled={signInEnabled}>
      <Head title={title}>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={socialImageUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={socialImageUrl} />
      </Head>
      <Box render={<div {...stylex.props(styles.intro)} />}>
        <Heading
          render={
            <h1 id="page-heading" tabIndex={-1}>
              Create a QR code
            </h1>
          }
        />
        <Text tone="muted">
          Static codes stay in your browser. Save a dynamic link to edit it
          later.
        </Text>
      </Box>
      <QrStudio canManageCodes={canManageCodes} codes={codes} />
      {canManageCodes && (
        <Box className={stylex.props(styles.saved).className}>
          {codes ? (
            <SavedCodes codes={codes} />
          ) : (
            <output>Loading saved codes…</output>
          )}
        </Box>
      )}
    </QrLayout>
  )
}

export { Welcome as default }

const styles = stylex.create({
  saved: { marginBlockStart: "3rem" },
  intro: { display: "grid", gap: "0.5rem", marginBlockEnd: "2rem" },
})
