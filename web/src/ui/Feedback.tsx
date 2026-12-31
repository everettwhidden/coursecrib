import type { Catalog } from "./display"
import { ArrowUpRight } from "./icons"

export const Feedback = ({ catalog }: { catalog: Catalog }) => catalog.feedbackUrl && (
  <p className="feedback">Looks inaccurate? <a href={catalog.feedbackUrl} target="_blank" rel="noreferrer">Suggest an edit <ArrowUpRight /></a></p>
)
