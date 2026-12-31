import { Activity, useEffect, useState } from "react"
import type { School } from "../engine/types"
import { slugOf } from "../engine/coursePage"
import { AddPanel } from "./AddPanel"
import { CoursePage } from "./CoursePage"
import type { Display } from "./display"
import { Explore } from "./Explore"
import { Help } from "./Help"
import { Home } from "./Home"
import { House, HouseFilled, Info, InfoFilled, MapIcon, Moon, Sun, Telescope, TelescopeFilled } from "./icons"
import { Link } from "./Link"
import { PlanBar } from "./PlanBar"
import { PlanTable } from "./PlanTable"
import { loadTheme, saveTheme } from "./storage"
import { ToastBar } from "./ToastBar"
import { useExplore } from "./useExplore"
import { EXPLORE, HELP, HOME, PLAN, usePage } from "./usePage"
import { usePlanner } from "./usePlanner"

const startsDark = () => {
  const saved = loadTheme()
  return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function App({ school, display }: { school: School; display: Display }) {
  const { plan, toast, dispatch } = usePlanner(school)
  const explore = useExplore()
  const { path, slug } = usePage()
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

  const { catalog, help, home } = display
  const exploring = catalog && path === EXPLORE
  const onCourse = catalog && slug !== null
  const helping = !!help && path === HELP
  const atHome = !!home && path === HOME
  const planning = !exploring && !onCourse && !helping && !atHome

  const page =
    atHome ? null
    : exploring ? "Explore Courses"
    : helping ? "Help"
    : onCourse ? catalog.courses.find((c) => slugOf(c.name) === slug)?.name ?? "Course not found"
    : "Plan Your Courses"
  useEffect(() => {
    document.title = page ? `CourseCrib - ${page}` : "CourseCrib"
  }, [page])

  return (
    <>
      <header className="top-nav">
        {home ? <Link className="brand" to={HOME}>CourseCrib</Link> : <span className="brand">CourseCrib</span>}
        {(catalog || help) && (
          <nav className="nav-tabs">
            {/* phones only, on bigger screens it's the logo */}
            {home && <Link className="home-tab" to={HOME} aria-current={atHome ? "page" : undefined}>{atHome ? <HouseFilled /> : <House />}Home</Link>}
            <Link className="plan-tab" to={PLAN} aria-current={planning ? "page" : undefined}><MapIcon />Plan</Link>
            {catalog && (
              <Link to={EXPLORE} aria-current={exploring ? "page" : undefined}>
                {exploring ? <TelescopeFilled /> : <Telescope />}Explore
              </Link>
            )}
            {help && <Link to={HELP} aria-current={helping ? "page" : undefined}>{helping ? <InfoFilled /> : <Info />}Help</Link>}
          </nav>
        )}
        <button className="theme-btn" onClick={switchTheme} aria-label={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>

      {atHome && <Home text={home} dark={dark} hasExplore={!!catalog} />}
      {exploring && <Explore school={school} catalog={catalog} state={explore} />}
      {onCourse && <CoursePage key={slug} school={school} catalog={catalog} slug={slug} plan={plan} explore={explore} dispatch={dispatch} />}

      {/* hidden instead of removed, so the questions you opened stay open */}
      {help && <Activity mode={helping ? "visible" : "hidden"}><Help groups={help} catalog={catalog} /></Activity>}

      {/* only hidden on other pages, so the add panel and its search are still there when you come back */}
      <Activity mode={planning ? "visible" : "hidden"}>
        <div className={planning ? "page" : "page away"}>
          <main>
            {/* sits on top of the table like its first row, but doesn't scroll sideways with it */}
            <div className="plan-top">
              <PlanBar school={school} display={display} plan={plan} panelOpen={!!addingTo} dispatch={dispatch} />
              {note && <p className="note">{note}</p>}
            </div>
            <PlanTable school={school} display={display} plan={plan} addingTo={addingTo} onAdd={setAddingTo} dispatch={dispatch} />
          </main>

          {addingTo && (
            <AddPanel
              school={school} display={display} plan={plan} year={addingTo} dispatch={dispatch}
              onYear={setAddingTo} onClose={() => setAddingTo(null)}
            />
          )}
        </div>
      </Activity>

      <ToastBar toast={toast} dispatch={dispatch} />
    </>
  )
}
