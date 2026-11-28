"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import * as stylex from "@stylexjs/stylex"

import type { StyleXComponentProps } from "@/lib/stylex"

import { mergeStylexProps, stylexProps } from "@/lib/stylex"
import { tokens } from "@/styles/tokens.stylex"

const styles = stylex.create({
  positioner: {
    blockSize: "var(--positioner-height)",
    inlineSize: "var(--positioner-width)",
    maxInlineSize: "var(--available-width)",
    transitionProperty: "top, left, right, bottom, transform",
    zIndex: 50,
    "[data-instant]": { transitionProperty: "none" },
  },
  popup: {
    backgroundClip: "padding-box",
    backgroundColor: tokens["--popover"],
    blockSize: "var(--popup-height, auto)",
    borderColor: tokens["--card-border"],
    borderRadius: tokens["--radius-sm"],
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow: tokens["--shadow-md"],
    color: tokens["--popover-foreground"],
    display: "flex",
    fontSize: "0.875rem",
    inlineSize: "var(--popup-width, auto)",
    position: "relative",
    textWrap: "balance",
    transformOrigin: "var(--transform-origin)",
    transitionProperty: "width, height, scale, opacity",
    "[data-ending-style]": { opacity: 0, scale: 0.98 },
    "[data-instant]": { transitionDuration: "0ms" },
    "[data-starting-style]": { opacity: 0, scale: 0.98 },
  },
  arrow: {
    backgroundColor: tokens["--popover"],
    blockSize: "0.625rem",
    inlineSize: "0.625rem",
    rotate: "45deg",
    borderColor: tokens["--card-border"],
    borderStyle: "solid",
    borderWidth: {
      default: "0",
      '[data-side="top"]': "0 1px 1px 0",
      '[data-side="bottom"]': "1px 0 0 1px",
      '[data-side="left"]': "1px 1px 0 0",
      '[data-side="right"]': "0 0 1px 1px",
    },
    top: { default: null, '[data-side="bottom"]': "-0.3125rem" },
    bottom: { default: null, '[data-side="top"]': "-0.3125rem" },
    left: { default: null, '[data-side="right"]': "-0.3125rem" },
    right: { default: null, '[data-side="left"]': "-0.3125rem" },
  },
  viewport: {
    blockSize: "100%",
    inlineSize: "100%",
    overflow: "clip",
    paddingBlock: "0.375rem",
    paddingInline: "var(--viewport-inline-padding)",
    position: "relative",
    "--viewport-inline-padding": "0.75rem",
    "[data-instant]": { transitionProperty: "none" },
  },
})

export const TooltipCreateHandle: typeof TooltipPrimitive.createHandle =
  TooltipPrimitive.createHandle

export const TooltipProvider: typeof TooltipPrimitive.Provider =
  TooltipPrimitive.Provider

export const Tooltip: typeof TooltipPrimitive.Root = TooltipPrimitive.Root

export function TooltipTrigger({
  xstyle: consumerXstyle,
  className,
  ...restProps
}: StyleXComponentProps<TooltipPrimitive.Trigger.Props>) {
  const props = restProps
  const xstyle = consumerXstyle

  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      {...mergeStylexProps(stylexProps(className, xstyle), props)}
    />
  )
}

export function TooltipPopup({
  xstyle: consumerXstyle,
  className,
  align = "center",
  sideOffset = 4,
  side = "top",
  anchor,
  children,
  portalProps,
  ...restProps
}: StyleXComponentProps<
  TooltipPrimitive.Popup.Props,
  {
    align?: TooltipPrimitive.Positioner.Props["align"]
    side?: TooltipPrimitive.Positioner.Props["side"]
    sideOffset?: TooltipPrimitive.Positioner.Props["sideOffset"]
    anchor?: TooltipPrimitive.Positioner.Props["anchor"]
    portalProps?: TooltipPrimitive.Portal.Props
  }
>) {
  const props = restProps
  const xstyle = consumerXstyle

  return (
    <TooltipPrimitive.Portal {...portalProps}>
      <TooltipPrimitive.Positioner
        align={align}
        anchor={anchor}
        {...stylex.props(styles.positioner)}
        data-slot="tooltip-positioner"
        side={side}
        sideOffset={sideOffset}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-popup"
          {...mergeStylexProps(
            stylexProps(className, styles.popup, xstyle),
            props,
          )}
        >
          <TooltipPrimitive.Arrow
            data-slot="tooltip-arrow"
            {...stylex.props(styles.arrow)}
          />
          <TooltipPrimitive.Viewport
            {...stylex.props(styles.viewport)}
            data-slot="tooltip-viewport"
          >
            {children}
          </TooltipPrimitive.Viewport>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { TooltipPrimitive, TooltipPopup as TooltipContent }
