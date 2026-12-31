// the home page's words
import type { HomeText } from "../../ui/display"
import boardDark from "./board_dark.svg"
import boardLight from "./board_light.svg"
import { bthsCatalog } from "./listings"

const REPO = "https://github.com/everettwhidden/coursecrib"
const KIND_FORM = "https://docs.google.com/forms/d/1YYhNI00D-oF3AvoEo2y2K_IA-af4yrPHetp7kv3eS-w/viewform"

export const bthsHome: HomeText = {
  title: "The home for your courses at Brooklyn Tech",
  tagline: "Plan all four years, make sure it fits, and bring it to your guidance counselor.",
  drawing: { light: boardLight, dark: boardDark },
  about: {
    text: "I go to Tech and got tired of planning my classes in the notes app, so I made this. It's still in beta, so check your plan with your counselor before you submit anything.",
    by: "Everett Whidden",
  },
  helpOut: {
    text: "Most fixes come from someone at Tech telling me something's wrong.",
    items: [
      {
        question: "Something's wrong or missing",
        answer: ["Wrong period count, a class that isn't offered anymore, a bug, whatever it is. ", { text: "Tell me here", url: bthsCatalog.feedbackUrl! }, " and I'll fix it."],
      },
      {
        question: "Work on the code",
        answer: ["CourseCrib is open source and open to student contributions. Check out the repository at ", { text: "github.com/everettwhidden/coursecrib", url: REPO }, "."],
      },
      {
        question: "I'm feeling kind today",
        answer: [{ text: "Send a thoughtful message", url: KIND_FORM }, " to the team. Maybe get a chance to appear on the home page."],
      },
    ],
  },
  footer: {
    note: "Not run by Brooklyn Tech.",
    links: [{ text: "GitHub", url: REPO }, { text: "LinkedIn", url: "https://www.linkedin.com/in/everettwhidden" }],
  },
}
