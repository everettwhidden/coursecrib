import type { Plan, School } from "../engine/types"
import type { Display } from "./display"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  display: Display
  plan: Plan
  dispatch: Dispatch
}

export function Sidebar({ school, display, plan, dispatch }: Props) {
  return (
    <aside className="sidebar">
      <label className="field">
        Major
        <select value={plan.major} onChange={(e) => dispatch({ type: "major", major: e.target.value })}>
          {school.majors.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      {display.majorsLink && <a href={display.majorsLink} target="_blank" rel="noreferrer">View all majors</a>}

      {school.settings.map((s) => (
        <label className="field capitalize" key={s.id}>
          {s.id}
          <select value={plan.settings[s.id]} onChange={(e) => dispatch({ type: "setting", setting: s.id, value: e.target.value })}>
            {s.options.map((o) => <option key={o} value={o}>{display.settingLabel?.(o) ?? o}</option>)}
          </select>
        </label>
      ))}

      <fieldset>
        <legend>{display.creditsTitle}</legend>
        {school.credits.map((credit) => {
          const on = plan.credits.includes(credit)
          return (
            <button key={credit} className="chip" aria-pressed={on} onClick={() => dispatch({ type: "credit", credit, on: !on })}>
              {display.creditLabel?.(credit, plan) ?? credit}
            </button>
          )
        })}
      </fieldset>
    </aside>
  )
}
