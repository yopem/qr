import type { MouseEvent } from "react"

import * as stylex from "@stylexjs/stylex"
import { useForm } from "@tanstack/react-form"
import { useId, useRef, useState } from "react"

import type { PayloadKind } from "@/features/qr/payloads"

import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"
import {
  fieldsByKind,
  localFields,
  localPayload,
  payloadKinds,
} from "@/features/qr/payloads"

import { editorStyles } from "./editor-layout"
import { QrPreview } from "./qr-preview"

function keepInputFocusUntilSubmit(event: MouseEvent<HTMLButtonElement>) {
  if (event.button !== 0) return

  const button = event.currentTarget
  const focused = button.ownerDocument.activeElement

  // Blur feedback can move the button before the click ends.
  if (focused?.matches("input, textarea") && button.form?.contains(focused))
    event.preventDefault()
}

export function LocalEditor() {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [kind, setKind] = useState<PayloadKind>("url")
  const [payload, setPayload] = useState<string | null>(null)

  const form = useForm({
    defaultValues: localFields,
    onSubmitInvalid: ({ formApi }) => {
      const invalidField = fieldsByKind[kind].find(
        ({ name }) => formApi.getFieldMeta(name)?.errors.length,
      )

      if (!invalidField) return

      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>(`[id="${id}-${invalidField.name}"]`)
          ?.focus(),
      )
    },
    onSubmit: ({ value }) => setPayload(localPayload(kind, value)),
  })

  function changeKind(value: string) {
    const newKind = payloadKinds.find((option) => option.value === value)

    if (!newKind) return
    form.reset(form.state.values, { keepDefaultValues: true })
    setKind(newKind.value)
    setPayload(null)
  }

  return (
    <Stack>
      <Card render={<section />} aria-labelledby={`${id}-title`}>
        <CardPanel>
          <Stack>
            <Heading id={`${id}-title`}>QR content</Heading>
            <Text>
              Generate a QR code on this device without saving or sending its
              contents.
            </Text>
            <label htmlFor={`${id}-kind`} {...stylex.props(editorStyles.field)}>
              Content type
              <NativeSelect
                id={`${id}-kind`}
                value={kind}
                onChange={(event) => changeKind(event.currentTarget.value)}
              >
                {payloadKinds.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <form
              ref={formRef}
              noValidate
              autoComplete="off"
              {...stylex.props(editorStyles.form)}
              onSubmit={(event) => {
                event.preventDefault()
                void form.handleSubmit()
              }}
            >
              {fieldsByKind[kind].map(
                ({ name, label, control, validators, maxLength }) => (
                  <form.Field
                    key={`${kind}-${name}`}
                    name={name}
                    validators={validators}
                  >
                    {(field) => {
                      const inputId = `${id}-${name}`
                      const error = field.state.meta.errors[0]?.message

                      const props = {
                        id: inputId,
                        value: field.state.value,
                        maxLength,
                        onBlur: field.handleBlur,
                        onChange: (
                          event: React.ChangeEvent<
                            HTMLInputElement | HTMLTextAreaElement
                          >,
                        ) => {
                          field.handleChange(event.currentTarget.value)
                          setPayload(null)
                        },
                        "aria-invalid": error ? true : undefined,
                        "aria-describedby": error
                          ? `${inputId}-error`
                          : undefined,
                      }

                      return (
                        <Stack>
                          <label htmlFor={inputId}>{label}</label>
                          {control === "textarea" ? (
                            <Textarea {...props} rows={4} />
                          ) : (
                            <Input {...props} type={control} />
                          )}
                          {error && (
                            <Text
                              id={`${inputId}-error`}

                              role="alert"
                            >
                              {error}
                            </Text>
                          )}
                        </Stack>
                      )
                    }}
                  </form.Field>
                ),
              )}
              <Button type="submit" onMouseDown={keepInputFocusUntilSubmit}>
                Generate QR
              </Button>
            </form>
          </Stack>
        </CardPanel>
      </Card>
      <QrPreview
        payload={payload}
        emptyText="Generate a QR code to see it here."
      />
    </Stack>
  )
}
