import { type RefObject, useEffect, useEffectEvent } from "react"

const CLOSE_DISTANCE = 0.25   // past a quarter of the sheet's height
const CLOSE_SPEED = 0.5       // or a flick faster than this, px per ms
const SLIDE = { duration: 250, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }

// drag a bottom sheet down to close it. does nothing on screens wider than maxWidth.
// inside a list it only drags once the list is at the top, otherwise it scrolls like normal
export function useSwipeClose(sheetRef: RefObject<HTMLElement | null>, backdropRef: RefObject<HTMLElement | null>, onClose: () => void, maxWidth = 600) {
  const close = useEffectEvent(onClose)

  useEffect(() => {
    const sheet = sheetRef.current!, backdrop = backdropRef.current!
    let dragging = false, closing = false, inList = false
    let startY = 0, dy = 0
    let recent: [time: number, y: number][] = []   // for how fast the finger was going at the end

    // follows the finger. going up only stretches a little
    const move = (to: number) => {
      sheet.style.transform = to ? `translateY(${to}px)` : ""
      backdrop.style.opacity = to ? String(Math.min(1, 1 - to / sheet.offsetHeight)) : ""
    }
    // animates from where the finger let go
    const slide = (to: number) => {
      const from = { transform: sheet.style.transform || "none", opacity: backdrop.style.opacity || "1" }
      move(to)
      backdrop.animate({ opacity: [from.opacity, backdrop.style.opacity || "1"] }, SLIDE)
      return sheet.animate({ transform: [from.transform, sheet.style.transform || "none"] }, SLIDE)
    }

    const onStart = (e: TouchEvent) => {
      if (dragging) {   // second finger
        dragging = false
        slide(0)
        return
      }
      const target = e.target as Element
      if (closing || e.touches.length > 1 || !matchMedia(`(max-width: ${maxWidth}px)`).matches || target.closest("input")) return
      inList = false
      for (let el: Element | null = target; el && el !== sheet; el = el.parentElement) {
        if (el.scrollTop > 0) return
        if (el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto") inList = true
      }
      startY = e.touches[0]!.clientY
      recent = [[performance.now(), startY]]
      dy = 0
      dragging = true
    }

    const onMove = (e: TouchEvent) => {
      if (!dragging) return
      const y = e.touches[0]!.clientY, now = performance.now()
      dy = y - startY
      recent.push([now, y])
      while (recent.length > 2 && now - recent[0]![0] > 100) recent.shift()
      if (inList && dy < 0) {   // swiping up a list is just scrolling
        dragging = false
        move(0)
        return
      }
      move(dy > 0 ? dy : dy / 4)
      if (e.cancelable) e.preventDefault()   // or the list scrolls too
    }

    const onEnd = (e: TouchEvent) => {
      if (!dragging) return
      dragging = false
      if (!dy) return
      const [t0, y0] = recent[0]!, [t1, y1] = recent.at(-1)!
      const speed = t1 > t0 ? (y1 - y0) / (t1 - t0) : 0
      const enough = dy > sheet.offsetHeight * CLOSE_DISTANCE || (dy > 20 && speed > CLOSE_SPEED)
      if (e.type === "touchcancel" || !enough) {
        slide(0)
        return
      }
      closing = true
      slide(sheet.offsetHeight).onfinish = () => close()
    }

    // not react's onTouchMove, that one can't stop the scrolling
    sheet.addEventListener("touchstart", onStart, { passive: true })
    sheet.addEventListener("touchmove", onMove, { passive: false })
    sheet.addEventListener("touchend", onEnd)
    sheet.addEventListener("touchcancel", onEnd)
    return () => {
      sheet.removeEventListener("touchstart", onStart)
      sheet.removeEventListener("touchmove", onMove)
      sheet.removeEventListener("touchend", onEnd)
      sheet.removeEventListener("touchcancel", onEnd)
    }
  }, [sheetRef, backdropRef, maxWidth])
}
