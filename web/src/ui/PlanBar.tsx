import type { Plan, School } from "../engine/types"
import type { Display } from "./display"
import { DownloadMenu } from "./DownloadMenu"
import { ChevronDown } from "./icons"
import { TagPicker } from "./TagPicker"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  display: Display
  plan: Plan
  dispatch: Dispatch
}

export function PlanBar({ school, display, plan, dispatch }: Props) {
  return (
    <div className="plan-bar">
      <Picker label="Major" value={plan.major} options={school.majors} onPick={(major) => dispatch({ type: "major", major })} />
      {school.settings.map((s) => (
        <Picker
          key={s.id} label={s.id[0]!.toUpperCase() + s.id.slice(1)} value={plan.settings[s.id]!} options={s.options} nameOf={display.settingLabel}
          onPick={(value) => dispatch({ type: "setting", setting: s.id, value })}
        />
      ))}
      <div className="credits">
        <span className="bar-label">{display.creditsTitle}</span>
        <TagPicker
          label={display.creditsTitle} empty="None" arrow options={school.credits} nameOf={(c) => display.creditLabel?.(c, plan) ?? c}
          picked={school.credits.filter((c) => plan.credits.includes(c))}
          onAdd={(credit) => dispatch({ type: "credit", credit, on: true })}
          onRemove={(credit) => dispatch({ type: "credit", credit, on: false })}
          onClear={() => dispatch({ type: "clearCredits" })}
        />
      </div>
      <div className="bar-buttons">
        <DownloadMenu school={school} display={display} plan={plan} dispatch={dispatch} />
        <button className="reset" onClick={() => dispatch({ type: "reset" })}>Reset</button>
      </div>
    </div>
  )
}

interface PickerProps {
  label: string
  value: string
  options: string[]
  nameOf?: (option: string) => string
  onPick: (value: string) => void
}

function Picker({ label, value, options, nameOf = (o) => o, onPick }: PickerProps) {
  return (
    <div className="bar-item">
      <span className="bar-label">{label}</span>
      <span className="bar-value">{nameOf(value)}<ChevronDown /></span>
      {/* invisible, on top of the text, same trick as the cards */}
      <select aria-label={label} value={value} onChange={(e) => onPick(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{nameOf(o)}</option>)}
      </select>
    </div>
  )
}
