import * as stylex from "@stylexjs/stylex"

import {
  darkTheme,
  lightTheme,
  rootStyles,
  themeMarker,
} from "@/styles/tokens.stylex"

export type Theme = "light" | "dark" | "system"

export type ResolvedTheme = Exclude<Theme, "system">

export const THEME_STORAGE_KEY = "yopem-ui-theme"

export const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)"

const schemes = stylex.create({
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
})

export const rootThemeProps = stylex.props(
  themeMarker,
  rootStyles.html,
  lightTheme,
  schemes.light,
)

const darkRootProps = stylex.props(
  themeMarker,
  rootStyles.html,
  darkTheme,
  schemes.dark,
)

const themeClasses = {
  light: (rootThemeProps.className ?? "").split(" ").filter(Boolean),
  dark: (darkRootProps.className ?? "").split(" ").filter(Boolean),
}

export function applyTheme(theme: ResolvedTheme) {
  const root = document.documentElement

  if (root.dataset.theme === theme) return

  root.classList.remove(...themeClasses.light, ...themeClasses.dark)
  root.classList.add(...themeClasses[theme])
  root.dataset.theme = theme
}

export function ThemeScript({ nonce }: { nonce?: string }) {
  const config = JSON.stringify({
    storageKey: THEME_STORAGE_KEY,
    media: SYSTEM_THEME_QUERY,
    classes: themeClasses,
  }).replaceAll("<", "\\u003c")

  // Apply the saved theme before the app loads or hydrates.
  const script = `(()=>{const c=${config},r=document.documentElement;let t;try{t=localStorage.getItem(c.storageKey)}catch{}const v=t==="dark"||t==="light"?t:matchMedia(c.media).matches?"dark":"light";if(r.dataset.theme===v)return;r.classList.remove(...c.classes.light,...c.classes.dark);r.classList.add(...c.classes[v]);r.dataset.theme=v})()`

  return (
    <script data-cfasync="false" nonce={nonce}>
      {script}
    </script>
  )
}
