// lives in App so your search and filters are still there after visiting the plan
import { useState } from "react"
import { type Filters, NO_FILTERS, ORDERS } from "../engine/explore"
import { useNarrow } from "./useNarrow"

export function useExplore() {
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState(NO_FILTERS)
  const [order, setOrder] = useState(ORDERS[0]!)
  const [view, setView] = useState<"rows" | "grid">("rows")

  // the sidebar starts open, except on phones where it covers the page.
  // going from one size to the other starts over
  const phone = useNarrow(600)
  const [sidebar, setSidebar] = useState({ phone, open: !phone })
  const open = sidebar.phone === phone ? sidebar.open : !phone

  return {
    search, setSearch, filters, order, setOrder, view, open,
    toggle: (group: keyof Filters, option: string) => setFilters((f) => ({
      ...f,
      [group]: f[group].includes(option) ? f[group].filter((o) => o !== option) : [...f[group], option],
    })),
    clear: (group: keyof Filters) => setFilters((f) => ({ ...f, [group]: [] })),
    // from a course page: just this, nothing else narrowing the list
    showOnly: (group: keyof Filters, option: string) => { setFilters({ ...NO_FILTERS, [group]: [option] }); setOrder(ORDERS[0]!); setSearch("") },
    clearAll: () => { setFilters(NO_FILTERS); setOrder(ORDERS[0]!) },
    switchView: () => setView(view === "rows" ? "grid" : "rows"),
    toggleSidebar: () => setSidebar({ phone, open: !open }),
  }
}

export type ExploreState = ReturnType<typeof useExplore>
