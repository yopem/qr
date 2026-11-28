"use client"

import type { JSX } from "react"

import { useRender } from "@base-ui/react/use-render"
import * as stylex from "@stylexjs/stylex"

import type { StyleXComponentProps } from "@/lib/stylex"

import { mergeStylexProps, stylexProps } from "@/lib/stylex"

export type BoxElement = keyof JSX.IntrinsicElements

const styles = stylex.create({
  loginPage: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minBlockSize: "100svh",
    boxSizing: "border-box",
    padding: 24,
    textAlign: "center",
  },
})

export type BoxProps = StyleXComponentProps<
  useRender.ComponentProps<"div">,
  { variant?: "loginPage" }
>

export function Box({
  render,
  xstyle,
  className,
  variant,
  ...props
}: BoxProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeStylexProps(
      {
        ...stylexProps(
          className,
          variant === "loginPage" && styles.loginPage,
          xstyle,
        ),
        "data-slot": "box",
      },
      props,
    ),
  })
}
