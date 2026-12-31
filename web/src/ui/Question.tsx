import { useState, type ReactNode } from "react"
import { ChevronRight } from "./icons"

// a question that slides open
// not a <details>, some browsers hide those the moment they close so they can't slide shut
export function Question({ question, startsOpen = false, children }: { question: string; startsOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startsOpen)
  return (
    <div className={open ? "question open" : "question"}>
      <h3><button aria-expanded={open} onClick={() => setOpen(!open)}>{question}<ChevronRight /></button></h3>
      <div className="answer">
        <div>
          <div className="answer-text">{children}</div>
        </div>
      </div>
    </div>
  )
}
