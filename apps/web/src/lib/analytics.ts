import { publicConfig } from "@qr/env/client"

const consentKey = "qr.analytics-consent"

const consentEvent = "qr-analytics-consent"

export const googleAnalyticsAvailable =
  publicConfig.analyticsEnabled === "true" &&
  Boolean(publicConfig.gaMeasurementId)

interface AnalyticsWindow extends Window {
  dataLayer?: IArguments[]
  umami?: {
    track: (payload: { url: string; title: string; referrer: string }) => void
  }
}

export function googleAnalyticsAllowed() {
  try {
    return window.localStorage.getItem(consentKey) === "granted"
  } catch {
    return false
  }
}

export function setGoogleAnalyticsAllowed(allowed: boolean) {
  try {
    window.localStorage.setItem(consentKey, allowed ? "granted" : "denied")
  } catch {
    return false
  }

  window.dispatchEvent(new Event(consentEvent))

  return true
}

export function subscribeToGoogleAnalyticsConsent(notify: () => void) {
  function storageChanged(event: StorageEvent) {
    if (!event.key || event.key === consentKey) notify()
  }

  window.addEventListener("storage", storageChanged)
  window.addEventListener(consentEvent, notify)

  return () => {
    window.removeEventListener("storage", storageChanged)
    window.removeEventListener(consentEvent, notify)
  }
}

function gtag(..._command: unknown[]) {
  const browser: AnalyticsWindow = window
  browser.dataLayer ??= []
  // GA4 reads Arguments objects and ignores arrays.
  // eslint-disable-next-line prefer-rest-params
  browser.dataLayer.push(arguments)
}

function setGoogleConsent(
  mode: "default" | "update",
  status: "denied" | "granted",
) {
  gtag("consent", mode, {
    analytics_storage: status,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  })
}

function analyticsScript(src: string) {
  const script = document.createElement("script")
  script.async = true
  script.src = src
  script.referrerPolicy = "no-referrer"

  return script
}

export function initializeAnalytics() {
  if (publicConfig.analyticsEnabled !== "true") return

  const { gaMeasurementId, umamiScriptUrl, umamiWebsiteId } = publicConfig

  const title = "Yopem QR"

  const googlePageFields = {
    page_location: `${window.location.origin}/`,
    page_referrer: "",
    page_title: title,
  }

  let googleLoaded = false

  let googleAllowed = false
  let umamiStarted = false
  let umamiReady = false
  let previousPath: string | undefined

  function trackGooglePageView() {
    if (!gaMeasurementId || !googleAllowed) return

    if (!googleLoaded) {
      googleLoaded = true
      gtag("js", new Date())
      gtag("config", gaMeasurementId, {
        ...googlePageFields,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      })
      const url = new URL("https://www.googletagmanager.com/gtag/js")
      url.searchParams.set("id", gaMeasurementId)
      document.head.append(analyticsScript(url.href))
    }

    gtag("event", "page_view", googlePageFields)
  }

  function updateGoogleConsent() {
    if (!gaMeasurementId) return

    const allowed = googleAnalyticsAllowed()

    if (googleAllowed === allowed) return

    googleAllowed = allowed
    Reflect.set(window, `ga-disable-${gaMeasurementId}`, !allowed)
    setGoogleConsent("update", allowed ? "granted" : "denied")

    if (previousPath === "/") trackGooglePageView()
  }

  function trackUmamiPageView() {
    const browser: AnalyticsWindow = window
    browser.umami?.track({ url: "/", title, referrer: "" })
  }

  if (gaMeasurementId) {
    setGoogleConsent("default", "denied")
    updateGoogleConsent()
    subscribeToGoogleAnalyticsConsent(updateGoogleConsent)
  }

  function startUmami() {
    if (umamiStarted || !umamiScriptUrl || !umamiWebsiteId) return

    umamiStarted = true
    const script = analyticsScript(umamiScriptUrl)
    script.dataset.websiteId = umamiWebsiteId
    script.dataset.autoTrack = "false"
    script.dataset.excludeSearch = "true"
    script.dataset.excludeHash = "true"
    script.addEventListener(
      "load",
      () => {
        umamiReady = true

        if (previousPath === "/") trackUmamiPageView()
      },
      { once: true },
    )
    document.head.append(script)
  }

  return function trackPageView(pathname: string) {
    if (pathname === previousPath) return

    previousPath = pathname

    if (pathname !== "/") return

    trackGooglePageView()
    startUmami()

    if (umamiReady) trackUmamiPageView()
  }
}
