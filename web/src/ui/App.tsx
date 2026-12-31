import { useEffect, useState } from "react"
import type { School } from "../engine/types"
import { AddPanel } from "./AddPanel"
import type { Display } from "./display"
import { Moon, Sun } from "./icons"
import { PlanBar } from "./PlanBar"
import { PlanTable } from "./PlanTable"
import { loadTheme, saveTheme } from "./storage"
import { ToastBar } from "./ToastBar"
import { usePlanner } from "./usePlanner"

const startsDark = () => {
  const saved = loadTheme()
  return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function App({ school, display }: { school: School; display: Display }) {
  const { plan, toast, dispatch } = usePlanner(school)
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [dark, setDark] = useState(startsDark)
  const note = display.majorNote?.(plan.major)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light"
  }, [dark])

  const switchTheme = () => {
    setDark(!dark)
    saveTheme(dark ? "light" : "dark")
  }

  return (
    <>
      <header className="top-nav">
        <span className="brand">CourseCrib</span>
        <button className="theme-btn" onClick={switchTheme} aria-label={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>

      <div className="page">
        <main>
          <PlanBar school={school} display={display} plan={plan} dispatch={dispatch} />
          {note && <p className="note">{note}</p>}
          <PlanTable school={school} display={display} plan={plan} addingTo={addingTo} onAdd={setAddingTo} dispatch={dispatch} />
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
