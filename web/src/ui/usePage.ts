// which page is open, from the url. enough routing for a couple of pages
import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

export type Page = "plan" | "explore"

const read = (): Page => (location.pathname.replace(/\/+$/, "") === "/explore" ? "explore" : "plan")
const subscribe = (update: () => void) => {
  addEventListener("popstate", update)   // back and forward
  return () => removeEventListener("popstate", update)
}

const spots: Partial<Record<Page, number>> = {}   // how far down each page was

export function usePage() {
  const page = useSyncExternalStore(subscribe, read)
  const go = (next: Page) => {
    if (next === page) return
    spots[page] = scrollY
    history.pushState(null, "", `/${next}`)
    // pushState doesn't tell anyone. draw the new page now so it's tall enough to scroll
    flushSync(() => { dispatchEvent(new PopStateEvent("popstate")) })
    scrollTo(0, spots[next] ?? 0)
  }
  return { page, go }
}
