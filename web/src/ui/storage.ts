// keeps the plan (one per school) and light/dark in this browser
import { restore } from "../engine/saved"
import type { Plan, School } from "../engine/types"

const keyFor = (school: School) => `plan: ${school.name}`

// null if there's nothing saved. browsers can block storage, then it just acts like that
export function loadPlan(school: School) {
  try {
    const text = localStorage.getItem(keyFor(school))
    return text === null ? null : restore(school, JSON.parse(text))
  } catch {
    return null
  }
}

export function savePlan(school: School, plan: Plan) {
  try {
    localStorage.setItem(keyFor(school), JSON.stringify(plan))
  } catch {
    // blocked or full, the planner still works without it
  }
}

// null until they've picked one, then the system setting decides
export function loadTheme(): "light" | "dark" | null {
  try {
    const theme = localStorage.getItem("theme")
    return theme === "light" || theme === "dark" ? theme : null
  } catch {
    return null
  }
}

export function saveTheme(theme: "light" | "dark") {
  try {
    localStorage.setItem("theme", theme)
  } catch {
    // same as above
  }
}
