import * as stylex from "@stylexjs/stylex"
import { createFileRoute } from "@tanstack/react-router"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"

export const Route = createFileRoute("/auth/login/")({
  component: LoginRoute,
  head: () => ({
    meta: [
      { title: "Log in — Yopem QR" },
      {
        name: "description",
        content: "Log in to manage your dynamic QR codes.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
})

export function LoginRoute() {
  return (
    <Box variant="loginPage">
      <Card xstyle={styles.card}>
        <CardPanel>
          <Stack spacing="relaxed" layout="centered">
            <Stack spacing="compact" layout="centered">
              <Heading render={<h1>Welcome</h1>} />
              <Text tone="muted">Use your Yopem account to continue</Text>
            </Stack>
            <Button
              variant="outline"
              render={
                <a
                  href="/auth/authorize?return_to=%2Fdashboard"
                  aria-label="Log in with Yopem"
                />
              }
            >
              Log in with Yopem
            </Button>
          </Stack>
        </CardPanel>
      </Card>
    </Box>
  )
}

const styles = stylex.create({
  card: { inlineSize: "min(100%, 420px)" },
})
