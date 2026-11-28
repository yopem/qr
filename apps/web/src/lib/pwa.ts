import { publicConfig } from "@qr/env/client"
import { Workbox } from "workbox-window"

export function registerPwa() {
  if (!publicConfig.isProduction || !("serviceWorker" in navigator)) return

  const worker = new Workbox("/sw.js")
  worker.addEventListener("waiting", () => {
    const update = document.getElementById("pwa-update")
    const button = document.getElementById("apply-pwa-update")

    if (!update || !button) return

    update.hidden = false
    button.addEventListener(
      "click",
      () => {
        update.hidden = true

        function reloadPage() {
          worker.removeEventListener("controlling", reloadPage)
          window.location.reload()
        }

        worker.addEventListener("controlling", reloadPage)
        worker.messageSkipWaiting()
      },
      { once: true },
    )
  })

  worker.register().catch(() => {
    console.warn("The app could not register the service worker")
  })
}
