import { useLayoutEffect, useSyncExternalStore } from "react"

import type { Theme } from "@/themes/theme"

import {
  applyTheme,
  SYSTEM_THEME_QUERY,
  THEME_STORAGE_KEY,
} from "@/themes/theme"

const themeChangeEvent = "qr-theme-change"

let temporaryTheme: Theme | null = null

function subscribeToPreference(notify: () => void) {
  window.addEventListener("storage", notify)
  window.addEventListener(themeChangeEvent, notify)

  return () => {
    window.removeEventListener("storage", notify)
    window.removeEventListener(themeChangeEvent, notify)
  }
}

function getPreference() {
  if (temporaryTheme) return temporaryTheme

  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)

    if (saved === "dark" || saved === "light") return saved
  } catch {
    return "system"
  }

  return "system"
}

function subscribeToSystemTheme(notify: () => void) {
  const media = matchMedia(SYSTEM_THEME_QUERY)
  media.addEventListener("change", notify)

  return () => media.removeEventListener("change", notify)
}

function getSystemTheme() {
  return matchMedia(SYSTEM_THEME_QUERY).matches ? "dark" : "light"
}

function getServerSnapshot() {
  return null
}

function setTheme(nextTheme: Theme | null) {
  if (!nextTheme) return

  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    temporaryTheme = null
  } catch {
    temporaryTheme = nextTheme
  }

  window.dispatchEvent(new Event(themeChangeEvent))
}

export function useTheme() {
  const theme =
    useSyncExternalStore(
      subscribeToPreference,
      getPreference,
      getServerSnapshot,
    ) ?? "system"

  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    getServerSnapshot,
  )

  const resolvedTheme = theme === "system" ? systemTheme : theme

  useLayoutEffect(() => {
    if (resolvedTheme) applyTheme(resolvedTheme)
  }, [resolvedTheme])

  return { theme, setTheme }
}
