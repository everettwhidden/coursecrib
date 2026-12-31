import { useSyncExternalStore } from "react"

const subscribe = (update: () => void) => {
  addEventListener("resize", update)
  return () => removeEventListener("resize", update)
}

// for the few things css can't change by itself. same numbers as in app.css
export const useNarrow = (width: number) => useSyncExternalStore(subscribe, () => innerWidth <= width)
