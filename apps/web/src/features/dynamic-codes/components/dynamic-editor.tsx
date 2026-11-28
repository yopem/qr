import type { FocusEvent } from "react"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useId, useRef, useState } from "react"

import type { CodeDetails, DynamicCode } from "@/features/dynamic-codes/schema"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Input } from "@/components/ui/input"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { useCodePreview } from "@/features/dynamic-codes/hooks/use-code-preview"
import {
  CodesRequestError,
  deleteDynamicCode,
  dynamicCodesQuery,
  saveDynamicCode,
} from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"
import { QrPreview } from "@/features/qr/components/qr-preview"

import type { CodeAction } from "./code-action-panel"

import { CodeActionPanel } from "./code-action-panel"
import { CodeList, CodeListStatus } from "./code-list"

function selectScanUrl(event: FocusEvent<HTMLInputElement>) {
  event.currentTarget.select()
}

export function DynamicEditor() {
  const id = useId()
  const queryClient = useQueryClient()
  const query = useQuery(dynamicCodesQuery)
  const save = useMutation(saveDynamicCode)
  const remove = useMutation(deleteDynamicCode)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previewHeadingRef = useRef<HTMLHeadingElement>(null)
  const actionArea = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [action, setAction] = useState<CodeAction | null>(null)

  const [notice, setNotice] = useState("")
  const mutationError = save.error ?? remove.error

  const needsSignIn = [query.error, mutationError].some(
    (error) => error instanceof CodesRequestError && error.status === 401,
  )

  const codes = needsSignIn ? undefined : query.data
  const preview = useCodePreview(codes)

  const target =
    action && action.kind !== "create"
      ? codes?.find((code) => code.id === action.id)
      : undefined

  const busy = save.isPending || remove.isPending
  const deleting = action?.kind === "delete"

  function prepare(next: CodeAction, button: HTMLButtonElement) {
    trigger.current = button
    save.reset()
    remove.reset()
    setNotice("")
    setAction(next)
    requestAnimationFrame(() =>
      actionArea.current
        ?.querySelector<HTMLElement>("[data-qr-form-heading]")
        ?.focus(),
    )
  }

  function closeAction() {
    setAction(null)
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected) trigger.current.focus()
      else headingRef.current?.focus()
    })
  }

  function previewCode(codeId: string) {
    preview.selectCode(codeId)
    requestAnimationFrame(() => previewHeadingRef.current?.focus())
  }

  async function submit(details: CodeDetails) {
    if (action?.kind !== "create" && (action?.kind !== "edit" || !target))
      return

    try {
      const saved = await save.mutateAsync({ id: target?.id, details })
      queryClient.setQueryData(dynamicCodesQuery.queryKey, (current) => {
        if (!current) return [saved]

        if (!current.some((code) => code.id === saved.id))
          return [...current, saved]

        return current.map((code) => (code.id === saved.id ? saved : code))
      })
      preview.selectCode(saved.id)
      setNotice(
        action.kind === "create"
          ? "Dynamic code created."
          : "Dynamic code updated.",
      )
      closeAction()
      void queryClient.invalidateQueries(dynamicCodesQuery)
    } catch {
      // The mutation retains the error for the form.
    }
  }

  async function confirmDelete(code: DynamicCode) {
    try {
      await remove.mutateAsync(code.id)
      queryClient.setQueryData(dynamicCodesQuery.queryKey, (current) =>
        current?.filter((item) => item.id !== code.id),
      )

      if (preview.selectedId === code.id) preview.selectCode(null)
      setNotice("Dynamic code deleted.")
      closeAction()
      void queryClient.invalidateQueries(dynamicCodesQuery)
    } catch {
      // The mutation retains the error for the confirmation.
    }
  }

  return (
    <Box xstyle={editorStyles.workspace}>
      <Card render={<section />} aria-labelledby={`${id}-list`}>
        <CardPanel>
          <Stack>
            <Heading id={`${id}-list`} ref={headingRef} tabIndex={-1}>
              Dynamic codes
            </Heading>
            <Text>
              Change a destination after printing its QR code. Each visit to the
              scan URL adds one scan.
            </Text>
            {needsSignIn ? (
              <Stack>
                <output>Sign in to create and manage dynamic codes.</output>
                <HStack>
                  <Button
                    render={
                      <a href="/auth/authorize?return_to=%2F%3Fmode%3Ddynamic">
                        Sign in
                      </a>
                    }
                  />
                </HStack>
              </Stack>
            ) : (
              <>
                <HStack>
                  <Button
                    disabled={!codes || busy || !!action}
                    onClick={(event) =>
                      prepare({ kind: "create" }, event.currentTarget)
                    }
                  >
                    New code
                  </Button>
                  <Button
                    variant="outline"
                    disabled={query.isFetching || busy}
                    onClick={() => void query.refetch()}
                  >
                    Refresh codes
                  </Button>
                </HStack>
                <CodeListStatus
                  loading={query.isFetching}
                  notice={notice}
                  error={query.error}
                  empty={codes?.length === 0 && !action}
                />
                <Stack ref={actionArea}>
                  <CodeActionPanel
                    action={action}
                    target={target}
                    pending={busy}
                    error={deleting ? remove.error : save.error}
                    onSave={submit}
                    onDelete={confirmDelete}
                    onCancel={closeAction}
                  />
                </Stack>
                {codes && codes.length > 0 && (
                  <CodeList
                    codes={codes}
                    selectedId={preview.selectedId}
                    actionsDisabled={action !== null}
                    onPreview={previewCode}
                    onAction={prepare}
                  />
                )}
              </>
            )}
          </Stack>
        </CardPanel>
      </Card>
      <Stack>
        {preview.selected && (
          <Card render={<section />} aria-label="Selected dynamic code">
            <CardPanel>
              <Stack>
                <Heading
                  ref={previewHeadingRef}
                  tabIndex={-1}
                  xstyle={editorStyles.wrapping}
                >
                  {preview.selected.name}
                </Heading>
                <Field xstyle={editorStyles.field}>
                  <FieldLabel htmlFor={`${id}-scan-url`}>Scan URL</FieldLabel>
                  <Input
                    id={`${id}-scan-url`}
                    value={preview.selected.url}
                    readOnly
                    onFocus={selectScanUrl}
                  />
                </Field>
                <HStack>
                  <Button
                    variant="outline"
                    onClick={() => void preview.copyScanUrl()}
                  >
                    Copy scan URL
                  </Button>
                </HStack>
                <output>{preview.copyNotice}</output>
              </Stack>
            </CardPanel>
          </Card>
        )}
        <QrPreview
          payload={preview.scanUrl}
          emptyText="Create a dynamic code or select one to preview its scan URL."
        />
      </Stack>
    </Box>
  )
}
