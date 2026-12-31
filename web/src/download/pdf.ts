// one landscape page, black and white, with room for a counselor to write on
import { jsPDF } from "jspdf"
import type { PlanData } from "./planData"

const MARGIN = 36

export function planPdf(data: PlanData, date: string): ArrayBuffer {
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" })
  const pageW = pdf.internal.pageSize.getWidth(), pageH = pdf.internal.pageSize.getHeight()
  const width = pageW - MARGIN * 2

  const font = (size: number, bold = false, gray = 0) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(gray)
  }
  // shrinks long text a little, then cuts it if it still doesn't fit
  const fitted = (text: string, x: number, y: number, room: number, size: number) => {
    pdf.setFontSize(size)
    while (pdf.getTextWidth(text) > room && size > 7) pdf.setFontSize(size -= 0.5)
    if (pdf.getTextWidth(text) > room) {
      while (pdf.getTextWidth(text + "...") > room) text = text.slice(0, -1)
      text += "..."
    }
    pdf.text(text, x, y)
  }
  // a label with a line to write on
  const field = (label: string, value: string, x: number, y: number, room: number) => {
    font(10)
    pdf.text(label, x, y)
    const start = x + pdf.getTextWidth(label) + 6
    fitted(value, start + 2, y, x + room - start - 4, 10)
    pdf.line(start, y + 3, x + room, y + 3)
  }
  const box = (x: number, y: number, w: number, h: number, fill?: number) => {
    if (fill !== undefined) pdf.setFillColor(fill, fill, fill)
    pdf.rect(x, y, w, h, fill === undefined ? "S" : "FD")
  }

  pdf.setLineWidth(0.6).setDrawColor(0)
  pdf.setProperties({ title: `${data.shortName} course plan` })

  const infoW = 290, infoX = pageW - MARGIN - infoW
  font(15, true)
  fitted(`${data.school}: ${data.years.length}-Year Course Plan`, MARGIN, MARGIN + 13, infoX - MARGIN - 20, 15)
  font(9, false, 70)
  pdf.text(`Unofficial. Made with coursecrib.com on ${date}.`, MARGIN, MARGIN + 29)
  field("Student", "", infoX, MARGIN + 10, infoW)
  field("Major", data.major, infoX, MARGIN + 28, infoW)
  field(data.creditsTitle, data.credits.join(", ") || "None", infoX, MARGIN + 46, infoW)

  const numW = 18, pdW = 26, yearW = (width - numW) / data.years.length, courseW = yearW - pdW
  const xOf = (i: number) => MARGIN + numW + i * yearW
  let y = MARGIN + 66

  box(MARGIN, y, numW, 18, 232)
  data.years.forEach(({ year }, i) => {
    box(xOf(i), y, yearW, 18, 232)
    font(10, true)
    pdf.text(year, xOf(i) + 5, y + 12.5)
  })
  y += 18
  font(8.5)
  box(MARGIN, y, numW, 14)
  pdf.text("#", MARGIN + numW / 2, y + 10, { align: "center" })
  data.years.forEach((_, i) => {
    box(xOf(i), y, courseW, 14)
    pdf.text("Course", xOf(i) + 5, y + 10)
    box(xOf(i) + courseW, y, pdW, 14)
    pdf.text("Pd", xOf(i) + courseW + pdW / 2, y + 10, { align: "center" })
  })
  y += 14

  // the notes at the bottom need 166, so a really long year gets shorter rows
  const longest = Math.max(...data.years.map((year) => year.courses.length))
  const rowH = Math.min(16, (pageH - MARGIN - 166 - 36 - y) / longest)
  for (let row = 0; row < longest; row++) {
    font(8.5, false, 70)
    box(MARGIN, y, numW, rowH)
    pdf.text(String(row + 1), MARGIN + numW / 2, y + rowH / 2 + 3, { align: "center" })
    data.years.forEach(({ courses }, i) => {
      box(xOf(i), y, courseW, rowH)
      box(xOf(i) + courseW, y, pdW, rowH)
      const course = courses[row]
      if (!course) return
      font(9)
      fitted(course.name + (course.kind.major ? " *" : ""), xOf(i) + 5, y + rowH / 2 + 3, courseW - 9, 9)
      font(9)
      pdf.text(String(course.cost), xOf(i) + courseW + pdW / 2, y + rowH / 2 + 3, { align: "center" })
    })
    y += rowH
  }

  for (const [label, count] of [["Total periods", "periods"], ["AP courses", "aps"]] as const) {
    box(MARGIN, y, numW, 18, 242)
    data.years.forEach((year, i) => {
      box(xOf(i), y, courseW, 18, 242)
      box(xOf(i) + courseW, y, pdW, 18, 242)
      font(9, true)
      pdf.text(label, xOf(i) + 5, y + 12)
      pdf.text(String(year[count]), xOf(i) + courseW + pdW / 2, y + 12, { align: "center" })
    })
    y += 18
  }

  const courses = data.years.flatMap((year) => year.courses)
  const notes = [
    courses.some((c) => c.kind.major) && `* Counts toward the ${data.major} major.`,
    courses.some((c) => c.oneSemester) && "One-semester classes count as half when they can share a spot, and totals round up.",
    `Total AP courses: ${courses.filter((c) => c.isAp).length} (limit ${data.limits.aps} per year).`,
  ]
  font(9, false, 70)
  pdf.text(notes.filter(Boolean).join(" "), MARGIN, y + 15)

  y = pageH - MARGIN - 130
  const notesW = width * 0.58, signX = MARGIN + notesW + 30, signW = width - notesW - 30
  font(10, true)
  pdf.text("Counselor notes", MARGIN, y + 32)
  for (let i = 0; i < 4; i++) pdf.line(MARGIN, y + 56 + i * 22, MARGIN + notesW, y + 56 + i * 22)
  field("Counselor", "", signX, y + 97, signW)
  field("Date", "", signX, y + 119, signW)

  return pdf.output("arraybuffer")
}
