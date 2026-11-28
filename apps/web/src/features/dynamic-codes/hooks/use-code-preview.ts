import { useState } from "react"

import type { DynamicCode } from "@/features/dynamic-codes/schema"

export function useCodePreview(codes: DynamicCode[] | undefined) {
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(
    null,
  )

  const [copyNotice, setCopyNotice] = useState("")
  const selectedId = preview?.id

  const code = codes?.find((item) => item.id === selectedId)

  const selected =
    code && preview ? { name: code.name, url: preview.url } : null

  const scanUrl = selected?.url ?? null

  function selectCode(codeId: string | null) {
    setPreview(
      codeId
        ? {
            id: codeId,
            url: new URL(`/r/${codeId}`, window.location.origin).href,
          }
        : null,
    )
    setCopyNotice("")
  }

  async function copyScanUrl() {
    if (!scanUrl) return

    try {
      await navigator.clipboard.writeText(scanUrl)
      setCopyNotice("Scan URL copied.")
    } catch {
      setCopyNotice(
        "Could not copy automatically. Select and copy the scan URL.",
      )
    }
  }

  return {
    selected,
    selectedId,
    scanUrl,
    copyNotice,
    selectCode,
    copyScanUrl,
  }
}
