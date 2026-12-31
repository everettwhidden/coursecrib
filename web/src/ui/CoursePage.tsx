import { Fragment, useEffect, type ReactNode } from "react"
import { factsLine, planStatus, relatedTo, slugOf } from "../engine/coursePage"
import type { Listing } from "../engine/explore"
import type { Plan, School } from "../engine/types"
import type { Catalog } from "./display"
import { CatalogFooter } from "./CatalogFooter"
import { ArrowLeft, Share } from "./icons"
import { Link } from "./Link"
import type { ExploreState } from "./useExplore"
import { EXPLORE, PLAN, cameFrom, coursePath, goBack } from "./usePage"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  catalog: Catalog
  slug: string
  plan: Plan
  explore: ExploreState
  dispatch: Dispatch
}

// "a", "a and b", "a, b, and c"
const separator = (i: number, count: number) => (i === 0 ? "" : i < count - 1 ? ", " : count === 2 ? " and " : ", and ")

export function CoursePage({ school, catalog, slug, plan, explore, dispatch }: Props) {
  const course = catalog.courses.find((c) => slugOf(c.name) === slug)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") goBack() }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <main className="course">
      <button className="back" onClick={goBack}><ArrowLeft />{cameFrom() === PLAN ? "Plan" : "Explore"}</button>
      {course ? <Details {...{ school, catalog, plan, explore, dispatch, course }} /> : (
        <div className="not-found">
          <h1>Course not found</h1>
          <p>That link doesn't match any course. It might have been renamed.</p>
          <Link to={EXPLORE}>Browse all courses</Link>
        </div>
      )}
    </main>
  )
}

function Details({ school, catalog, plan, explore, dispatch, course: c }: Omit<Props, "slug"> & { course: Listing }) {
  const majorLink = (major: string) => (
    <Link className="quiet" to={EXPLORE} top title="View major courses" before={() => explore.showOnly("majors", major)}>{major}</Link>
  )

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      dispatch({ type: "say", message: "Link copied" })
    } catch {
      dispatch({ type: "say", message: "Couldn't copy, grab the link from the address bar" })
    }
  }

  return (
    <>
      <header className="course-header">
        <div>
          <h1>{c.name}</h1>
          <p>{c.summary}</p>
        </div>
        <button className="icon-btn" onClick={share} aria-label="Copy link" title="Copy link"><Share /></button>
      </header>

      <div className="course-columns">
        <div>
          <p>{c.description || "No description available for this course yet."}</p>
          <Section title="Your plan"><YourPlan {...{ school, plan, dispatch, course: c }} /></Section>
          <Section title="Who takes">
            <p>
              {c.requiredIn.map(({ year, majors }) => (
                <Fragment key={year}>
                  {year} year in {majors.map((m, i) => <Fragment key={m}>{separator(i, majors.length)}{majorLink(m)}</Fragment>)}.{" "}
                </Fragment>
              ))}
              {c.credit === "Core" && "Counts toward the core requirements, any major can take this."}
              {c.credit === "Elective" && (c.majors.length ? "Also open to other majors as an elective." : "Open to any major as an elective.")}
            </p>
          </Section>
          {c.links.length > 0 && (
            <Section title="External links">
              <p>
                {c.links.map((l, i) => (
                  <Fragment key={l.label}>{i > 0 && ", "}<a href={l.url} target="_blank" rel="noreferrer" title={l.tip}>{l.label}</a></Fragment>
                ))}
              </p>
            </Section>
          )}
        </div>

        <dl className="facts">
          <Fact label="Grades">{c.grades.join(", ")}</Fact>
          <Fact label="Periods">{c.periods}</Fact>
          <Fact label="Semesters">{c.semesters === 1 ? "1 (half year)" : `${c.semesters} (full year)`}</Fact>
          <Fact label="Credits">{c.credits.toFixed(1)}</Fact>
          <Fact label="Type">{c.credit}</Fact>
          <Fact label="Level">{c.isAp ? "AP (college level)" : "Standard"}</Fact>
          <Fact label="Majors">{c.majors.length ? c.majors.map((m) => <div key={m}>{majorLink(m)}</div>) : "All majors"}</Fact>
          <Fact label="Subject">
            <Link className="quiet" to={EXPLORE} top title="View subject courses" before={() => explore.showOnly("subjects", c.subject)}>{c.subject}</Link>
          </Fact>
        </dl>
      </div>

      <section className="related">
        <h2>Students may also take</h2>
        <ul>
          {relatedTo(c, catalog.courses).map((r) => (
            <li key={r.name}>
              <h3><Link className="cover" to={coursePath(slugOf(r.name))}>{r.name}</Link></h3>
              <p>{r.summary}</p>
              <p className="dim">{factsLine(r)}</p>
            </li>
          ))}
        </ul>
      </section>
      <CatalogFooter catalog={catalog} />
    </>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => <section aria-label={title}><h2>{title}</h2>{children}</section>
const Fact = ({ label, children }: { label: string; children: ReactNode }) => <div><dt>{label}</dt><dd>{children}</dd></div>

function YourPlan({ school, plan, dispatch, course }: { school: School; plan: Plan; dispatch: Dispatch; course: Listing }) {
  const status = planStatus(school, plan, course)
  if (status.type === "taking") {
    return <p className="soft">In your {status.years.join(" and ").toLowerCase()} year. <Link to={PLAN}>View in plan</Link></p>
  }
  if (status.type === "otherMajor") {
    const who = status.majors.length === 1 ? status.majors[0] : `${status.majors.slice(0, -1).join(", ")} and ${status.majors.at(-1)}`
    return <p className="soft">Only for {who} students. Your major is {plan.major}.</p>
  }
  if (status.type === "notPicked") {
    return <p className="soft">Not in your plan right now. Core courses are picked from the dropdowns on the Plan page. <Link to={PLAN}>Go to plan</Link></p>
  }
  return (
    <ul className="year-rows">
      {status.rows.map(({ year, note, action }) => (
        <li key={year}>
          <span>{year}</span>
          <span className="soft">{note}</span>
          {action === "remove" ? (
            <button className="link remove" aria-label={`Remove from ${year}`} onClick={() => dispatch({ type: "removeElective", course: course.name, year, tell: true })}>Remove</button>
          ) : action ? (
            <button className="link" aria-label={`Add to ${year}`} disabled={action === "blocked"} onClick={() => dispatch({ type: "addElective", course: course.name, year })}>Add</button>
          ) : <span />}
        </li>
      ))}
    </ul>
  )
}
