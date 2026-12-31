import { useReducer } from "react"
import { act, start } from "../engine/actions"
import type { Action, School, Session, Toast } from "../engine/types"

interface State {
  session: Session
  toast: (Toast & { id: number }) | null
  clicks: number
}

type Event = Action | { type: "closeToast" }

export function usePlanner(school: School) {
  const [state, dispatch] = useReducer(
    (state: State, event: Event): State => {
      if (event.type === "closeToast") return { ...state, toast: null }
      const { session, toast } = act(school, state.session, event)
      const clicks = state.clicks + 1
      // the add panel can cover the plan, so say where it went
      const added: Toast | null =
        event.type === "addElective" ? { kind: "info", message: `Added to ${event.year.toLowerCase()} year`, undo: false } : null
      // every click replaces the last toast, so there's never an old undo button around
      const next = toast ?? added
      return { session, toast: next && { ...next, id: clicks }, clicks }
    },
    school,
    (school) => ({ session: start(school), toast: null, clicks: 0 }),
  )
  return { plan: state.session.plan, toast: state.toast, dispatch }
}

export type Dispatch = ReturnType<typeof usePlanner>["dispatch"]
