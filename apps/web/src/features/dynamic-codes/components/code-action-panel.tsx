import { useId } from "react"

import type { CodeDetails, DynamicCode } from "@/features/dynamic-codes/schema"

import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { codesErrorMessage } from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"

import { CodeForm } from "./code-form"

export type CodeAction =
  { kind: "create" } | { kind: "edit" | "delete"; id: string }

export function CodeActionPanel({
  action,
  target,
  error,
  pending,
  onSave,
  onDelete,
  onCancel,
}: {
  action: CodeAction | null
  target: DynamicCode | undefined
  error: Error | null
  pending: boolean
  onSave: (details: CodeDetails) => Promise<void>
  onDelete: (code: DynamicCode) => Promise<void>
  onCancel: () => void
}) {
  const id = useId()

  if (!action) return null

  if (action.kind !== "create" && !target) {
    return (
      <HStack>
        <output>This code is no longer in the list.</output>
        <Button variant="outline" onClick={onCancel}>
          Close
        </Button>
      </HStack>
    )
  }

  if (action.kind === "delete" && target) {
    return (
      <Card render={<section />} aria-labelledby={id}>
        <CardPanel>
          <Stack>
            <Heading
              render={<h3>Delete dynamic code?</h3>}
              id={id}
              tabIndex={-1}
              data-qr-form-heading
            />
            <Text xstyle={editorStyles.wrapping}>
              Deleting “{target.name}” stops its scan URL from working. This
              cannot be undone.
            </Text>
            {error && (
              <Text role="alert">
                {codesErrorMessage(
                  error,
                  "Could not delete the code. Check the list before trying again.",
                )}
              </Text>
            )}
            <HStack>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => void onDelete(target)}
              >
                {pending ? "Deleting…" : "Delete code"}
              </Button>
              <Button variant="outline" disabled={pending} onClick={onCancel}>
                Cancel
              </Button>
            </HStack>
          </Stack>
        </CardPanel>
      </Card>
    )
  }

  return (
    <CodeForm
      key={target?.id ?? "new"}
      code={target}
      error={
        error
          ? codesErrorMessage(
              error,
              "Could not save the code. Check the list before trying again.",
            )
          : null
      }
      pending={pending}
      onSave={onSave}
      onCancel={onCancel}
    />
  )
}
