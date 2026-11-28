import { z } from "zod"

import { websiteUrl } from "@/features/qr/payloads"

export const codeName = z
  .string()
  .trim()
  .refine(
    (value) =>
      value.length > 0 &&
      Array.from(value).length <= 120 &&
      !/\p{Cc}/u.test(value),
    {
      error: "Enter a name with 1 to 120 characters and no control characters.",
    },
  )

export const codeDestination = websiteUrl
  .refine((value) => /^https?:\/\//.test(value) && !/\p{Cc}/u.test(value), {
    error: "Enter a full website URL starting with https:// or http://.",
  })
  .refine(
    (value) =>
      new TextEncoder().encode(value).length <= 2048 &&
      new URL(value).href.length <= 2048,
    { error: "Use a destination URL of at most 2048 bytes." },
  )

export const dynamicCode = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{21}$/),
  name: codeName,
  url: codeDestination,
  scans: z.int().nonnegative(),
})

export type DynamicCode = z.infer<typeof dynamicCode>

export type CodeDetails = Pick<DynamicCode, "name" | "url">
