// which page is open, from the url. enough routing for a few pages
import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

export const PLAN = "/plan"
export const EXPLORE = "/explore"
export const HELP = "/help"
const COURSE = "/course/"

// the plan is also the home page for now
const read = () => location.pathname.replace(/\/+$/, "") || PLAN
const subscribe = (update: () => void) => {
  addEventListener("popstate", update)   // back and forward
  return () => removeEventListener("popstate", update)
}

const spots: Record<string, number> = {}   // how far down each page was

export function usePage() {
  const path = useSyncExternalStore(subscribe, read)
  return { path, slug: path.startsWith(COURSE) ? path.slice(COURSE.length) : null }
}

export const coursePath = (slug: string) => COURSE + slug

// top: start at the top instead of where you left off
export function go(to: string, top = false) {
  const from = read()
  if (to === from) return
  const onCourse = from.startsWith(COURSE)
  if (!onCourse) spots[from] = scrollY
  // course to course swaps the page, so back still goes to wherever they came from
  if (onCourse && to.startsWith(COURSE)) history.replaceState(history.state, "", to)
  else history.pushState({ from }, "", to)
  // neither of those tells anyone. draw the new page now so it's tall enough to scroll
  flushSync(() => { dispatchEvent(new PopStateEvent("popstate")) })
  scrollTo(0, top ? 0 : (spots[to] ?? 0))
}

// the page before this course, null if they opened the link directly
export const cameFrom = (): string | null => history.state?.from ?? null

export function goBack() {
  if (cameFrom()) history.back()
  else go(EXPLORE)
}
