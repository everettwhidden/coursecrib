// how a school's plan looks. the engine never needs any of this
import type { Card } from "../engine/cards"
import type { Plan } from "../engine/types"

export interface Kind {
  id: string      // also the small label on the card
  color: string   // any css color, white text goes on it
  last?: boolean  // sits under the add button and skips the label, like lunch
}

export interface Display {
  kinds: Kind[]   // cards show up in this order
  kindOf: (card: Card, plan: Plan) => string
  hint?: (course: string, year: string[]) => string | undefined   // tooltip on a card
  majorNote?: (major: string) => string | undefined
  creditsTitle: string
  creditLabel?: (credit: string, plan: Plan) => string
  settingLabel?: (option: string) => string
  summary?: (course: string) => string | undefined
  subject?: (course: string) => string
}
