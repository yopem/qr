import * as stylex from "@stylexjs/stylex"

export const editorStyles = stylex.create({
  form: {
    display: "grid",
    gap: "1rem",
    gridTemplateColumns: "minmax(0, 1fr)",
  },
  field: {
    display: "grid",
    gap: "0.375rem",
    width: "100%",
  },
  wrapping: { overflowWrap: "anywhere" },
})
