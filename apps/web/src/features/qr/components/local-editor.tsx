import type { MouseEvent, ReactNode } from "react"

import * as stylex from "@stylexjs/stylex"
import { useForm } from "@tanstack/react-form"
import { ArrowRightIcon, LockKeyholeIcon } from "lucide-react"
import { useId, useRef, useState } from "react"

import type { PayloadKind } from "@/features/qr/payloads"

import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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

export function LocalEditor({ children }: { children: ReactNode }) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const previewHeading = useRef<HTMLHeadingElement>(null)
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
    onSubmit: ({ value }) => {
      setPayload(localPayload(kind, value))
      requestAnimationFrame(() => {
        const heading = previewHeading.current

        if (!heading) return

        heading.focus({ preventScroll: true })
        heading.scrollIntoView({ block: "nearest" })
      })
    },
  })

  function changeKind(value: PayloadKind | null) {
    if (!value || value === kind) return

    form.reset(form.state.values, { keepDefaultValues: true })
    setKind(value)
    setPayload(null)
  }

  return (
    <Card className="qr-studio-frame">
      <Card
        bordered={false}
        render={<section />}
        aria-labelledby={`${id}-title`}
        className="qr-studio-input"
      >
        <CardPanel className="qr-studio-form-panel">
          <Stack className="qr-studio-form-stack">
            {children}
            <Heading id={`${id}-title`} className="qr-studio-pane-title">
              QR content
            </Heading>
            <Field>
              <FieldLabel htmlFor={`${id}-kind`}>Content type</FieldLabel>
              <Select
                items={payloadKinds}
                value={kind}
                onValueChange={changeKind}
              >
                <SelectTrigger id={`${id}-kind`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup alignItemWithTrigger={false}>
                  {payloadKinds.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </Field>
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
                      }

                      return (
                        <Field invalid={Boolean(error)}>
                          <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
                          {control === "textarea" ? (
                            <Textarea {...props} rows={4} />
                          ) : (
                            <Input {...props} type={control} />
                          )}
                          {error && (
                            <FieldError match role="alert">
                              {error}
                            </FieldError>
                          )}
                        </Field>
                      )
                    }}
                  </form.Field>
                ),
              )}
              <Button
                type="submit"
                size="lg"
                className="qr-primary qr-studio-generate"
                onMouseDown={keepInputFocusUntilSubmit}
              >
                Generate QR code <ArrowRightIcon aria-hidden="true" size={17} />
              </Button>
            </form>
            <Text className="qr-studio-privacy">
              <LockKeyholeIcon aria-hidden="true" size={15} />
              Content stays on this device.
            </Text>
          </Stack>
        </CardPanel>
      </Card>
      <QrPreview
        payload={payload}
        demoPayload="https://example.org"
        headingFocus={{ ref: previewHeading, tabIndex: -1 }}
        emptyText="Generate a QR code to see it here."
      />
    </Card>
  )
}
