// draws the plan the way the page shows it, minus the buttons
import type { PlanData } from "./planData"

const SCALE = 2   // so it's sharp on phones and when printed
const PAD = 32, TOP = 100, COLUMN = 290, HEADER = 54, SEMESTERS = 26, LINE = 15

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export async function planImage(data: PlanData, colorOf: (css: string) => string, family: string): Promise<Blob> {
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")!
  const font = (weight: number, size: number) => { ctx.font = `${weight} ${size}px ${family}` }

  const wrap = (text: string, room: number) => {
    const lines: string[] = []
    for (const word of text.split(" ")) {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word
      if (lines.length && ctx.measureText(longer).width <= room) lines[lines.length - 1] = longer
      else lines.push(word)
    }
    return lines
  }

  font(700, 13)
  const years = data.years.map((year) => ({
    ...year,
    rows: year.rows.map((row) => row.map((course) => {
      const width = course.oneSemester ? (COLUMN - 7 - 6) / 2 : COLUMN - 7
      return { ...course, width, lines: wrap(course.name, width - 19) }
    })),
  }))
  // a row is as tall as its tallest card in any year, so the years line up
  const heights = Array.from({ length: Math.max(...years.map((y) => y.rows.length)) }, (_, i) =>
    Math.max(66, ...years.flatMap((y) => (y.rows[i] ?? []).map((c) => (c.lines.length + (c.kind.last ? 1 : 2)) * LINE + 15))))

  const width = COLUMN * years.length
  const height = HEADER + SEMESTERS + heights.reduce((a, b) => a + b, 0) + 4
  canvas.width = (width + PAD * 2) * SCALE
  canvas.height = (height + TOP + PAD) * SCALE
  ctx.scale(SCALE, SCALE)

  const text = colorOf("var(--text)"), dim = colorOf("var(--dim)"), border = colorOf("var(--line)"), full = colorOf("var(--error)")
  const surface = colorOf("var(--surface)"), soft = colorOf("var(--soft)")
  const edge = colorOf("var(--edge)"), quietLine = colorOf("var(--quiet-line)")
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 5)
    ctx.fill()
  }
  const line = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = border
    ctx.fillRect(x, y, w, h)
  }
  const write = (words: string, x: number, y: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillText(words, x, y)
  }

  ctx.fillStyle = colorOf("var(--page)")
  ctx.fillRect(0, 0, width + PAD * 2, height + TOP + PAD)
  font(700, 28)
  write(`My ${data.shortName} ${data.years.length}-year plan`, PAD, PAD + 24, text)
  font(500, 15)
  write(`${data.major} major`, PAD, PAD + 49, dim)

  box(PAD, TOP - 1, width + 1, height + 2, border)
  box(PAD + 1, TOP, width - 1, height, surface)

  years.forEach((year, i) => {
    const x = PAD + i * COLUMN
    if (i) line(x, TOP, 1, height)
    line(x, TOP + HEADER, COLUMN, 1)
    line(x, TOP + HEADER + SEMESTERS, COLUMN, 1)
    line(x + COLUMN / 2, TOP + HEADER, 1, SEMESTERS)

    ctx.textAlign = "center"
    font(700, 15)
    write(year.year, x + COLUMN / 2, TOP + 24, text)
    font(400, 12.5)
    const { periods, aps } = data.limits
    write(`${year.periods}/${periods} periods`, x + COLUMN / 2 - 42, TOP + 42, year.periods >= periods ? full : dim)
    write(`${year.aps}/${aps} APs`, x + COLUMN / 2 + 47, TOP + 42, year.aps >= aps ? full : dim)
    ctx.textAlign = "left"
    font(600, 12.5)
    write("1st sem", x + 12, TOP + HEADER + 18, text)
    write("2nd sem", x + COLUMN / 2 + 12, TOP + HEADER + 18, text)

    let y = TOP + HEADER + SEMESTERS + 2
    year.rows.forEach((row, r) => {
      row.forEach((course, n) => {
        const cardX = x + 4 + n * (course.width + 6)
        const quiet = course.kind.last, ink = quiet ? soft : "#fff"
        box(cardX, y + 1.5, course.width, heights[r]! - 3, quiet ? surface : colorOf(course.kind.color))
        // the border sits inside the card, so it starts half its width in
        const thick = quiet ? 1 : 2
        ctx.strokeStyle = quiet ? quietLine : edge
        ctx.lineWidth = thick
        ctx.beginPath()
        ctx.roundRect(cardX + thick / 2, y + 1.5 + thick / 2, course.width - thick, heights[r]! - 3 - thick, 5 - thick / 2)
        ctx.stroke()
        font(700, 13)
        course.lines.forEach((words, l) => write(words, cardX + 9.5, y + 20 + l * LINE, ink))
        font(400, 11.5)
        const under = [...(course.kind.last ? [] : [course.kind.id]), plural(course.periods, "period")]
        under.forEach((words, l) => write(words, cardX + 9.5, y + 20 + (course.lines.length + l) * LINE, ink))
      })
      y += heights[r]!
    })
  })

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("the browser couldn't make the picture"))), "image/png")
  })
}
