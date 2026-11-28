import { useState, useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import {
  googleAnalyticsAllowed,
  googleAnalyticsAvailable,
  setGoogleAnalyticsAllowed,
  subscribeToGoogleAnalyticsConsent,
} from "@/lib/analytics"

function defaultConsent() {
  return false
}

export function AnalyticsPreference() {
  const allowed = useSyncExternalStore(
    subscribeToGoogleAnalyticsConsent,
    googleAnalyticsAllowed,
    defaultConsent,
  )

  const [saveFailed, setSaveFailed] = useState(false)

  if (!googleAnalyticsAvailable) return null

  function changeConsent() {
    setSaveFailed(!setGoogleAnalyticsAllowed(!allowed))
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={changeConsent}>
        {allowed ? "Turn off Google Analytics" : "Allow Google Analytics"}
      </Button>
      {saveFailed && <output>The browser could not save your choice.</output>}
    </>
  )
}
