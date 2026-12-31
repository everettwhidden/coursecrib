import { useState } from "react"
import type { Plan, School } from "../engine/types"
import type { Display } from "./display"
import { DownloadMenu } from "./DownloadMenu"
import { ChevronDown, Menu } from "./icons"
import { OptionsSheet } from "./OptionsSheet"
import { TagPicker } from "./TagPicker"
import { useNarrow } from "./useNarrow"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  display: Display
  plan: Plan
  panelOpen: boolean   // the add panel takes some of the width
  dispatch: Dispatch
}

const PANEL = 380

export function PlanBar({ school, display, plan, panelOpen, dispatch }: Props) {
  // with a long major and every credit picked, this is about where it stops looking good
  const taken = panelOpen ? PANEL : 0
  const small = useNarrow(1149 + taken)
  const [open, setOpen] = useState(false)

  const options = (
    <>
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
    </>
  )

  return (
    <div className={small ? "plan-bar small" : "plan-bar"}>
      {small
        ? <button className="options-btn" aria-label="Options" aria-haspopup="dialog" onClick={() => setOpen(true)}><Menu /></button>
        : options}
      {small && open && <OptionsSheet onClose={() => setOpen(false)}>{options}</OptionsSheet>}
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
