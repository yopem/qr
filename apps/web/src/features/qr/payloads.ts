import { z } from "zod"

export const payloadKinds = [
  { value: "url", label: "Website" },
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "sms", label: "SMS" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "contact", label: "Contact" },
] as const

export type PayloadKind = (typeof payloadKinds)[number]["value"]

const longContent = z.string().max(4096, "Enter 4096 characters or fewer.")

export const websiteUrl = z
  .string()
  .trim()
  .pipe(
    z.url({
      protocol: /^https?$/,
      error: "Enter a full website URL starting with https:// or http://.",
    }),
  )
  .refine((value) => /^https?:\/\//i.test(value), {
    error: "Enter a full website URL starting with https:// or http://.",
  })
  .pipe(
    z.string().refine(
      (value) => {
        const { username, password } = new URL(value)

        return !username && !password
      },
      { error: "Do not include a username or password in the URL." },
    ),
  )

const email = z
  .string()
  .trim()
  .pipe(z.email({ error: "Enter a valid email address." }))

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{3,15}$/, {
    error: "Enter 3 to 15 digits. You can start with +.",
  })

const text = z
  .string()
  .min(1, "Enter text.")
  .refine((value) => value.trim().length > 0, {
    error: "Enter text.",
  })

const optionalPhone = z
  .string()
  .trim()
  .pipe(z.union([z.literal(""), phone]))

const optionalEmail = z
  .string()
  .trim()
  .pipe(z.union([z.literal(""), email]))

export const localFields = {
  url: "",
  text: "",
  email: "",
  phone: "",
  message: "",
  ssid: "",
  password: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
}

type LocalFields = typeof localFields

function validateOnBlurAndSubmit(schema: z.ZodType<string, string>) {
  return { onBlur: schema, onSubmit: schema }
}

const phoneValidators = validateOnBlurAndSubmit(phone)

const textValidators = validateOnBlurAndSubmit(text)

interface PayloadField {
  name: keyof LocalFields
  label: string
  validators?: ReturnType<typeof validateOnBlurAndSubmit>
  control?: "textarea" | "password" | "email" | "tel" | "url"
  maxLength?: number
}

export const fieldsByKind: Record<PayloadKind, readonly PayloadField[]> = {
  url: [
    {
      name: "url",
      label: "Website URL",
      validators: validateOnBlurAndSubmit(longContent.pipe(websiteUrl)),
      control: "url",
    },
  ],
  text: [
    {
      name: "text",
      label: "Text",
      validators: validateOnBlurAndSubmit(longContent.pipe(text)),
      control: "textarea",
    },
  ],
  email: [
    {
      name: "email",
      label: "Email address",
      validators: validateOnBlurAndSubmit(email),
      control: "email",
      maxLength: 254,
    },
  ],
  phone: [
    {
      name: "phone",
      label: "Phone number",
      validators: phoneValidators,
      control: "tel",
      maxLength: 16,
    },
  ],
  sms: [
    {
      name: "phone",
      label: "Phone number",
      validators: phoneValidators,
      control: "tel",
      maxLength: 16,
    },
    {
      name: "message",
      label: "Message (optional)",
      validators: validateOnBlurAndSubmit(longContent),
      control: "textarea",
    },
  ],
  wifi: [
    {
      name: "ssid",
      label: "Network name (SSID)",
      validators: textValidators,
      maxLength: 128,
    },
    {
      name: "password",
      label: "WPA password (leave blank for an open network)",
      control: "password",
      maxLength: 128,
    },
  ],
  contact: [
    {
      name: "contactName",
      label: "Full name",
      validators: validateOnBlurAndSubmit(
        z.string().trim().min(1, "Enter a name."),
      ),
      maxLength: 120,
    },
    {
      name: "contactPhone",
      label: "Phone number (optional)",
      validators: validateOnBlurAndSubmit(optionalPhone),
      control: "tel",
      maxLength: 16,
    },
    {
      name: "contactEmail",
      label: "Email address (optional)",
      validators: validateOnBlurAndSubmit(optionalEmail),
      control: "email",
      maxLength: 254,
    },
  ],
}

function escapeWifi(value: string) {
  return value.replace(/[\\;,:"]/g, "\\$&")
}

function escapeContact(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n")
}

export function localPayload(kind: PayloadKind, values: LocalFields) {
  switch (kind) {
    case "url":
      return new URL(values.url.trim()).href
    case "text":
      return values.text
    case "email":
      return `mailto:${encodeURIComponent(values.email.trim()).replace("%40", "@")}`
    case "phone":
      return `tel:${values.phone.trim()}`
    case "sms":
      return `sms:${values.phone.trim()}${values.message ? `?body=${encodeURIComponent(values.message.toWellFormed())}` : ""}`
    case "wifi":
      return `WIFI:T:${values.password ? "WPA" : "nopass"};S:${escapeWifi(values.ssid)};${values.password ? `P:${escapeWifi(values.password)};` : ""};`
    case "contact": {
      const name = escapeContact(values.contactName.trim())

      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${name};;;;`,
        `FN:${name}`,
        ...(values.contactPhone.trim()
          ? [`TEL:${values.contactPhone.trim()}`]
          : []),
        ...(values.contactEmail.trim()
          ? [`EMAIL:${escapeContact(values.contactEmail.trim())}`]
          : []),
        "END:VCARD",
        "",
      ].join("\r\n")
    }
  }
}
