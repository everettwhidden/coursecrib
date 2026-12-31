import type { HomeText } from "./display"
import { Link } from "./Link"
import { LOGOS } from "./logos"
import { Question } from "./Question"
import { EXPLORE, PLAN } from "./usePage"

const Outside = ({ text, url, logo }: { text: string; url: string; logo?: keyof typeof LOGOS }) => (
  <a href={url} target="_blank" rel="noreferrer">{logo && LOGOS[logo]}{text}</a>
)

export function Home({ text, dark, hasExplore }: { text: HomeText; dark: boolean; hasExplore: boolean }) {
  const { about, helpOut, footer } = text
  return (
    <main className="home">
      <div className="hero">
        <div>
          <h1>{text.title}</h1>
          <p>{text.tagline}</p>
          <div className="hero-links">
            <Link className="main-btn" to={PLAN}>Go to plan</Link>
            {hasExplore && <Link to={EXPLORE}>Explore courses</Link>}
          </div>
        </div>
        <img src={dark ? text.drawing.dark : text.drawing.light} alt="" width="830" height="560" />
      </div>

      <div className="home-body">
        <section className="about">
          <h2>About</h2>
          <p>{about.text}</p>
          <p>{about.by}</p>
        </section>

        <section className="home-row">
          <div><h2>Help out</h2><p>{helpOut.text}</p></div>
          <div>
            {helpOut.items.map(({ question, answer }, i) => (
              <Question key={question} question={question} startsOpen={i === 0}>
                <p>{answer.map((part) => (typeof part === "string" ? part : <Outside key={part.url} {...part} />))}</p>
              </Question>
            ))}
          </div>
        </section>
      </div>

      <footer>
        {footer.note}
        <span>{footer.links.map((l) => <Outside key={l.url} {...l} />)}</span>
      </footer>
    </main>
  )
}
