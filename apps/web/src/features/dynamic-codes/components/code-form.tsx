import type { SubmitEvent } from "react"
import type { ZodType } from "zod"

import * as stylex from "@stylexjs/stylex"
import { useForm } from "@tanstack/react-form"
import { useId, useRef } from "react"

import type { CodeDetails, DynamicCode } from "@/features/dynamic-codes/schema"

import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { HStack } from "@/components/ui/hstack"
import { Input } from "@/components/ui/input"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { codeDestination, codeName } from "@/features/dynamic-codes/schema"
import { editorStyles } from "@/features/qr/components/editor-layout"

const fields: readonly {
  name: keyof CodeDetails
  label: string
  validators: Record<"onBlur" | "onSubmit", ZodType<string, string>>
  type: "text" | "url"
}[] = [
  {
    name: "name",
    label: "Code name",
    validators: { onBlur: codeName, onSubmit: codeName },
    type: "text",
  },
  {
    name: "url",
    label: "Destination URL",
    validators: { onBlur: codeDestination, onSubmit: codeDestination },
    type: "url",
  },
]

function preventFormSubmit(event: SubmitEvent<HTMLFormElement>) {
  event.preventDefault()
}

export function CodeForm({
  code,
  error,
  pending,
  onSave,
  onCancel,
}: {
  code?: DynamicCode
  error: string | null
  pending: boolean
  onSave: (details: CodeDetails) => Promise<void>
  onCancel: () => void
}) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)

  const form = useForm({
    defaultValues: { name: code?.name ?? "", url: code?.url ?? "" },
    onSubmitInvalid: () => {
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      )
    },
    onSubmit: async ({ value }) => {
      await onSave({ name: value.name.trim(), url: value.url.trim() })
    },
  })

  function submitForm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.handleSubmit()
  }

  const heading = code ? "Edit dynamic code" : "New dynamic code"

  return (
    <form
      ref={formRef}
      noValidate
      autoComplete="off"
      aria-labelledby={`${id}-title`}
      {...stylex.props(editorStyles.form)}
      onSubmit={pending ? preventFormSubmit : submitForm}
    >
      <Heading
        render={<h3>{heading}</h3>}
        id={`${id}-title`}
        tabIndex={-1}
        data-qr-form-heading
      />
      {fields.map(({ name, label, validators, type }) => (
        <form.Field key={name} name={name} validators={validators}>
          {(field) => {
            const inputId = `${id}-${name}`
            const issue = field.state.meta.errors[0]?.message

            return (
              <Stack>
                <label htmlFor={inputId}>{label}</label>
                <Input
                  id={inputId}
                  type={type}
                  value={field.state.value}
                  maxLength={type === "url" ? 2048 : 240}
                  required
                  readOnly={pending}
                  aria-invalid={issue ? true : undefined}
                  aria-describedby={issue ? `${inputId}-issue` : undefined}
                  onBlur={field.handleBlur}
                  onChange={(event) =>
                    field.handleChange(event.currentTarget.value)
                  }
                />
                {issue && (
                  <Text
                    id={`${inputId}-issue`}

                    role="alert"
                  >
                    {issue}
                  </Text>
                )}
              </Stack>
            )
          }}
        </form.Field>
      ))}
      {error && <Text role="alert">{error}</Text>}
      <HStack>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : code ? "Save changes" : "Create code"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </HStack>
    </form>
  )
}
