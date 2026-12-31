import { useState } from "react"
import type { Catalog, HelpGroup } from "./display"
import { Feedback } from "./Feedback"
import { ChevronRight } from "./icons"

export function Help({ groups, catalog }: { groups: HelpGroup[]; catalog?: Catalog }) {
  return (
    <main className="help">
      {groups.map(({ title, items }) => (
        <section key={title}>
          <h2>{title}</h2>
          {items.map((item) => <Question key={item.question} {...item} />)}
        </section>
      ))}
      {catalog && <Feedback catalog={catalog} />}
    </main>
  )
}

// not a <details>, some browsers hide those the moment they close so they can't slide shut
function Question({ question, answer, list }: HelpGroup["items"][number]) {
  const [open, setOpen] = useState(false)
  return (
    <div className={open ? "question open" : "question"}>
      <h3><button aria-expanded={open} onClick={() => setOpen(!open)}>{question}<ChevronRight /></button></h3>
      <div className="answer">
        <div>
          <div className="answer-text">
            <p>{answer}</p>
            {list && <ul>{list.map(([label, text]) => <li key={label}><strong>{label}:</strong> {text}</li>)}</ul>}
          </div>
        </div>
      </div>
    </div>
  )
}
