import { createBrowserApiClient } from "@qr/api/client"
import * as stylex from "@stylexjs/stylex"
import { useMutation, useQuery } from "@tanstack/react-query"
import { createFileRoute, Navigate } from "@tanstack/react-router"
import { LogOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { Wrap } from "@/components/ui/wrap"
import { DynamicEditor } from "@/features/dynamic-codes/components/dynamic-editor"
import {
  CodesRequestError,
  dynamicCodesQuery,
} from "@/features/dynamic-codes/queries"
import { editorStyles } from "@/features/qr/components/editor-layout"

const styles = stylex.create({
  page: { marginBlock: "2rem 4rem" },
  signOut: { marginInlineStart: "auto" },
})

export const Route = createFileRoute("/dashboard/")({
  // Keep session checks and owner data out of server-rendered HTML.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Dashboard — Yopem QR" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  pendingComponent: DashboardPending,
  component: Dashboard,
})

async function endSession() {
  const { response } = await createBrowserApiClient().POST("/auth/logout")

  if (response.status !== 204) throw new Error("Could not sign out")
}

export function Dashboard() {
  const codes = useQuery({
    ...dynamicCodesQuery,
    networkMode: "always",
    refetchOnMount: "always",
  })

  const { mutate, isPending, isError } = useMutation({
    mutationFn: endSession,
    networkMode: "always",
    onSuccess: () => {
      // Load a new document to discard the private query cache.
      window.location.replace("/auth/login")
    },
  })

  function retryCodes() {
    void codes.refetch()
  }

  // Wait for this visit's session check before showing cached owner data.
  if (!codes.isFetchedAfterMount || (codes.isError && codes.isFetching))
    return <DashboardPending />

  if (codes.error instanceof CodesRequestError && codes.error.status === 401)
    return <Navigate to="/auth/login" replace reloadDocument />

  if (!codes.isSuccess) return <DashboardError onRetry={retryCodes} />

  return (
    <Container xstyle={[editorStyles.shell, styles.page]}>
      <Stack>
        <Wrap>
          <Stack>
            <Heading render={<h1>Dashboard</h1>} />
            <Text>
              Manage your QR destinations and see how often people scan them.
            </Text>
          </Stack>
          <Button
            variant="outline"
            loading={isPending}
            xstyle={styles.signOut}
            onClick={() => mutate()}
          >
            <LogOutIcon size={16} aria-hidden="true" /> Sign out
          </Button>
        </Wrap>
        {isError && <Text role="alert">Could not sign out. Try again.</Text>}
        <DynamicEditor query={codes} />
      </Stack>
    </Container>
  )
}

export function DashboardPending() {
  return (
    <Container xstyle={[editorStyles.shell, styles.page]}>
      <Stack>
        <Heading render={<h1>Dashboard</h1>} />
        <output>Checking your session…</output>
      </Stack>
    </Container>
  )
}

export function DashboardError({ onRetry }: { onRetry: () => void }) {
  return (
    <Container xstyle={[editorStyles.shell, styles.page]}>
      <Stack>
        <Heading render={<h1>Dashboard</h1>} />
        <Text role="alert">Could not open your dashboard. Try again.</Text>
        <Wrap>
          <Button variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </Wrap>
      </Stack>
    </Container>
  )
}
