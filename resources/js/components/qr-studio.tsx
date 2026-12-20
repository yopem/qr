import type { ChangeEvent } from "react"

import { Form } from "@inertiajs/react"
import * as stylex from "@stylexjs/stylex"
import {
  ContactIcon,
  LinkIcon,
  MailIcon,
  MessageSquareIcon,
  PhoneIcon,
  TextIcon,
  WifiIcon,
} from "lucide-react"
import { useId, useState } from "react"

import type { SavedCode } from "@/components/saved-codes"
import type { QrFields, QrKind } from "@/lib/qr-payload"

import { QrPreview } from "@/components/qr-preview"
import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"
import { useEventCallback } from "@/hooks/use-event-callback"
import { qrFields, qrPayload } from "@/lib/qr-payload"
import { tokens } from "@/styles/tokens.stylex"

const kinds = [
  { value: "url", label: "Website", icon: LinkIcon },
  { value: "text", label: "Text", icon: TextIcon },
  { value: "email", label: "Email", icon: MailIcon },
  { value: "wifi", label: "Wi-Fi", icon: WifiIcon },
  { value: "phone", label: "Phone", icon: PhoneIcon },
  { value: "sms", label: "SMS", icon: MessageSquareIcon },
  { value: "contact", label: "Contact", icon: ContactIcon },
] as const

const fields: Record<
  QrKind,
  {
    name: keyof QrFields
    label: string
    type?: "url" | "email" | "tel" | "password" | "textarea"
    hint?: string
  }[]
> = {
  url: [
    {
      name: "url",
      label: "Website URL",
      type: "url",
      hint: "Enter a full URL, including https://.",
    },
  ],
  text: [
    {
      name: "text",
      label: "Text",
      type: "textarea",
      hint: "Enter the text to share.",
    },
  ],
  email: [
    {
      name: "email",
      label: "Email address",
      type: "email",
      hint: "Enter a valid email address.",
    },
  ],
  wifi: [
    {
      name: "ssid",
      label: "Network name (SSID)",
      hint: "Enter your network name.",
    },
    {
      name: "password",
      label: "Password (optional)",
      type: "password",
      hint: "Leave blank for an open network.",
    },
  ],
  phone: [
    {
      name: "phone",
      label: "Phone number",
      type: "tel",
      hint: "Use 3 to 15 digits, with an optional + prefix.",
    },
  ],
  sms: [
    {
      name: "phone",
      label: "Phone number",
      type: "tel",
      hint: "Use 3 to 15 digits, with an optional + prefix.",
    },
    { name: "message", label: "Message (optional)", type: "textarea" },
  ],
  contact: [
    { name: "name", label: "Full name", hint: "Enter a name." },
    {
      name: "contactPhone",
      label: "Phone number (optional)",
      type: "tel",
      hint: "Use 3 to 15 digits, with an optional + prefix.",
    },
    {
      name: "contactEmail",
      label: "Email address (optional)",
      type: "email",
      hint: "Enter a valid email address.",
    },
  ],
}

const styles = stylex.create({
  root: {
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      "@media (min-width: 800px)": "minmax(0, 1fr) minmax(0, 1fr)",
    },
    gap: { default: "2rem", "@media (min-width: 800px)": "4rem" },
    maxWidth: "1080px",
    width: "100%",
    marginInline: "auto",
    fontFamily: tokens["--font-sans"],
  },
  left: { display: "grid", alignContent: "start", gap: "1.5rem", minWidth: 0 },
  title: {
    fontSize: "1rem",
    fontWeight: 600,
    margin: 0,
    color: tokens["--foreground"],
  },
  subtitle: {
    fontSize: "0.875rem",
    color: tokens["--muted-foreground"],
    margin: "0.35rem 0 0",
  },
  choices: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(6rem, 1fr))",
    gap: "0.5rem",
    border: 0,
    padding: 0,
    margin: 0,
  },
  choice: {
    display: "grid",
    placeItems: "center",
    gap: "0.5rem",
    border: "1px solid",
    borderColor: tokens["--border"],
    borderRadius: tokens["--radius"],
    padding: "0.9rem 0.5rem",
    cursor: "pointer",
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    position: "relative",
    ":has(input:checked)": {
      borderColor: tokens["--foreground"],
      color: tokens["--foreground"],
      backgroundColor: tokens["--muted"],
    },
    ":has(input:focus-visible)": {
      outline: "2px solid",
      outlineColor: tokens["--ring"],
      outlineOffset: "2px",
    },
  },
  radio: { position: "absolute", opacity: 0, width: "1px", height: "1px" },
  field: { display: "grid", gap: "0.5rem" },
  hint: {
    overflowWrap: "anywhere",
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    margin: 0,
  },
  error: {
    color: tokens["--destructive-foreground"],
    fontSize: "0.8125rem",
    margin: 0,
  },
  preview: { display: "grid", alignContent: "start", gap: "1rem", minWidth: 0 },
})

const saveOptions = { only: ["codes"], preserveScroll: true }

interface StudioProps {
  canManageCodes: boolean
  codes?: SavedCode[]
}

