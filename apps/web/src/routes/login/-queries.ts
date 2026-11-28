import { createBrowserApiClient } from "@qr/api/client"
import { queryOptions } from "@tanstack/react-query"

export const loginSessionQuery = queryOptions({
  queryKey: ["login-session"],
  gcTime: 0,
  networkMode: "always",
  retry: false,
  refetchOnWindowFocus: false,
  queryFn: async ({ signal }) => {
    // Axum verifies the session before it returns the user's codes.
    const { response } = await createBrowserApiClient().GET("/api/codes", {
      signal,
      parseAs: "stream",
    })

    if (response.status === 401) return false

    if (response.status === 200) {
      await response.body?.cancel()

      return true
    }

    throw new Error("Could not check the session")
  },
})
