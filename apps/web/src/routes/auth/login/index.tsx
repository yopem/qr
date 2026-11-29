import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, QrCodeIcon } from "lucide-react"

import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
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
    <Container className="qr-signin wrap">
      <Card className="qr-signin-frame" data-enter="">
        <CardPanel className="qr-signin-panel">
          <Stack spacing="relaxed">
            <Stack spacing="compact">
              <Heading
                className="qr-page-title"
                render={<h1>Sign in to Yopem QR</h1>}
              />
              <Text tone="muted">
                Use your Yopem account to manage saved QR codes and see scan
                counts.
              </Text>
            </Stack>
            <Button
              size="lg"
              className="qr-primary"
              render={
                <a
                  href="/auth/authorize?return_to=%2Fdashboard"
                  aria-label="Sign in with Yopem"
                />
              }
            >
              Sign in with Yopem <ArrowRightIcon aria-hidden="true" size={17} />
            </Button>
            <Button variant="ghost" render={<Link to="/" />}>
              <ArrowLeftIcon aria-hidden="true" size={16} /> Back to Studio
            </Button>
          </Stack>
        </CardPanel>
        <Box className="qr-stage-ground qr-signin-art" aria-hidden="true">
          <QrCodeIcon className="qr-signin-mark" strokeWidth={1.25} />
        </Box>
      </Card>
    </Container>
  )
}
