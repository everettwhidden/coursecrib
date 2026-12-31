// the home page's words
import type { HomeText } from "../../ui/display"
import boardDark from "./board_dark.svg"
import boardLight from "./board_light.svg"
import { bthsCatalog } from "./listings"

const REPO = "https://github.com/everettwhidden/coursecrib"
const KIND_FORM = "https://docs.google.com/forms/d/1YYhNI00D-oF3AvoEo2y2K_IA-af4yrPHetp7kv3eS-w/viewform"

export const bthsHome: HomeText = {
  title: "The home for your courses at Brooklyn Tech",
  tagline: "Plan a valid schedule for each year, show your guidance counselor, and select with confidence.",
  drawing: { light: boardLight, dark: boardDark },
  about: {
    text: "As a Brooklyn Tech student, I look to make planning and exploring courses easier at Tech. It's still in beta, so check your plan with your counselor before you officially select anything.",
    by: "Everett Whidden",
  },
  helpOut: {
    text: "Most fixes come from someone at Tech telling me what's wrong.",
    items: [
      {
        question: "Notice an issue?",
        answer: ["Missing class, wrong information, or whatever else you find. ", { text: "Submit a request", url: bthsCatalog.feedbackUrl! }, " and I'll fix it."],
      },
      {
        question: "Contribute to code",
        answer: ["CourseCrib is open source and open to contributions. Check out the repository at ", { text: "github.com/everettwhidden/coursecrib", url: REPO }, "."],
      },
      {
        question: "I'm feeling kind today",
        answer: [{ text: "Send a thoughtful message", url: KIND_FORM }, " to the team, and (maybe) get a chance to appear on the home page."],
      },
    ],
  },
  footer: {
    note: "Not officially endorsed by Brooklyn Tech.",
    links: [{ text: "GitHub", url: REPO, logo: "github" }, { text: "LinkedIn", url: "https://www.linkedin.com/in/everettwhidden", logo: "linkedin" }],
  },
}
