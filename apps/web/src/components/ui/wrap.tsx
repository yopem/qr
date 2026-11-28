"use client"

import type { ComponentPropsWithRef } from "react"

import * as stylex from "@stylexjs/stylex"

import type { StyleXComponentProps } from "@/lib/stylex"

import { mergeStylexProps, stylexProps } from "@/lib/stylex"
import { tokens } from "@/styles/tokens.stylex"

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: `calc(${tokens["--spacing"]} * 2)`,
  },
})

export type WrapProps = StyleXComponentProps<ComponentPropsWithRef<"div">>

export function Wrap({ xstyle, className, ref, ...props }: WrapProps) {
  return (
    <div
      data-slot="wrap"
      {...mergeStylexProps(stylexProps(className, styles.root, xstyle), props)}
      ref={ref}
    />
  )
}
