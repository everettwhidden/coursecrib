import { useEffect, useState } from "react"
import type { School } from "../engine/types"
import { AddPanel } from "./AddPanel"
import type { Display } from "./display"
import { Moon, Sliders, Sun } from "./icons"
import { Sidebar } from "./Sidebar"
import { ToastBar } from "./ToastBar"
import { usePlanner } from "./usePlanner"
import { YearColumn } from "./YearColumn"

const isPhone = () => window.matchMedia("(max-width: 600px)").matches
const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches

export function App({ school, display }: { school: School; display: Display }) {
  const { plan, toast, dispatch } = usePlanner(school)
  const [sidebarOpen, setSidebarOpen] = useState(() => !isPhone())
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [dark, setDark] = useState(prefersDark)
  const note = display.majorNote?.(plan.major)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light"
  }, [dark])

  return (
    <>
      <header className="top-nav">
        <span className="brand">CourseCrib</span>
        <button className="icon-btn" onClick={() => setDark(!dark)} aria-label={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>

      <div className="page">
        {sidebarOpen && (
          <>
            <div className="backdrop phone-only" onClick={() => setSidebarOpen(false)} />
            <Sidebar school={school} display={display} plan={plan} dispatch={dispatch} />
          </>
        )}

        <main>
          <button className="toolbar-btn" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Sliders /> Options
          </button>
          {note && <p className="note">{note}</p>}
          <div className="grid-scroll">
            <div className="grid" style={{ "--years": school.years.length } as React.CSSProperties}>
              {school.years.map((year) => (
                <YearColumn
                  key={year} school={school} display={display} plan={plan} year={year} dispatch={dispatch}
                  isTarget={addingTo === year} onAdd={() => setAddingTo(year)}
                />
              ))}
            </div>
          </div>
        </main>

        {addingTo && (
          <AddPanel
            school={school} display={display} plan={plan} year={addingTo} dispatch={dispatch}
            onYear={setAddingTo} onClose={() => setAddingTo(null)}
          />
        )}
      </div>

      <ToastBar toast={toast} dispatch={dispatch} />
    </>
  )
}
