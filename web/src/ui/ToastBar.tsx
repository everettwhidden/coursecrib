import { useEffect } from "react"
import type { Toast } from "../engine/types"
import type { Dispatch } from "./usePlanner"

export function ToastBar({ toast, dispatch }: { toast: (Toast & { id: number }) | null; dispatch: Dispatch }) {
  const id = toast?.id
  const time = toast?.undo ? 8000 : 4000

  useEffect(() => {
    if (id === undefined) return
    const timer = setTimeout(() => dispatch({ type: "closeToast" }), time)
    return () => clearTimeout(timer)
  }, [id, time, dispatch])

  return (
    // always on the page so screen readers notice when text shows up in it
    <div className="toasts" role="status">
      {toast && (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.undo && <button className="link" onClick={() => dispatch({ type: "undo" })}>Undo</button>}
          <button className="icon-btn" aria-label="Dismiss" onClick={() => dispatch({ type: "closeToast" })}>×</button>
        </div>
      )}
    </div>
  )
}
