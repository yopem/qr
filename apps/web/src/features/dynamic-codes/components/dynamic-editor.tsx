import * as stylex from "@stylexjs/stylex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useId, useRef, useState } from "react"

import type { CodeDetails, DynamicCode } from "@/features/dynamic-codes/schema"

import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Input } from "@/components/ui/input"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import {
  codesErrorMessage,
  CodesRequestError,
  deleteDynamicCode,
  dynamicCodesQuery,
  saveDynamicCode,
} from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"
import { QrPreview } from "@/features/qr/components/qr-preview"

import { CodeForm } from "./code-form"
import { CodeList } from "./code-list"

type CodeAction = { kind: "create" } | { kind: "edit" | "delete"; id: string }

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

  const [preview, setPreview] = useState<{ id: string; url: string } | null>(
    null,
  )

  const [notice, setNotice] = useState("")
  const [copyNotice, setCopyNotice] = useState("")
  const mutationError = save.error ?? remove.error

  const needsSignIn = [query.error, mutationError].some(
    (error) => error instanceof CodesRequestError && error.status === 401,
  )

  const codes = needsSignIn ? undefined : query.data
  const selected = codes?.find((code) => code.id === preview?.id)

  const target =
    action && action.kind !== "create"
      ? codes?.find((code) => code.id === action.id)
      : undefined

  const scanUrl = selected ? (preview?.url ?? null) : null
  const busy = save.isPending || remove.isPending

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

  function select(codeId: string | null) {
    setPreview(
      codeId
        ? {
            id: codeId,
            url: new URL(`/r/${codeId}`, window.location.origin).href,
          }
        : null,
    )
    setCopyNotice("")
  }

  function previewCode(codeId: string) {
    select(codeId)
    requestAnimationFrame(() => previewHeadingRef.current?.focus())
  }

  async function copyScanUrl() {
    if (!scanUrl) return

    try {
      await navigator.clipboard.writeText(scanUrl)
      setCopyNotice("Scan URL copied.")
    } catch {
      setCopyNotice(
        "Could not copy automatically. Select and copy the scan URL.",
      )
    }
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
      select(saved.id)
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

      if (preview?.id === code.id) select(null)
      setNotice("Dynamic code deleted.")
      closeAction()
      void queryClient.invalidateQueries(dynamicCodesQuery)
    } catch {
      // The mutation retains the error for the confirmation.
    }
  }

  return (
    <Stack>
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
                <output>{query.isFetching ? "Loading codes…" : notice}</output>
                {query.isError && (
                  <Text role="alert">
                    {codesErrorMessage(
                      query.error,
                      "Could not load codes. Refresh codes to try again.",
                    )}
                  </Text>
                )}
                {codes?.length === 0 && !action && (
                  <Text>No dynamic codes yet.</Text>
                )}
                <Stack ref={actionArea}>
                  {(action?.kind === "create" ||
                    (action?.kind === "edit" && target)) && (
                    <CodeForm
                      key={target?.id ?? "new"}
                      code={target}
                      error={
                        save.error
                          ? codesErrorMessage(
                              save.error,
                              "Could not save the code. Check the list before trying again.",
                            )
                          : null
                      }
                      pending={save.isPending}
                      onSave={submit}
                      onCancel={closeAction}
                    />
                  )}
                  {action?.kind === "delete" && target && (
                    <Card render={<section />} aria-labelledby={`${id}-delete`}>
                      <CardPanel>
                        <Stack>
                          <Heading
                            render={<h3>Delete dynamic code?</h3>}
                            id={`${id}-delete`}
                            tabIndex={-1}
                            data-qr-form-heading
                          />
                          <Text xstyle={editorStyles.wrapping}>
                            Deleting “{target.name}” stops its scan URL from
                            working. This cannot be undone.
                          </Text>
                          {remove.error && (
                            <Text role="alert">
                              {codesErrorMessage(
                                remove.error,
                                "Could not delete the code. Check the list before trying again.",
                              )}
                            </Text>
                          )}
                          <HStack>
                            <Button
                              variant="destructive"
                              disabled={busy}
                              onClick={() => void confirmDelete(target)}
                            >
                              {busy ? "Deleting…" : "Delete code"}
                            </Button>
                            <Button
                              variant="outline"
                              disabled={busy}
                              onClick={closeAction}
                            >
                              Cancel
                            </Button>
                          </HStack>
                        </Stack>
                      </CardPanel>
                    </Card>
                  )}
                  {action && action.kind !== "create" && !target && (
                    <HStack>
                      <output>This code is no longer in the list.</output>
                      <Button variant="outline" onClick={closeAction}>
                        Close
                      </Button>
                    </HStack>
                  )}
                </Stack>
                {codes && codes.length > 0 && (
                  <CodeList
                    codes={codes}
                    selectedId={preview?.id}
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
        {selected && scanUrl && (
          <Card render={<section />} aria-label="Selected dynamic code">
            <CardPanel>
              <Stack>
                <Heading
                  ref={previewHeadingRef}
                  tabIndex={-1}
                  xstyle={editorStyles.wrapping}
                >
                  {selected.name}
                </Heading>
                <label
                  htmlFor={`${id}-scan-url`}
                  {...stylex.props(editorStyles.field)}
                >
                  Scan URL
                  <Input
                    id={`${id}-scan-url`}
                    value={scanUrl}
                    readOnly
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </label>
                <HStack>
                  <Button variant="outline" onClick={() => void copyScanUrl()}>
                    Copy scan URL
                  </Button>
                </HStack>
                <output>{copyNotice}</output>
              </Stack>
            </CardPanel>
          </Card>
        )}
        <QrPreview
          payload={scanUrl}
          emptyText="Create a dynamic code or select one to preview its scan URL."
        />
      </Stack>
    </Stack>
  )
}
