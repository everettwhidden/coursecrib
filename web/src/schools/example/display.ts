import type { Display } from "../../ui/display"

export const exampleDisplay: Display = {
  kinds: [
    { id: "Core", color: "steelblue" },
    { id: "Lab", color: "seagreen" },
    { id: "Major", color: "crimson" },
    { id: "Elective", color: "darkorange" },
  ],
  kindOf: ({ from }) => (from === "major" ? "Major" : from === "elective" ? "Elective" : from === "slot" ? "Lab" : "Core"),
  creditsTitle: "Already took",
}
