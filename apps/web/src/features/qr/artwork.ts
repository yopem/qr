import QRCode from "qrcode"

export function qrArtwork(payload: string) {
  try {
    const { modules } = QRCode.create(payload, { errorCorrectionLevel: "M" })
    const quietZone = 4
    const width = modules.size + quietZone * 2
    const path: string[] = []

    for (let row = 0; row < modules.size; row += 1) {
      for (let column = 0; column < modules.size;) {
        if (!modules.get(row, column)) {
          column += 1
          continue
        }

        const start = column

        do {
          column += 1
        } while (column < modules.size && modules.get(row, column))

        const length = column - start
        path.push(
          `M${start + quietZone} ${row + quietZone}h${length}v1h-${length}z`,
        )
      }
    }

    return { width, path: path.join("") }
  } catch {
    return null
  }
}

function luminance(color: string) {
  const channels = [1, 3, 5].map((start) => {
    const srgb = Number.parseInt(color.slice(start, start + 2), 16) / 255

    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })

  return (
    0.2126 * (channels[0] ?? 0) +
    0.7152 * (channels[1] ?? 0) +
    0.0722 * (channels[2] ?? 0)
  )
}

export function hasScanContrast(dark: string, light: string) {
  return (luminance(light) + 0.05) / (luminance(dark) + 0.05) >= 4.5
}

function svgImage(svg: SVGSVGElement) {
  return new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml;charset=utf-8",
  })
}

async function pngImage(svg: SVGSVGElement) {
  const canvas = document.createElement("canvas")
  canvas.width = svg.width.baseVal.value
  canvas.height = svg.height.baseVal.value
  const context = canvas.getContext("2d")

  if (!context) throw new Error("Canvas unavailable")

  const image = new Image()
  const url = URL.createObjectURL(svgImage(svg))

  try {
    image.src = url
    await image.decode()
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
  } finally {
    URL.revokeObjectURL(url)
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error("PNG unavailable"))
    })
  })
}

export async function downloadArtwork(
  svg: SVGSVGElement,
  format: "svg" | "png",
) {
  const blob = format === "svg" ? svgImage(svg) : await pngImage(svg)
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `yopem-qr.${format}`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
