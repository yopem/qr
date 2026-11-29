import type { Ref } from "react"

import * as stylex from "@stylexjs/stylex"
import { DownloadIcon, ScanIcon } from "lucide-react"
import { useId, useRef, useState } from "react"

import type { HeadingProps } from "@/components/ui/heading"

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
  demoPayload,
  headingFocus,
  emptyText,
}: {
  payload: string | null
  demoPayload?: string
  headingFocus?: Pick<HeadingProps, "ref" | "tabIndex">
  emptyText: string
}) {
  const id = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [dark, setDark] = useState("#141824")
  const [light, setLight] = useState("#ffffff")
  const [label, setLabel] = useState("")
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState("")
  const previewPayload = payload ?? demoPayload
  const artwork = previewPayload ? qrArtwork(previewPayload) : null
  const showingDemo = !payload && Boolean(demoPayload)
  const scanContrast = hasScanContrast(dark, light)
  const ready = Boolean(artwork && !showingDemo)
  const canExport = ready && scanContrast && !exporting
  const mode = showingDemo ? "Demo code" : artwork ? "Your code" : "No code"

  const exportIcon = demoPayload ? (
    <DownloadIcon aria-hidden="true" size={16} />
  ) : null

  const emptyMessage = payload
    ? "This content does not fit in a QR code. Use less text."
    : emptyText

  async function download(format: "svg" | "png") {
    if (!svgRef.current || !canExport) return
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
    <Card
      render={<section />}
      bordered={!demoPayload}
      aria-labelledby={`${id}-preview`}
      className="qr-preview"
    >
      <CardPanel className="qr-preview-panel">
        <Stack className="qr-preview-stack">
          <HStack className="qr-preview-heading">
            <Heading
              id={`${id}-preview`}
              {...headingFocus}
              className="qr-studio-pane-title"
            >
              QR preview
            </Heading>
            {demoPayload && (
              <output
                className="qr-preview-mode"
                data-ready={ready || undefined}
              >
                {mode}
              </output>
            )}
          </HStack>
          <QrPreviewStage
            artwork={artwork}
            caption={label.trim()}
            dark={dark}
            light={light}
            ref={svgRef}
            showingDemo={showingDemo}
            emptyMessage={emptyMessage}
          />
          <Box className="qr-preview-appearance">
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
          </Box>
          {!scanContrast && (
            <Text role="alert">
              Choose a darker code and a lighter background for reliable scans.
            </Text>
          )}
          <Wrap className="qr-preview-exports">
            <Button
              variant="outline"
              disabled={!canExport}
              onClick={() => void download("svg")}
            >
              {exportIcon}
              Download SVG
            </Button>
            <Button
              variant="outline"
              disabled={!canExport}
              onClick={() => void download("png")}
            >
              {exportIcon}
              Download PNG
            </Button>
          </Wrap>
          <output className="qr-export-status">
            {exporting ? "Preparing download…" : exportMessage}
          </output>
        </Stack>
      </CardPanel>
    </Card>
  )
}

export function QrPreviewStage({
  artwork,
  caption,
  dark,
  light,
  ref,
  showingDemo,
  emptyMessage,
}: {
  artwork: ReturnType<typeof qrArtwork>
  caption: string
  dark: string
  light: string
  ref: Ref<SVGSVGElement>
  showingDemo: boolean
  emptyMessage: string
}) {
  if (!artwork)
    return (
      <Box className="qr-preview-stage qr-stage-ground" data-visual="">
        <output className="qr-preview-empty">
          <ScanIcon aria-hidden="true" size={52} strokeWidth={1.25} />
          {emptyMessage}
        </output>
      </Box>
    )

  const { width, path } = artwork
  const captionHeight = caption ? Math.ceil(width * 0.125) : 0
  const height = width + captionHeight
  const scale = Math.ceil(1024 / width)

  return (
    <Box className="qr-preview-stage qr-stage-ground" data-visual="">
      <Box key={showingDemo ? "demo" : "generated"} className="qr-preview-art">
        <svg
          ref={ref}
          xmlns="http://www.w3.org/2000/svg"
          width={width * scale}
          height={height * scale}
          viewBox={`0 0 ${width} ${height}`}
          {...stylex.props(styles.image)}
        >
          <title>{showingDemo ? "Demo QR code" : "Generated QR code"}</title>
          <rect width={width} height={height} fill={light} />
          <path d={path} fill={dark} />
          {caption && (
            <text
              x={width / 2}
              y={width + captionHeight * 0.44}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="monospace"
              fontSize={width * 0.032}
              fontWeight="bold"
              fill={dark}
            >
              {caption}
            </text>
          )}
        </svg>
      </Box>
    </Box>
  )
}
