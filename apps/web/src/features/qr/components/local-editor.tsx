import * as stylex from "@stylexjs/stylex"
import { useForm } from "@tanstack/react-form"
import { useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"

import type { PayloadKind } from "../payloads"

import {
  fieldsByKind,
  localFields,
  localPayload,
  payloadKinds,
} from "../payloads"
import { editorStyles } from "./editor-layout"
import { QrPreview } from "./qr-preview"

export function LocalEditor() {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [kind, setKind] = useState<PayloadKind>("url")
  const [payload, setPayload] = useState<string | null>(null)
  const form = useForm({
    defaultValues: localFields,
    onSubmitInvalid: () => {
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      )
    },
    onSubmit: ({ value }) => setPayload(localPayload(kind, value)),
  })

  function changeKind(value: string) {
    const newKind = payloadKinds.find((option) => option.value === value)
    if (!newKind) return
    setKind(newKind.value)
    setPayload(null)
  }

  return (
    <div {...stylex.props(editorStyles.grid)}>
      <section
        {...stylex.props(editorStyles.panel)}
        aria-labelledby={`${id}-title`}
      >
        <Heading id={`${id}-title`}>QR content</Heading>
        <Text tone="muted">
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
            ({ name, label, control, schema, maxLength }) => (
              <form.Field
                key={`${kind}-${name}`}
                name={name}
                validators={{ onBlur: schema, onSubmit: schema }}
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
                    "aria-describedby": error ? `${inputId}-error` : undefined,
                  }
                  return (
                    <div {...stylex.props(editorStyles.field)}>
                      <label htmlFor={inputId}>{label}</label>
                      {control === "textarea" ? (
                        <Textarea {...props} rows={4} />
                      ) : (
                        <Input {...props} type={control} />
                      )}
                      {error && (
                        <Text
                          id={`${inputId}-error`}
                          tone="destructive"
                          role="alert"
                        >
                          {error}
                        </Text>
                      )}
                    </div>
                  )
                }}
              </form.Field>
            ),
          )}
          <Button type="submit">Generate QR</Button>
        </form>
      </section>
      <QrPreview
        payload={payload}
        emptyText="Generate a QR code to see it here."
      />
    </div>
  )
}
