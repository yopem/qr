import * as stylex from "@stylexjs/stylex"

import type { DynamicCode } from "@/features/dynamic-codes/schema"

import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { codesErrorMessage } from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"

const styles = stylex.create({
  list: { margin: 0 },
  item: { marginBlockEnd: "0.75rem" },
})

const scanCount = new Intl.NumberFormat("en")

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
      <output>{loading ? "Loading codes…" : notice}</output>
      {error && (
        <Text role="alert">
          {codesErrorMessage(
            error,
            "Could not load codes. Refresh codes to try again.",
          )}
        </Text>
      )}
      {empty && <Text>No dynamic codes yet.</Text>}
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
        <Card key={code.id} render={<li />} xstyle={styles.item}>
          <CardPanel>
            <Stack>
              <Heading
                render={<h3>{code.name}</h3>}
                xstyle={editorStyles.wrapping}
              />
              <Text xstyle={editorStyles.wrapping}>{code.url}</Text>
              <Text>
                {scanCount.format(code.scans)}{" "}
                {code.scans === 1 ? "scan" : "scans"}
              </Text>
              <HStack>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Preview ${code.name}`}
                  aria-pressed={selectedId === code.id}
                  onClick={() => onPreview(code.id)}
                >
                  Preview
                </Button>
              </HStack>
              <HStack>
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
                  variant="outline"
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
              </HStack>
            </Stack>
          </CardPanel>
        </Card>
      ))}
    </Card>
  )
}
