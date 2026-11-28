const backendPrefixes = ["/api", "/auth", "/r", "/checkout", "/webhooks"]

export function isBackendPath(path: string) {
  return (
    path === "/openapi.json" ||
    path === "/health" ||
    path === "/ready" ||
    backendPrefixes.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  )
}
