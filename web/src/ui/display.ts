// how a school's plan looks. the engine never needs any of this
import type { Card } from "../engine/cards"
import type { Listing } from "../engine/explore"
import type { Plan } from "../engine/types"

export interface Kind {
  id: string      // also the small label on the card
  color: string   // any css color, white text goes on it. last ones only use it in the spreadsheet
  major?: boolean // counts toward the major, gets a * in the pdf
  last?: boolean  // sits under the add button, skips the label and has no color, like lunch
}

// everything on the explore page
export interface Catalog {
  courses: Listing[]
  subjects: string[]                     // in the order the filter lists them
  shortYears?: Record<string, string>    // "Jr", for the table
  disclaimer?: string
  feedbackUrl?: string
}

export interface HelpGroup {
  title: string
  items: { question: string; answer: string; list?: [label: string, text: string][] }[]
}

// text with links in it
export type RichText = (string | { text: string; url: string })[]

export interface HomeText {
  title: string
  tagline: string
  drawing: { light: string; dark: string }   // image urls
  about: { text: string; by: string }
  helpOut: { text: string; items: { question: string; answer: RichText }[] }
  footer: { note: string; links: { text: string; url: string; logo?: "github" | "linkedin" }[] }
}

export interface Display {
  shortName?: string   // for downloads, the full name if missing
  kinds: Kind[]   // cards show up in this order
  kindOf: (card: Card, plan: Plan) => string
  hint?: (course: string, year: string[]) => string | undefined   // tooltip on a card
  majorNote?: (major: string) => string | undefined
  creditsTitle: string
  creditLabel?: (credit: string, plan: Plan) => string
  settingLabel?: (option: string) => string
  summary?: (course: string) => string | undefined
  subject?: (course: string) => string
  catalog?: Catalog   // no catalog = no explore page
  help?: HelpGroup[]
  home?: HomeText     // no home = the plan is the first page
}