export function QrStudio({ canManageCodes, codes }: StudioProps) {
  const id = useId()
  const [kind, setKind] = useState<QrKind>("url")
  const [values, setValues] = useState<QrFields>(qrFields)
  const [touched, setTouched] = useState(false)
  const [dynamic, setDynamic] = useState(false)
  const [createdId, setCreatedId] = useState<string>()
  const value = qrPayload(kind, values)
  const isDynamic = kind === "url" && dynamic

  const saved = codes?.find(
    (code) =>
      code.id === createdId &&
      code.destination === value &&
      code.status === "active",
  )

  const preview = isDynamic ? (saved?.url ?? "") : value

  const showCreatedCode = useEventCallback(
    ({ createdCodeId }: { createdCodeId?: string }) => {
      setCreatedId(createdCodeId)
    },
  )

  const chooseType = useEventCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const selected = kinds.find(
        (item) => item.value === event.currentTarget.value,
      )

      if (selected) {
        setKind(selected.value)
        setTouched(false)
      }
    },
  )

  return (
    <Box className={stylex.props(styles.root).className}>
      <Box className={stylex.props(styles.left).className}>
        <Box>
          <Heading className={stylex.props(styles.title).className}>
            Choose your content
          </Heading>
          <Text className={stylex.props(styles.subtitle).className}>
            Select what happens when someone scans your code.
          </Text>
        </Box>
        <Box
          render={<fieldset />}
          className={stylex.props(styles.choices).className}
          aria-label="QR code type"
        >
          {kinds.map(({ value: option, label, icon: Icon }) => (
            <Box
              render={
                <label aria-label={label} htmlFor={`${id}-kind-${option}`} />
              }
              className={stylex.props(styles.choice).className}
              key={option}
            >
              <input
                {...stylex.props(styles.radio)}
                type="radio"
                id={`${id}-kind-${option}`}
                name={`${id}-kind`}
                value={option}
                checked={kind === option}
                onChange={chooseType}
              />
              <Icon size={20} aria-hidden="true" />
              <Box render={<span />}>{label}</Box>
            </Box>
          ))}
        </Box>
        {fields[kind].map((field) => {
          const fieldId = `${id}-${field.name}`

          const props = {
            id: fieldId,
            value: values[field.name],
            maxLength: 2000,
            "aria-describedby": field.hint ? `${fieldId}-hint` : undefined,
            onBlur: () => setTouched(true),
            onChange: (
              event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) =>
              setValues({ ...values, [field.name]: event.currentTarget.value }),
          }

          return (
            <Box
              key={field.name}
              className={stylex.props(styles.field).className}
            >
              <Label htmlFor={fieldId}>{field.label}</Label>
              {field.type === "textarea" ? (
                <Textarea {...props} rows={5} />
              ) : (
                <Input {...props} type={field.type ?? "text"} />
              )}
              {field.hint && (
                <Text
                  id={`${fieldId}-hint`}
                  className={stylex.props(styles.hint).className}
                >
                  {field.hint}
                </Text>
              )}
            </Box>
          )
        })}
        {kind === "url" && (
          <Box className={stylex.props(styles.field).className}>
            <Label>
              <Checkbox
                checked={dynamic}
                onCheckedChange={setDynamic}
                aria-describedby={`${id}-dynamic-help`}
              />
              Dynamic QR
            </Label>
            <Text
              id={`${id}-dynamic-help`}
              className={stylex.props(styles.hint).className}
            >
              Save the link to change its destination later and count scans.
            </Text>
            {dynamic && !canManageCodes && (
              <a href="/auth/login">Sign in to save dynamic codes</a>
            )}
            {dynamic &&
              canManageCodes &&
              (saved ? (
                <output className={stylex.props(styles.hint).className}>
                  Saved. Your QR code points to {saved.url}
                </output>
              ) : (
                <Form
                  action="/codes"
                  method="post"
                  options={saveOptions}
                  onFlash={showCreatedCode}
                  disableWhileProcessing
                >
                  {({ processing, errors }) => (
                    <Box className={stylex.props(styles.field).className}>
                      <input
                        type="hidden"
                        name="name"
                        value={
                          value ? new URL(value).hostname.slice(0, 100) : ""
                        }
                      />
                      <input type="hidden" name="destination" value={value} />
                      <input type="hidden" name="status" value="active" />
                      <Button
                        type="submit"
                        disabled={!value || processing}
                        loading={processing}
                      >
                        Save dynamic QR
                      </Button>
                      <Text
                        role="alert"
                        className={stylex.props(styles.error).className}
                      >
                        {Object.values(errors).join(" ")}
                      </Text>
                    </Box>
                  )}
                </Form>
              ))}
          </Box>
        )}
        {touched && !value && (
          <Text role="alert" className={stylex.props(styles.error).className}>
            Check the fields above to create your QR code.
          </Text>
        )}
      </Box>
      <Box className={stylex.props(styles.preview).className}>
        <Box>
          <Heading className={stylex.props(styles.title).className}>
            Live preview
          </Heading>
          <Text className={stylex.props(styles.subtitle).className}>
            {isDynamic
              ? saved
                ? "Download this code to keep the same link after edits."
                : "Save the link to generate your dynamic code."
              : "Your code updates as you type."}
          </Text>
        </Box>
        <QrPreview value={preview} />
      </Box>
    </Box>
  )
}
