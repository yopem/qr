import * as stylex from "@stylexjs/stylex"

import { tokens } from "@/styles/tokens.stylex"

export const editorStyles = stylex.create({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 19rem), 1fr))",
    alignItems: "start",
    gap: "1.5rem",
  },
  panel: {
    display: "grid",
    gap: "1rem",
    minWidth: 0,
    padding: "clamp(1rem, 3vw, 1.75rem)",
    border: `1px solid ${tokens["--card-border"]}`,
    borderRadius: tokens["--radius-lg"],
    backgroundColor: tokens["--card"],
  },
  stack: {
    display: "grid",
    gap: "1rem",
    minWidth: 0,
  },
  form: {
    display: "grid",
    gap: "1rem",
    justifyItems: "start",
  },
  field: {
    display: "grid",
    gap: "0.375rem",
    width: "100%",
  },
  actions: {
    display: "flex",
    gap: "0.5rem",
    flexWrap: "wrap",
    alignItems: "center",
  },
  wrapping: { overflowWrap: "anywhere" },
})
