import { createRoot } from "react-dom/client"
import { bths } from "./schools/bths"
import { bthsDisplay } from "./schools/bths/display"
import { App } from "./ui/App"
import "./ui/app.css"

createRoot(document.getElementById("root")!).render(<App school={bths} display={bthsDisplay} />)
