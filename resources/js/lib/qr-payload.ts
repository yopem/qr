export const qrKinds = [
  "url",
  "text",
  "email",
  "wifi",
  "phone",
  "sms",
  "contact",
] as const

export type QrKind = (typeof qrKinds)[number]

export const qrFields = {
  url: "",
  text: "",
  email: "",
  phone: "",
  message: "",
  ssid: "",
  password: "",
  name: "",
  contactPhone: "",
  contactEmail: "",
}

export type QrFields = typeof qrFields

const phonePattern = /^\+?[0-9]{3,15}$/

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function wifiEscape(value: string) {
  return value.replace(/[\\;,:"]/g, "\\$&")
}

function contactEscape(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n")
}

export function qrPayload(kind: QrKind, fields: QrFields) {
  const phone = fields.phone.trim()
  const email = fields.email.trim()

  switch (kind) {
    case "url": {
      try {
        const url = new URL(fields.url.trim())

        if (!/^https?:$/.test(url.protocol) || url.username || url.password)
          return ""

        return url.href
      } catch {
        return ""
      }
    }

    case "text":
      return fields.text.trim() ? fields.text : ""
    case "email":
      return emailPattern.test(email)
        ? `mailto:${encodeURIComponent(email).replace("%40", "@")}`
        : ""
    case "phone":
      return phonePattern.test(phone) ? `tel:${phone}` : ""
    case "sms":
      return phonePattern.test(phone)
        ? `sms:${phone}${fields.message ? `?body=${encodeURIComponent(fields.message.toWellFormed())}` : ""}`
        : ""
    case "wifi":
      return fields.ssid.trim()
        ? `WIFI:T:${fields.password ? "WPA" : "nopass"};S:${wifiEscape(fields.ssid)};${fields.password ? `P:${wifiEscape(fields.password)};` : ""};`
        : ""
    case "contact": {
      const name = fields.name.trim()
      const contactPhone = fields.contactPhone.trim()
      const contactEmail = fields.contactEmail.trim()

      if (
        !name ||
        (contactPhone && !phonePattern.test(contactPhone)) ||
        (contactEmail && !emailPattern.test(contactEmail))
      )
        return ""

      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${contactEscape(name)};;;;`,
        `FN:${contactEscape(name)}`,
        ...(contactPhone ? [`TEL:${contactPhone}`] : []),
        ...(contactEmail ? [`EMAIL:${contactEscape(contactEmail)}`] : []),
        "END:VCARD",
        "",
      ].join("\r\n")
    }
  }
}
