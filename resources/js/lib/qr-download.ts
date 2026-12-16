function svgBlob(svg: SVGSVGElement) {
  return new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml;charset=utf-8",
  })
}

export async function downloadQr(svg: SVGSVGElement, format: "svg" | "png") {
  let blob = svgBlob(svg)

  if (format === "png") {
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
    await image.decode()
    const canvas = document.createElement("canvas")
    canvas.width = 1024
    canvas.height = 1024
    const context = canvas.getContext("2d")

    if (!context) throw new Error("Canvas unavailable")
    context.drawImage(image, 0, 0, 1024, 1024)
    blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result)
        else reject(new Error("PNG unavailable"))
      }, "image/png")
    })
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `qr-code.${format}`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function luminance(color: string) {
  const channels = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(color.slice(index, index + 2), 16) / 255

    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return (
    0.2126 * (channels[0] ?? 0) +
    0.7152 * (channels[1] ?? 0) +
    0.0722 * (channels[2] ?? 0)
  )
}

export function hasQrContrast(foreground: string, background: string) {
  return (luminance(background) + 0.05) / (luminance(foreground) + 0.05) >= 4.5
}
