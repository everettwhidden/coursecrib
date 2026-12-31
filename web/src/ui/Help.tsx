import type { Catalog, HelpGroup } from "./display"
import { Feedback } from "./Feedback"
import { Question } from "./Question"

export function Help({ groups, catalog }: { groups: HelpGroup[]; catalog?: Catalog }) {
  return (
    <main className="help">
      {groups.map(({ title, items }) => (
        <section key={title}>
          <h2>{title}</h2>
          {items.map(({ question, answer, list }) => (
            <Question key={question} question={question}>
              <p>{answer}</p>
              {list && <ul>{list.map(([label, text]) => <li key={label}><strong>{label}:</strong> {text}</li>)}</ul>}
            </Question>
          ))}
        </section>
      ))}
      {catalog && <Feedback catalog={catalog} />}
    </main>
  )
}
