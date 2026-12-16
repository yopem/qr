import type { ChangeEvent } from "react"

import * as stylex from "@stylexjs/stylex"
import { DownloadIcon, QrCodeIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { useId, useRef, useState } from "react"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Text } from "@/components/ui/text"
import { useEventCallback } from "@/hooks/use-event-callback"
import { downloadQr, hasQrContrast } from "@/lib/qr-download"
import { tokens } from "@/styles/tokens.stylex"

const styles = stylex.create({
  root: {
    display: "grid",
    gap: "1.25rem",
    fontFamily: tokens["--font-sans"],
    minWidth: 0,
  },
  stage: {
    backgroundColor: tokens["--muted"],
    borderRadius: tokens["--radius-lg"],
    minHeight: "19rem",
    display: "grid",
    placeItems: "center",
    padding: "2rem",
  },
  code: {
    display: "block",
    width: "100%",
    maxWidth: "19rem",
    height: "auto",
    borderRadius: "0.5rem",
  },
  empty: {
    color: tokens["--muted-foreground"],
    display: "grid",
    justifyItems: "center",
    gap: "0.75rem",
    textAlign: "center",
    fontSize: "0.875rem",
  },
  controls: { display: "flex", gap: "1rem", flexWrap: "wrap" },
  color: { display: "flex", alignItems: "center", gap: "0.6rem" },
  swatch: {
    width: "2.5rem",
    height: "2.5rem",
    padding: "0.2rem",
    border: "1px solid",
    borderColor: tokens["--border"],
    borderRadius: tokens["--radius-sm"],
    backgroundColor: tokens["--background"],
    cursor: "pointer",
  },
  actions: { display: "flex", flexWrap: "wrap", gap: "0.5rem" },
  message: {
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    margin: 0,
  },
  error: {
    color: tokens["--destructive-foreground"],
    fontSize: "0.8125rem",
    margin: 0,
  },
})

export function QrPreview({ value }: { value: string }) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [foreground, setForeground] = useState("#111111")
  const [background, setBackground] = useState("#ffffff")
  const [message, setMessage] = useState("")
  const [exporting, setExporting] = useState(false)
  const contrast = hasQrContrast(foreground, background)
  // Keep byte-mode data below QR version 40 at error correction level M.
  const fits = new TextEncoder().encode(value.toWellFormed()).length <= 2000
  const ready = Boolean(value) && fits && contrast

  async function download(format: "png" | "svg") {
    if (!svg.current || !ready || exporting) return

    setExporting(true)
    setMessage("")

    try {
      await downloadQr(svg.current, format)
      setMessage(`${format.toUpperCase()} download started.`)
    } catch {
      setMessage(`Could not download ${format.toUpperCase()}. Try again.`)
    } finally {
      setExporting(false)
    }
  }

  const changeForeground = useEventCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setForeground(event.currentTarget.value)
    },
  )

  const changeBackground = useEventCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setBackground(event.currentTarget.value)
    },
  )

  const downloadPng = useEventCallback(() => {
    void download("png")
  })

  const downloadSvg = useEventCallback(() => {
    void download("svg")
  })

  return (
    <Box
      render={<section />}
      aria-label="QR preview"
      className={stylex.props(styles.root).className}
    >
      <Box className={stylex.props(styles.stage).className}>
        {value && fits ? (
          <QRCodeSVG
            ref={svg}
            value={value.toWellFormed()}
            size={1024}
            level="M"
            marginSize={4}
            fgColor={foreground}
            bgColor={background}
            title="QR code preview"
            className={stylex.props(styles.code).className}
          />
        ) : (
          <Box className={stylex.props(styles.empty).className}>
            <QrCodeIcon aria-hidden="true" size={40} strokeWidth={1.25} />
            <Box render={<span />}>
              {fits
                ? "Your QR code will appear here."
                : "This content is too long for a QR code."}
            </Box>
          </Box>
        )}
      </Box>
      <Box className={stylex.props(styles.controls).className}>
        <Box className={stylex.props(styles.color).className}>
          <input
            className={stylex.props(styles.swatch).className}
            id={`${id}-foreground`}
            type="color"
            value={foreground}
            onChange={changeForeground}
          />
          <Label htmlFor={`${id}-foreground`}>Code color</Label>
        </Box>
        <Box className={stylex.props(styles.color).className}>
          <input
            className={stylex.props(styles.swatch).className}
            id={`${id}-background`}
            type="color"
            value={background}
            onChange={changeBackground}
          />
          <Label htmlFor={`${id}-background`}>Background</Label>
        </Box>
      </Box>
      {!contrast && (
        <Text role="alert" className={stylex.props(styles.error).className}>
          Choose a darker code and lighter background for reliable scanning.
        </Text>
      )}
      <Box className={stylex.props(styles.actions).className}>
        <Button
          type="button"
          disabled={!ready || exporting}
          onClick={downloadPng}
        >
          <DownloadIcon size={16} aria-hidden="true" /> Download PNG
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!ready || exporting}
          onClick={downloadSvg}
        >
          Download SVG
        </Button>
      </Box>
      <Box
        render={<output />}
        className={stylex.props(styles.message).className}
      >
        {message}
      </Box>
    </Box>
  )
}
