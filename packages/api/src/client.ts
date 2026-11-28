import createClient from "openapi-fetch"

import type { paths } from "./schema.gen"

// The browser sets Origin for writes. Keep it required in the server contract.
type BrowserOperation<Operation> = Operation extends {
  parameters: infer Parameters extends { header: { Origin: string } }
}
  ? Omit<Operation, "parameters"> & {
      parameters: Omit<Parameters, "header"> & {
        header?: Omit<Parameters["header"], "Origin"> & { Origin?: never }
      }
    }
  : Operation

type BrowserPaths = {
  [Path in "/api/codes" | "/api/codes/{id}" | "/auth/logout"]: {
    [Method in keyof paths[Path]]: BrowserOperation<paths[Path][Method]>
  }
}

function requestWithTimeout(request: Request) {
  return fetch(request, {
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
  })
}

export function createBrowserApiClient() {
  if (globalThis.window === undefined) {
    throw new Error("The API client requires a browser")
  }

  return createClient<BrowserPaths>({
    baseUrl: window.location.origin,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    fetch: requestWithTimeout,
  })
}
