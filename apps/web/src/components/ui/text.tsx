import type { ComponentProps } from "react"

import * as stylex from "@stylexjs/stylex"

import type { StyleXComponentProps } from "@/lib/stylex"

import { mergeStylexProps, stylexProps } from "@/lib/stylex"
import { tokens } from "@/styles/tokens.stylex"

const styles = stylex.create({
  root: {
    color: tokens["--foreground"],
    fontFamily: tokens["--font-sans"],
    fontSize: "1rem",
    fontWeight: 400,
    lineHeight: 1.5,
    margin: 0,
  },
  muted: { color: tokens["--muted-foreground"] },
})

export type TextProps = StyleXComponentProps<
  ComponentProps<"p">,
  { tone?: "muted" }
>

export function Text({
  tone,
  xstyle: consumerXstyle,
  className,
  ...restProps
}: TextProps) {
  return (
    <p
      data-slot="text"
      {...mergeStylexProps(
        stylexProps(
          className,
          styles.root,
          tone === "muted" && styles.muted,
          consumerXstyle,
        ),
        restProps,
      )}
    />
  )
}
