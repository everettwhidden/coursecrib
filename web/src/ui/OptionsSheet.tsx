import { type ReactNode, useEffect, useEffectEvent, useRef } from "react"
import { useSwipeClose } from "./useSwipeClose"

// the plan's settings when there's no room for them in the bar.
// a sheet from the bottom on phones, a box in the middle on anything bigger
export function OptionsSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const close = useEffectEvent(onClose)
  useSwipeClose(sheet, backdrop, onClose, 767)

  useEffect(() => {
    // so the keyboard and screen readers start in here, and go back to the button after
    const before = document.activeElement as HTMLElement | null
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close() }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      before?.focus()
    }
  }, [])

  return (
    <>
      <div className="backdrop" ref={backdrop} onClick={onClose} />
      <div className="options" ref={sheet} role="dialog" aria-modal="true" aria-label="Options" tabIndex={-1}>
        <div className="grabber" />
        <header>
          <h2>Options</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </header>
        {children}
      </div>
    </>
  )
}
