import type { ReactNode } from "react"
import { type Filters, PERIODS, SEMESTERS, TYPES } from "../engine/explore"
import type { School } from "../engine/types"
import type { Catalog } from "./display"
import { TagPicker } from "./TagPicker"
import type { ExploreState } from "./useExplore"

const Group = ({ title, extra, children }: { title: string; extra?: ReactNode; children: ReactNode }) => (
  <div className="filter-group" role="group" aria-label={title}>
    <div className="filter-title">{title}{extra}</div>
    {children}
  </div>
)

export function ExploreFilters({ school, catalog, state }: { school: School; catalog: Catalog; state: ExploreState }) {
  const chips = (group: keyof Filters, options: string[]) => options.map((o) => (
    <button key={o} className="chip" aria-pressed={state.filters[group].includes(o)} onClick={() => state.toggle(group, o)}>{o}</button>
  ))
  const picker = (group: keyof Filters, label: string, empty: string, options: string[]) => (
    <TagPicker
      typing label={label} empty={empty} options={options} picked={state.filters[group]}
      onAdd={(o) => state.toggle(group, o)} onRemove={(o) => state.toggle(group, o)} onClear={() => state.clear(group)}
    />
  )

  return (
    <>
      <div className={`filters-backdrop${state.open ? " open" : ""}`} onClick={state.toggleSidebar} />
      {/* inert: closed means you can't tab into it either */}
      <aside className={`filters-panel${state.open ? " open" : ""}`} aria-label="Filters" inert={!state.open}>
        <Group title="Grade" extra={<button className="link" onClick={state.clearAll}>Clear</button>}>
          <div className="chips">{chips("grades", school.years)}</div>
        </Group>
        <Group title="Type"><div className="chips">{chips("types", TYPES)}</div></Group>
        <Group title="Subject">{picker("subjects", "Subjects", "Any subject", catalog.subjects)}</Group>
        <Group title="Major">{picker("majors", "Majors", "Any major", school.majors)}</Group>
        <Group title="Length"><div className="chips">{chips("periods", PERIODS)}{chips("semesters", SEMESTERS)}</div></Group>
      </aside>
    </>
  )
}
