import { type Listing, ORDERS, findCourses, plural } from "../engine/explore"
import { slugOf } from "../engine/coursePage"
import type { School } from "../engine/types"
import type { Catalog } from "./display"
import { ExploreFilters } from "./ExploreFilters"
import { Feedback } from "./Feedback"
import { ChevronDown, Funnel, LayoutGrid, List, Search, SortIcon } from "./icons"
import { Link } from "./Link"
import type { ExploreState } from "./useExplore"
import { useNarrow } from "./useNarrow"
import { coursePath, go } from "./usePage"

export function Explore({ school, catalog, state }: { school: School; catalog: Catalog; state: ExploreState }) {
  const small = useNarrow(767)
  const found = findCourses(catalog.courses, school.years, state.search, state.filters, state.order)
  const filterCount = Object.values(state.filters).flat().length
  const grid = state.view === "grid"

  return (
    <div className="page">
      <ExploreFilters school={school} catalog={catalog} state={state} />
      <main className="explore">
        <div className="toolbar">
          {/* shows the view you'd switch to */}
          <button className="tool view-btn" onClick={state.switchView} aria-label={grid ? "Show as rows" : "Show as grid"}>
            {grid ? <List /> : <LayoutGrid />}
          </button>
          <button className={`tool${state.open || filterCount ? " on" : ""}`} onClick={state.toggleSidebar} aria-expanded={state.open} aria-label="Filters">
            <Funnel /><span className="tool-label">Filters</span>{filterCount > 0 && <span>({filterCount})</span>}
          </button>
          <label className="search">
            <Search />
            <input
              type="search" aria-label="Search courses" value={state.search} onChange={(e) => state.setSearch(e.target.value)}
              placeholder={small ? "Search" : "Search by course title, description, or keywords"}
            />
          </label>
          <span className="tool sort">
            <span className="tool-label">Sort: {state.order}<ChevronDown /></span><SortIcon />
            <select aria-label="Sort" value={state.order} onChange={(e) => state.setOrder(e.target.value)}>
              {ORDERS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </span>
        </div>

        {grid ? (
          <>
            <p className="count">Showing {found.length} of {catalog.courses.length} courses</p>
            <ul className="course-grid">{found.map((c) => <CourseBox key={c.name} course={c} />)}</ul>
          </>
        ) : <CourseTable courses={found} catalog={catalog} />}

        {!found.length && <div className="none-found"><p>No courses found</p><p>Maybe try removing a filter?</p></div>}

        <footer>
          {catalog.disclaimer && <p>{catalog.disclaimer}</p>}
          <Feedback catalog={catalog} />
        </footer>
      </main>
    </div>
  )
}

function CourseBox({ course: c }: { course: Listing }) {
  return (
    <li className="course-box">
      <h2><Link className="cover" to={coursePath(slugOf(c.name))}>{c.name}</Link></h2>
      <p>{c.summary}</p>
      <div className="course-facts">
        <span className={c.semesters === 1 ? "unusual" : ""}>{c.semesters === 1 ? "1 semester" : "Full year"}</span>
        <span className={c.periods === 1 ? "" : "unusual"}>{plural(c.periods, "period")}</span>
        {c.isElective && <span className="elective">Elective</span>}
      </div>
    </li>
  )
}

function CourseTable({ courses, catalog }: { courses: Listing[]; catalog: Catalog }) {
  return (
    <table className="course-table">
      <thead>
        <tr><th>Course</th><th className="wide">Subject</th><th className="wide">Grades</th><th className="wide">Length</th><th>Level</th><th>Credit</th></tr>
      </thead>
      <tbody>
        {courses.map((c) => (
          <tr key={c.name} onClick={() => go(coursePath(slugOf(c.name)))}>
            <td><Link className="quiet" to={coursePath(slugOf(c.name))}>{c.name}</Link></td>
            <td className="wide">{c.subject}</td>
            <td className="wide">{c.grades.map((g) => catalog.shortYears?.[g] ?? g).join(", ")}</td>
            <td className="wide">
              {/* anything but a normal one period, full year class is red */}
              <span className={c.periods === 1 ? "" : "unusual"}>{plural(c.periods, "period")}{c.semesters === 1 && ", "}</span>
              {c.semesters === 1 && <span className="unusual">1 sem</span>}
            </td>
            <td>{c.isAp && <span className="badge ap">AP</span>}</td>
            <td>{c.credit === "Elective" ? <span className="badge elective">Elective</span> : c.credit}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
