import { createBrowserApiClient } from "@qr/api/client"
import { mutationOptions, queryOptions } from "@tanstack/react-query"

import type { CodeDetails } from "./schema"

import { dynamicCode } from "./schema"

export class CodesRequestError extends Error {
  constructor(readonly status: number) {
    super("Dynamic QR request failed")
  }
}

export function codesErrorMessage(error: Error, fallback: string) {
  if (!(error instanceof CodesRequestError)) return fallback

  switch (error.status) {
    case 400:
      return "Check the name and destination URL, then try again."
    case 401:
      return "Your session ended. Sign in to manage dynamic codes."
    case 403:
      return "This site could not authorize the change. Reload the page and try again."
    case 404:
      return "This code no longer exists. Refresh the list."
    case 429:
      return "Too many requests. Wait a moment, then try again."
    default:
      return fallback
  }
}

export const dynamicCodesQuery = queryOptions({
  queryKey: ["dynamic-codes"],
  gcTime: 0,
  retry: false,
  queryFn: async ({ signal }) => {
    const { data, response } = await createBrowserApiClient().GET(
      "/api/codes",
      { signal },
    )

    if (!response.ok) throw new CodesRequestError(response.status)

    return dynamicCode.array().parse(data)
  },
})

export const saveDynamicCode = mutationOptions({
  retry: false,
  mutationFn: async ({
    id,
    details,
  }: {
    id?: string
    details: CodeDetails
  }) => {
    const api = createBrowserApiClient()

    const { data, response } = id
      ? await api.PATCH("/api/codes/{id}", {
          params: { path: { id } },
          body: details,
        })
      : await api.POST("/api/codes", { body: details })

    if (!response.ok) throw new CodesRequestError(response.status)

    return dynamicCode.parse(data)
  },
})

export const deleteDynamicCode = mutationOptions({
  retry: false,
  mutationFn: async (id: string) => {
    const { response } = await createBrowserApiClient().DELETE(
      "/api/codes/{id}",
      { params: { path: { id } } },
    )

    if (!response.ok) throw new CodesRequestError(response.status)
  },
})
