const backendPrefixes = ["/api", "/auth", "/r", "/checkout", "/webhooks"]

export function isLoginPath(path: string) {
  return path === "/auth/login" || path === "/auth/login/"
}

export function isBackendPath(path: string) {
  if (isLoginPath(path)) return false

  return (
    path === "/openapi.json" ||
    path === "/health" ||
    path === "/ready" ||
    backendPrefixes.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  )
}
