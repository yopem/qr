import * as stylex from "@stylexjs/stylex"

import type { DynamicCode } from "@/features/dynamic-codes/schema"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { Wrap } from "@/components/ui/wrap"
import { codesErrorMessage } from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"

const styles = stylex.create({
  summaryCard: { inlineSize: "calc((100% - 0.5rem) / 2)", margin: 0 },
  metric: {
    fontSize: "1.75rem",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.035em",
    lineHeight: 1.2,
    overflowWrap: "anywhere",
  },
  metricValue: { margin: "0.5rem 0 0" },
  list: { margin: 0 },
  row: { marginBlockEnd: "1rem" },
  rowActions: { marginInlineStart: "auto" },
})

const count = new Intl.NumberFormat("en")

export function CodeSummary({ codes }: { codes: DynamicCode[] }) {
  const scans = codes.reduce((sum, code) => sum + BigInt(code.scans), 0n)

  return (
    <Wrap>
      <Card render={<dl />} xstyle={styles.summaryCard}>
        <CardPanel>
          <Box render={<dt />}>
            <Text>Saved codes</Text>
          </Box>
          <Box render={<dd />} xstyle={styles.metricValue}>
            <strong {...stylex.props(styles.metric)}>
              {count.format(codes.length)}
            </strong>
          </Box>
        </CardPanel>
      </Card>
      <Card render={<dl />} xstyle={styles.summaryCard}>
        <CardPanel>
          <Box render={<dt />}>
            <Text>Total scans</Text>
          </Box>
          <Box render={<dd />} xstyle={styles.metricValue}>
            <strong {...stylex.props(styles.metric)}>
              {count.format(scans)}
            </strong>
          </Box>
        </CardPanel>
      </Card>
    </Wrap>
  )
}

export function CodeListStatus({
  loading,
  notice,
  error,
  empty,
}: {
  loading: boolean
  notice: string
  error: Error | null
  empty: boolean
}) {
  return (
    <>
      <output>{notice || (loading ? "Loading codes…" : "")}</output>
      {error && (
        <Text role="alert">
          {codesErrorMessage(
            error,
            "Could not load codes. Refresh codes to try again.",
          )}
        </Text>
      )}
      {empty && (
        <Text>
          No dynamic codes yet. Choose New code to save a QR code with an
          editable destination.
        </Text>
      )}
    </>
  )
}

export function CodeList({
  codes,
  selectedId,
  actionsDisabled,
  onPreview,
  onAction,
}: {
  codes: DynamicCode[]
  selectedId?: string
  actionsDisabled: boolean
  onPreview: (id: string) => void
  onAction: (
    action: { kind: "edit" | "delete"; id: string },
    button: HTMLButtonElement,
  ) => void
}) {
  return (
    <Card bordered={false} render={<ul />} xstyle={styles.list}>
      {codes.map((code) => (
        <Card
          key={code.id}
          bordered={false}
          render={<li />}
          xstyle={styles.row}
        >
          <Stack>
            <Separator />
            <Wrap>
              <Stack>
                <Heading
                  render={<h3>{code.name}</h3>}
                  xstyle={editorStyles.wrapping}
                />
                <Text xstyle={editorStyles.wrapping}>{code.url}</Text>
                <Text>
                  {count.format(code.scans)}{" "}
                  {code.scans === 1 ? "scan" : "scans"}
                </Text>
              </Stack>
              <Wrap xstyle={styles.rowActions}>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Preview ${code.name}`}
                  aria-pressed={selectedId === code.id}
                  onClick={() => onPreview(code.id)}
                >
                  Preview
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actionsDisabled}
                  aria-label={`Edit ${code.name}`}
                  onClick={(event) =>
                    onAction({ kind: "edit", id: code.id }, event.currentTarget)
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionsDisabled}
                  aria-label={`Delete ${code.name}`}
                  onClick={(event) =>
                    onAction(
                      { kind: "delete", id: code.id },
                      event.currentTarget,
                    )
                  }
                >
                  Delete
                </Button>
              </Wrap>
            </Wrap>
          </Stack>
        </Card>
      ))}
    </Card>
  )
}
