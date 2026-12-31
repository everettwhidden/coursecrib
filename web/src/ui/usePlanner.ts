import { useEffect, useReducer } from "react"
import { type Result, act, start } from "../engine/actions"
import type { Action, School, Session, Toast } from "../engine/types"
import { loadPlan, savePlan } from "./storage"

interface State {
  session: Session
  toast: (Toast & { id: number }) | null
  clicks: number
  shown: number   // toasts so far
}

type Event = (Action & { tell?: boolean }) | { type: "say"; message: string } | { type: "closeToast" } | { type: "clearCredits" } | { type: "reset" }

const isFresh = (school: School, { plan }: Session) => JSON.stringify(plan) === JSON.stringify(start(school).plan)

// the clicks that aren't a single engine action
function handle(school: School, session: Session, event: Exclude<Event, { type: "closeToast" | "say" }>): Result {
  if (event.type === "clearCredits") return clearCredits(school, session)
  if (event.type === "reset") {
    return { session: { ...start(school), undo: session.plan }, toast: { kind: "info", message: "Plan reset", undo: true } }
  }
  return act(school, session, event)
}

// takes every credit off in one step, so one undo brings them all back
function clearCredits(school: School, before: Session): Result {
  let session = before
  for (const credit of before.plan.credits) {
    const result = act(school, session, { type: "credit", credit, on: false })
    if (result.toast?.kind === "error") return { session: before, toast: result.toast }
    session = result.session
  }
  return { session: { plan: session.plan, undo: before.plan }, toast: { kind: "info", message: "Cleared credits", undo: true } }
}

function open(school: School): State {
  const saved = loadPlan(school)
  if (!saved) return { session: start(school), toast: null, clicks: 0, shown: 0 }
  const message = "Some courses changed since your last visit, check your plan"
  return {
    session: { plan: saved.plan, undo: null },
    toast: saved.lostSome ? { kind: "info", message, undo: false, id: 0 } : null,
    clicks: 0,
    shown: 0,
  }
}

export function usePlanner(school: School) {
  const [state, dispatch] = useReducer(
    (state: State, event: Event): State => {
      if (event.type === "closeToast") return { ...state, toast: null }
      const shown = state.shown + 1
      if (event.type === "say") return { ...state, shown, toast: { kind: "info", message: event.message, undo: false, id: shown } }
      // already reset, so leave everything alone. a double click would lose the undo otherwise
      if (event.type === "reset" && isFresh(school, state.session)) return state
      const { session, toast } = handle(school, state.session, event)
      // the add panel can cover the plan, so say where it went
      const done: Toast | null =
        event.type === "addElective" ? { kind: "info", message: `Added to ${event.year.toLowerCase()} year`, undo: false }
        : event.type === "removeElective" && event.tell ? { kind: "info", message: `Removed from ${event.year.toLowerCase()} year`, undo: false }
        : null
      // every click replaces the last toast, so there's never an old undo button around
      const next = toast ?? done
      return { session, toast: next && { ...next, id: shown }, clicks: state.clicks + 1, shown }
    },
    school,
    open,
  )
  const { plan } = state.session
  const touched = state.clicks > 0

  // only after a click, so just opening the page never writes over what's saved
  useEffect(() => {
    if (touched) savePlan(school, plan)
  }, [school, plan, touched])

  return { plan, toast: state.toast, dispatch }
}

export type Dispatch = ReturnType<typeof usePlanner>["dispatch"]
