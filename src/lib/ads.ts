/**
 * Google AdSense + Google's consent banner (Privacy & messaging CMP).
 *
 * Set NEXT_PUBLIC_ADSENSE_CLIENT to the publisher ID from AdSense, e.g. "ca-pub-1234567890123456".
 * While it is unset, no Google script loads, no banner shows and /ads.txt returns 404.
 *
 * The consent banner itself is configured in AdSense → Privacy & messaging → European regulations.
 * Google serves it through the AdSense tag below, so the site needs no other consent code.
 */
export const ADSENSE_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim()

export const adsEnabled = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT)

/** "ca-pub-123" → "pub-123", the form ads.txt uses. */
export function publisherId() {
  return ADSENSE_CLIENT.replace(/^ca-/, "")
}

/** Domains Google's ad and consent scripts need (used in the Content-Security-Policy). */
export const GOOGLE_ADS_SOURCES = [
  "https://*.googlesyndication.com",
  "https://*.google.com",
  "https://*.gstatic.com",
  "https://*.doubleclick.net",
  "https://*.googleadservices.com",
  "https://*.adtrafficquality.google",
  "https://fundingchoicesmessages.google.com",
]
