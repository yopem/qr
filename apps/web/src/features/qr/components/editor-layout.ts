import * as stylex from "@stylexjs/stylex"

export const editorStyles = stylex.create({
  shell: { maxInlineSize: "78rem" },
  workspace: {
    display: "grid",
    alignItems: "start",
    gap: "1rem",
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      "@media (min-width: 54rem)": "minmax(0, 5fr) minmax(0, 6fr)",
    },
  },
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
