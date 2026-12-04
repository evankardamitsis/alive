"use client"

type GoogleFC = { callbackQueue?: Array<() => void>; showRevocationMessage?: () => void }

/** Re-opens Google's consent banner so visitors can change or withdraw their choice. */
export function CookieSettingsButton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  function open() {
    const w = window as unknown as { googlefc?: GoogleFC }
    w.googlefc = w.googlefc || {}
    w.googlefc.callbackQueue = w.googlefc.callbackQueue || []
    w.googlefc.callbackQueue.push(() => w.googlefc?.showRevocationMessage?.())
  }
  return (
    <button type="button" onClick={open} className={className} style={style}>
      Ρυθμίσεις cookies
    </button>
  )
}
