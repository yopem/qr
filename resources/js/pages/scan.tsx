import type { ChangeEvent } from "react"

import { Head } from "@inertiajs/react"
import * as stylex from "@stylexjs/stylex"
import jsQR from "jsqr"
import {
  CopyIcon,
  ExternalLinkIcon,
  ImagePlusIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useRef, useState } from "react"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { Text } from "@/components/ui/text"
import { useEventCallback } from "@/hooks/use-event-callback"
import { QrLayout } from "@/layouts/qr-layout"
import { tokens } from "@/styles/tokens.stylex"

interface Props {
  authEnabled: boolean
  canonicalUrl: string
}

const maxBytes = 10 * 1024 * 1024

const maxDimension = 4096

const description = "Decode a QR code from an image privately in your browser."

async function decodeImage(file: File) {
  const image = await createImageBitmap(file)

  try {
    if (image.width > maxDimension || image.height > maxDimension) {
      return {
        result: null,
        status: "Image dimensions must be 4096 × 4096 pixels or smaller.",
      }
    }

    const canvas = document.createElement("canvas")
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext("2d", { willReadFrequently: true })

    if (!context) throw new Error("Canvas unavailable")
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, image.width, image.height)
    const code = jsQR(pixels.data, pixels.width, pixels.height)

    return code
      ? { result: code.data, status: "QR code decoded." }
      : {
          result: null,
          status: "No QR code found. Try a clear, well-lit image.",
        }
  } finally {
    image.close()
  }
}

export function Scan({ authEnabled, canonicalUrl }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef(0)
  const [result, setResult] = useState<string | null>(null)
  const [status, setStatus] = useState("")

  const [setFileInput] = useState(() => (input: HTMLInputElement | null) => {
    inputRef.current = input
  })

  const selectImage = useEventCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ""

      if (!file) return

      const request = ++requestRef.current
      setResult(null)
      setStatus("")

      if (!file.type.startsWith("image/")) {
        setStatus("Choose an image file, such as PNG or JPEG.")

        return
      }

      if (file.size > maxBytes) {
        setStatus("This image is too large. Choose a file under 10 MB.")

        return
      }

      setStatus("Reading image…")

      try {
        const decoded = await decodeImage(file)

        if (request !== requestRef.current) return
        setResult(decoded.result)
        setStatus(decoded.status)
      } catch {
        if (request === requestRef.current) {
          setStatus("Could not read this image. Try another image file.")
        }
      }
    },
  )

  const copyResult = useEventCallback(async () => {
    if (result === null) return
    const request = requestRef.current

    try {
      await navigator.clipboard.writeText(result)

      if (request === requestRef.current) setStatus("Text copied to clipboard.")
    } catch {
      if (request === requestRef.current) {
        setStatus("Could not copy. Select the text and copy it manually.")
      }
    }
  })

  const openPicker = useEventCallback(() => {
    inputRef.current?.click()
  })

  let safeUrl: string | null = null

  if (
    result &&
    /^https?:\/\//i.test(result) &&
    !/[\s\\]/.test(result) &&
    Array.from(result).every(
      (character) =>
        character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
    )
  ) {
    try {
      const url = new URL(result)

      if (
        (url.protocol === "https:" || url.protocol === "http:") &&
        !url.username &&
        !url.password
      ) {
        safeUrl = url.href
      }
    } catch {
      safeUrl = null
    }
  }

  return (
    <QrLayout active="scan" authEnabled={authEnabled}>
      <Head title="QR code scanner | Yopem QR">
        <meta property="og:type" content="website" />
        <meta property="og:title" content="QR code scanner | Yopem QR" />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta
          property="og:image"
          content={new URL("/og.png", canonicalUrl).href}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="QR code scanner | Yopem QR" />
        <meta name="twitter:description" content={description} />
        <meta
          name="twitter:image"
          content={new URL("/og.png", canonicalUrl).href}
        />
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
      </Head>
      <Box render={<div {...stylex.props(styles.page)} />}>
        <Box render={<header {...stylex.props(styles.intro)} />}>
          <Heading
            render={
              <h1 id="page-heading" tabIndex={-1}>
                Scan a QR code
              </h1>
            }
          />
          <Text tone="muted">
            Choose an image to read the QR code inside it.
          </Text>
        </Box>
        <Box
          render={
            <section
              aria-label="Upload QR image"
              {...stylex.props(styles.upload)}
            />
          }
        >
          <Box render={<div {...stylex.props(styles.icon)} />}>
            <ImagePlusIcon aria-hidden="true" size={24} />
          </Box>
          <Heading render={<h2>Choose an image</h2>} />
          <Text tone="muted">
            PNG, JPEG, or another image format · Up to 10 MB
          </Text>
          <input
            ref={setFileInput}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            {...stylex.props(styles.file)}
            onChange={selectImage}
          />
          <Button
            type="button"
            aria-describedby="scan-help"
            onClick={openPicker}
          >
            Select image
          </Button>
          <Text id="scan-help" tone="muted" size="small">
            Maximum dimensions: 4096 × 4096 pixels.
          </Text>
        </Box>
        <Box render={<div {...stylex.props(styles.privacy)} />}>
          <ShieldCheckIcon aria-hidden="true" size={18} />
          <Text tone="muted" size="small">
            Your image stays on your device. Nothing is uploaded.
          </Text>
        </Box>
        <output aria-live="polite" {...stylex.props(styles.status)}>
          {status}
        </output>
        {result !== null && (
          <Box
            render={
              <section
                aria-labelledby="scan-result"
                {...stylex.props(styles.result)}
              />
            }
          >
            <Heading render={<h2 id="scan-result">Decoded text</h2>} />
            <Box render={<div {...stylex.props(styles.output)} />}>
              <Text variant="note">{result || "(Empty QR code)"}</Text>
            </Box>
            <Box render={<div {...stylex.props(styles.actions)} />}>
              <Button type="button" variant="outline" onClick={copyResult}>
                <CopyIcon aria-hidden="true" size={16} />
                Copy text
              </Button>
              {safeUrl && (
                <Button
                  variant="outline"
                  render={
                    <a
                      aria-label="Open link in a new tab"
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  <ExternalLinkIcon aria-hidden="true" size={16} />
                  Open link
                </Button>
              )}
            </Box>
          </Box>
        )}
      </Box>
    </QrLayout>
  )
}

