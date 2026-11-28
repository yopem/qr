import * as stylex from "@stylexjs/stylex"
import { useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { Text } from "@/components/ui/text"
import { tokens } from "@/styles/tokens.stylex"

import { downloadArtwork, hasScanContrast, qrArtwork } from "../artwork"
import { editorStyles } from "./editor-layout"

const styles = stylex.create({
  stage: {
    display: "grid",
    placeItems: "center",
    minHeight: "16rem",
    padding: "1rem",
    borderRadius: tokens["--radius-md"],
    backgroundColor: tokens["--muted"],
    textAlign: "center",
  },
  image: { display: "block", width: "100%", maxWidth: "19rem", height: "auto" },
  colorInputs: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "0.75rem",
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
    <section
      {...stylex.props(editorStyles.panel)}
      aria-labelledby={`${id}-preview`}
    >
      <Heading id={`${id}-preview`}>Preview and export</Heading>
      <div {...stylex.props(styles.stage)}>
        {artwork ? (
          <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            width={artwork.width * scale}
            height={height * scale}
            viewBox={`0 0 ${artwork.width} ${height}`}
            role="img"
            aria-label="Generated QR code"
            {...stylex.props(styles.image)}
          >
            <rect width={artwork.width} height={height} fill={light} />
            <path d={artwork.path} fill={dark} shapeRendering="crispEdges" />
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
        ) : (
          <Text tone={payload ? "destructive" : "muted"} role="status">
            {payload
              ? "This content does not fit in a QR code. Use less text."
              : emptyText}
          </Text>
        )}
      </div>
      <div {...stylex.props(styles.colorInputs)}>
        <label htmlFor={`${id}-dark`} {...stylex.props(editorStyles.field)}>
          Dark color
          <Input
            id={`${id}-dark`}
            type="color"
            value={dark}
            onChange={(event) => setDark(event.currentTarget.value)}
          />
        </label>
        <label htmlFor={`${id}-light`} {...stylex.props(editorStyles.field)}>
          Light color
          <Input
            id={`${id}-light`}
            type="color"
            value={light}
            onChange={(event) => setLight(event.currentTarget.value)}
          />
        </label>
      </div>
      <label htmlFor={`${id}-label`} {...stylex.props(editorStyles.field)}>
        Brand label (optional)
        <Input
          id={`${id}-label`}
          autoComplete="off"
          maxLength={24}
          value={label}
          onChange={(event) => setLabel(event.currentTarget.value)}
        />
      </label>
      {!scanContrast && (
        <Text tone="destructive" role="alert">
          Choose a darker code and a lighter background for reliable scans.
        </Text>
      )}
      <div {...stylex.props(editorStyles.actions)}>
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
      </div>
      <Text role="status" tone="muted">
        {exporting ? "Preparing download…" : exportMessage}
      </Text>
    </section>
  )
}
