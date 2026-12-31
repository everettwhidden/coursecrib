import { useEffect, useState, type MouseEvent } from "react"
import type { School } from "../engine/types"
import { AddPanel } from "./AddPanel"
import type { Display } from "./display"
import { Explore } from "./Explore"
import { MapIcon, Moon, Sun, Telescope, TelescopeFilled } from "./icons"
import { PlanBar } from "./PlanBar"
import { PlanTable } from "./PlanTable"
import { loadTheme, saveTheme } from "./storage"
import { ToastBar } from "./ToastBar"
import { useExplore } from "./useExplore"
import { type Page, usePage } from "./usePage"
import { usePlanner } from "./usePlanner"

const startsDark = () => {
  const saved = loadTheme()
  return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function App({ school, display }: { school: School; display: Display }) {
  const { plan, toast, dispatch } = usePlanner(school)
  const explore = useExplore()
  const { page, go } = usePage()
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

  const { catalog } = display
  const exploring = catalog && page === "explore"

  const onTab = (e: MouseEvent, to: Page) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return   // new tab, let the browser do it
    e.preventDefault()
    go(to)
  }

  return (
    <>
      <header className="top-nav">
        <span className="brand">CourseCrib</span>
        {catalog && (
          <nav className="nav-tabs">
            <a href="/plan" aria-current={exploring ? undefined : "page"} onClick={(e) => onTab(e, "plan")}><MapIcon />Plan</a>
            <a href="/explore" aria-current={exploring ? "page" : undefined} onClick={(e) => onTab(e, "explore")}>
              {exploring ? <TelescopeFilled /> : <Telescope />}Explore
            </a>
          </nav>
        )}
        <button className="theme-btn" onClick={switchTheme} aria-label={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>

      {exploring ? <Explore school={school} catalog={catalog} state={explore} /> : (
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
      )}

      <ToastBar toast={toast} dispatch={dispatch} />
    </>
  )
}
