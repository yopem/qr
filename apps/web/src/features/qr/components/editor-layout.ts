import * as stylex from "@stylexjs/stylex"

export const editorStyles = stylex.create({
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
  wrapping: { overflowWrap: "anywhere" },
})