export { Scan as default }

const styles = stylex.create({
  page: {
    color: tokens["--foreground"],
    fontFamily: tokens["--font-sans"],
    marginInline: "auto",
    maxWidth: "42rem",
    paddingBlock: "3rem",
    paddingInline: "1rem",
  },
  intro: { display: "grid", gap: "0.5rem", marginBottom: "2rem" },
  upload: {
    alignItems: "center",
    backgroundColor: tokens["--card"],
    borderColor: tokens["--border"],
    borderRadius: tokens["--radius-lg"],
    borderStyle: "dashed",
    borderWidth: 1,
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    paddingBlock: "3rem",
    paddingInline: "1.5rem",
    textAlign: "center",
  },
  icon: {
    alignItems: "center",
    backgroundColor: tokens["--secondary"],
    borderRadius: tokens["--radius-md"],
    display: "flex",
    height: "3rem",
    justifyContent: "center",
    width: "3rem",
  },
  file: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clipPath: "inset(50%)",
  },
  privacy: {
    alignItems: "center",
    display: "flex",
    gap: "0.5rem",
    justifyContent: "center",
    marginTop: "1rem",
  },
  status: {
    color: tokens["--muted-foreground"],
    minHeight: "1.5rem",
    marginBlock: "1rem",
    fontSize: "0.875rem",
  },
  result: {
    borderColor: tokens["--border"],
    borderRadius: tokens["--radius-lg"],
    borderStyle: "solid",
    borderWidth: 1,
    display: "grid",
    gap: "1rem",
    padding: "1.5rem",
  },
  output: {
    backgroundColor: tokens["--muted"],
    borderRadius: tokens["--radius-sm"],
    margin: 0,
    overflowWrap: "anywhere",
    padding: "1rem",
    whiteSpace: "pre-wrap",
  },
  actions: { display: "flex", flexWrap: "wrap", gap: "0.5rem" },
})
