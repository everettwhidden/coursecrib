import { useRef, useState, type FocusEvent } from "react"
import { type Format, downloadPlan } from "../download"
import type { Plan, School } from "../engine/types"
import type { Display } from "./display"
import { FileDown, FileText, ImageIcon, Sheet } from "./icons"
import { useDismiss } from "./useDismiss"
import type { Dispatch } from "./usePlanner"

const FORMATS: { format: Format; name: string; icon: React.ReactNode }[] = [
  { format: "xlsx", name: "Excel", icon: <Sheet /> },
  { format: "pdf", name: "PDF", icon: <FileText /> },
  { format: "png", name: "Image", icon: <ImageIcon /> },
]

interface Props {
  school: School
  display: Display
  plan: Plan
  dispatch: Dispatch
}

export function DownloadMenu({ school, display, plan, dispatch }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  useDismiss(box, open, () => setOpen(false))

  const download = async (format: Format) => {
    setOpen(false)
    opener.current?.focus()
    try {
      await downloadPlan(format, school, display, plan)
    } catch (error) {
      console.error(error)
      dispatch({ type: "say", message: "Couldn't make the download, refresh the page and try again" })
    }
  }

  // tabbed away
  const onBlur = (e: FocusEvent) => {
    if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) setOpen(false)
  }

  return (
    <div className="download" ref={box} onBlur={onBlur}>
      <button className="download-btn" ref={opener} aria-label="Download plan" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FileDown /><span>Download plan</span>
      </button>
      {open && (
        <div className="tag-menu" role="group" aria-label="Download as">
          {FORMATS.map(({ format, name, icon }) => (
            <button key={format} onClick={() => download(format)}>{icon}{name}<span className="dim">.{format}</span></button>
          ))}
        </div>
      )}
    </div>
  )
}
