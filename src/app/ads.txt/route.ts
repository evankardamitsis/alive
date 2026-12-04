import { adsEnabled, publisherId } from "@/lib/ads"

// https://support.google.com/adsense/answer/12171612
export function GET() {
  if (!adsEnabled) return new Response("Not found", { status: 404 })
  return new Response(`google.com, ${publisherId()}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  })
}
