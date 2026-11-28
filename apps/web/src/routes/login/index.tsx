import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/login/")({
  beforeLoad: () => {
    redirect({ to: "/auth/login", search: {}, replace: true, throw: true })
  },
})
