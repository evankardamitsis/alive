import Script from "next/script"
import { ADSENSE_CLIENT, adsEnabled } from "@/lib/ads"

/**
 * Loads the AdSense tag on public pages. Google's certified consent banner (set up in
 * AdSense → Privacy & messaging) comes with it and asks EU visitors before any ad cookie is set.
 */
export function AdSenseScript() {
  if (!adsEnabled) return null
  return (
    <Script
      id="adsense"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
    />
  )
}
