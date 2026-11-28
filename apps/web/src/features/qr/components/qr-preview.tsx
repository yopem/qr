import * as stylex from "@stylexjs/stylex"
import { ScanIcon } from "lucide-react"
import { useId, useRef, useState } from "react"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Input } from "@/components/ui/input"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { Wrap } from "@/components/ui/wrap"
import {
  downloadArtwork,
  hasScanContrast,
  qrArtwork,
} from "@/features/qr/artwork"

import { editorStyles } from "./editor-layout"

const styles = stylex.create({
  image: {
    display: "block",
    width: "100%",
    maxWidth: "13.5rem",
    marginInline: "auto",
    height: "auto",
  },
})

export function QrPreview({
  payload,
  emptyText,
}: {
  payload: string | null
  emptyText: string
}) {
  const id = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [dark, setDark] = useState("#141824")
  const [light, setLight] = useState("#ffffff")
  const [label, setLabel] = useState("")
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState("")
  const artwork = payload ? qrArtwork(payload) : null
  const scanContrast = hasScanContrast(dark, light)
  const caption = label.trim()

  const captionHeight =
    artwork && caption ? Math.ceil(artwork.width * 0.125) : 0

  const height = artwork ? artwork.width + captionHeight : 0
  const scale = artwork ? Math.ceil(1024 / artwork.width) : 1

  async function download(format: "svg" | "png") {
    if (!svgRef.current || !scanContrast || exporting) return
    setExportMessage("")
    setExporting(true)

    try {
      await downloadArtwork(svgRef.current, format)
      setExportMessage(`${format.toUpperCase()} download started.`)
    } catch {
      setExportMessage(`Could not download ${format.toUpperCase()}. Try again.`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card render={<section />} aria-labelledby={`${id}-preview`}>
      <CardPanel>
        <Stack>
          <Heading id={`${id}-preview`}>QR preview</Heading>
          <Box className="qr-preview-stage" data-visual="">
            {artwork ? (
              <Box className="qr-preview-art">
                <svg
                  ref={svgRef}
                  xmlns="http://www.w3.org/2000/svg"
                  width={artwork.width * scale}
                  height={height * scale}
                  viewBox={`0 0 ${artwork.width} ${height}`}

                  {...stylex.props(styles.image)}
                >
                  <title>Generated QR code</title>
                  <rect width={artwork.width} height={height} fill={light} />
                  <path d={artwork.path} fill={dark} />
                  {caption && (
                    <text
                      x={artwork.width / 2}
                      y={artwork.width + captionHeight * 0.44}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontFamily="monospace"
                      fontSize={artwork.width * 0.032}
                      fontWeight="bold"
                      fill={dark}
                    >
                      {caption}
                    </text>
                  )}
                </svg>
              </Box>
            ) : (
              <output className="qr-preview-empty">
                <ScanIcon aria-hidden="true" size={52} strokeWidth={1.25} />
                {payload
                  ? "This content does not fit in a QR code. Use less text."
                  : emptyText}
              </output>
            )}
          </Box>
          <HStack>
            <Field xstyle={editorStyles.field}>
              <FieldLabel htmlFor={`${id}-dark`}>Dark color</FieldLabel>
              <Input
                id={`${id}-dark`}
                type="color"
                value={dark}
                onChange={(event) => setDark(event.currentTarget.value)}
              />
            </Field>
            <Field xstyle={editorStyles.field}>
              <FieldLabel htmlFor={`${id}-light`}>Light color</FieldLabel>
              <Input
                id={`${id}-light`}
                type="color"
                value={light}
                onChange={(event) => setLight(event.currentTarget.value)}
              />
            </Field>
          </HStack>
          <Field xstyle={editorStyles.field}>
            <FieldLabel htmlFor={`${id}-label`}>
              Brand label (optional)
            </FieldLabel>
            <Input
              id={`${id}-label`}
              autoComplete="off"
              maxLength={24}
              value={label}
              onChange={(event) => setLabel(event.currentTarget.value)}
            />
          </Field>
          {!scanContrast && (
            <Text role="alert">
              Choose a darker code and a lighter background for reliable scans.
            </Text>
          )}
          <Wrap>
            <Button
              variant="outline"
              disabled={!artwork || !scanContrast || exporting}
              onClick={() => void download("svg")}
            >
              Download SVG
            </Button>
            <Button
              variant="outline"
              disabled={!artwork || !scanContrast || exporting}
              onClick={() => void download("png")}
            >
              Download PNG
            </Button>
          </Wrap>
          <output>{exporting ? "Preparing download…" : exportMessage}</output>
        </Stack>
      </CardPanel>
    </Card>
  )
}
