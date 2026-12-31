// an .xlsx is a zip of xml files, so this writes the xml and zips it
import { strToU8, zipSync } from "fflate"
import type { PlanData } from "./planData"

export type Rgb = [number, number, number]

interface Cell {
  value: string | number
  formula?: string   // value is what it works out to, for previews that don't do math
  style?: number
}
type Sheet = Map<number, Map<number, Cell>>   // row -> column -> cell, both start at 1

// places in the style list below. the course colors come after these
const BOLD = 1, HEADER = 2, CENTER = 3, FIRST_COLOR = 4

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const PACKAGE = "http://schemas.openxmlformats.org/package/2006"
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml"

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const letter = (col: number): string => (col > 26 ? letter(Math.floor((col - 1) / 26)) : "") + String.fromCharCode(65 + ((col - 1) % 26))
const hex = (rgb: number[]) => rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("").toUpperCase()
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

function put(sheet: Sheet, row: number, col: number, value: string | number, style?: number, formula?: string) {
  if (!sheet.has(row)) sheet.set(row, new Map())
  sheet.get(row)!.set(col, { value, style, formula })
}

function cellXml(ref: string, { value, style, formula }: Cell): string {
  const s = style ? ` s="${style}"` : ""
  if (value === "") return `<c r="${ref}"${s}/>`
  if (typeof value === "string") return `<c r="${ref}"${s} t="inlineStr"><is><t>${escape(value)}</t></is></c>`
  return `<c r="${ref}"${s}>${formula ? `<f>${escape(formula)}</f>` : ""}<v>${value}</v></c>`
}

function sheetXml(sheet: Sheet, widths: number[], extra: { frozenTop?: boolean; filter?: string } = {}): string {
  const rows = [...sheet].sort(([a], [b]) => a - b).map(([row, cells]) =>
    `<row r="${row}">${[...cells].sort(([a], [b]) => a - b).map(([col, cell]) => cellXml(letter(col) + row, cell)).join("")}</row>`)
  const pane = extra.frozenTop ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ""
  return HEAD + `<worksheet ${MAIN}>`
    + '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
    + `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>`
    + '<sheetFormatPr defaultRowHeight="15"/>'   // mac previews draw giant rows without it
    + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
    + `<sheetData>${rows.join("")}</sheetData>`
    + (extra.filter ? `<autoFilter ref="${extra.filter}"/>` : "")
    + '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>'
}

function planSheet(data: PlanData, colorStyle: (kind: string) => number): string {
  const sheet: Sheet = new Map()
  put(sheet, 1, 1, "Major", BOLD)
  put(sheet, 1, 2, data.major)
  put(sheet, 2, 1, "Credits", BOLD)
  put(sheet, 2, 2, data.credits.join(", ") || "None")

  // above the table so it gets read before anyone edits
  put(sheet, 4, 1, "How the counts work", BOLD)
  put(sheet, 5, 1, "Change a course or its periods, or add one in an empty row below the courses, and the counts update.")
  put(sheet, 6, 1, "One-semester classes count as half, since two of them share a spot. A double period one with nothing to share with counts in full.")
  put(sheet, 7, 1, "Each year's total rounds up.")

  const header = 10, first = header + 1
  // a few empty rows so a counselor can add a course and the counts still see it
  const last = header + Math.max(...data.years.map((y) => y.courses.length)) + 3
  const totalCol = 2 + data.years.length * 2

  put(sheet, header, 1, "", HEADER)
  put(sheet, header, totalCol, "Total", HEADER)
  for (let row = first; row <= last; row++) data.years.forEach((_, i) => put(sheet, row, 3 + i * 2, "", CENTER))

  const counts = [
    { label: "Courses", of: data.years.map((y) => y.courses.length), formula: (c: string) => `COUNTA(${c}${first}:${c}${last})` },
    { label: "Periods", of: data.years.map((y) => y.periods), formula: (_: string, p: string) => `ROUNDUP(SUM(${p}${first}:${p}${last}),0)` },
    { label: "APs", of: data.years.map((y) => y.aps), formula: (c: string) => `COUNTIF(${c}${first}:${c}${last},"AP *")` },
  ]
  data.years.forEach(({ year, courses }, i) => {
    const col = 2 + i * 2
    put(sheet, header, col, year, HEADER)
    put(sheet, header, col + 1, "Pds", HEADER)
    courses.forEach((course, n) => {
      put(sheet, first + n, col, course.name, colorStyle(course.kind.id))
      put(sheet, first + n, col + 1, course.cost, CENTER)
    })
    counts.forEach(({ of, formula }, n) => put(sheet, last + 2 + n, col + 1, of[i]!, BOLD, formula(letter(col), letter(col + 1))))
  })
  counts.forEach(({ label, of }, n) => {
    const row = last + 2 + n
    put(sheet, row, 1, label, BOLD)
    put(sheet, row, totalCol, sum(of), BOLD, `SUM(${of.map((_, i) => letter(3 + i * 2) + row).join(",")})`)
  })
  return sheetXml(sheet, [12, ...data.years.flatMap(() => [32, 6]), 8])
}

function coursesSheet(data: PlanData): string {
  const sheet: Sheet = new Map()
  const headers = ["Year", "Course", "Subject", "Periods", "AP", "Length", "Type"]
  headers.forEach((h, i) => put(sheet, 1, i + 1, h, HEADER))
  let row = 1
  for (const { year, courses } of data.years) {
    for (const c of courses) {
      row++
      const values = [year, c.name, c.subject, c.periods, c.isAp ? "Yes" : "No", c.oneSemester ? "One semester" : "Full year", c.kind.id]
      values.forEach((value, i) => put(sheet, row, i + 1, value))
    }
  }
  return sheetXml(sheet, [12, 38, 26, 9, 6, 14, 16], { frozenTop: true, filter: `A1:G${row}` })
}

function stylesXml(colors: Rgb[]): string {
  // most of the way to white so black text is readable on them
  const light = colors.map((rgb) => hex(rgb.map((c) => c + (255 - c) * 0.75)))
  const fill = (color: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/></patternFill></fill>`
  const font = (bold: boolean, color: string) => `<font>${bold ? "<b/>" : ""}<sz val="11"/><color rgb="FF${color}"/><name val="Calibri"/></font>`
  const style = (fontId: number, fillId: number, inside = "") =>
    `<xf numFmtId="0" fontId="${fontId}" fillId="${fillId}" borderId="0" xfId="0" applyFont="1" applyFill="1"${inside ? ` applyAlignment="1">${inside}</xf>` : "/>"}`
  const styles = [style(0, 0), style(1, 0), style(2, 2), style(0, 0, '<alignment horizontal="center"/>'), ...light.map((_, i) => style(0, 3 + i))]
  return HEAD + `<styleSheet ${MAIN}>`
    + `<fonts count="3">${font(false, "000000")}${font(true, "000000")}${font(true, "FFFFFF")}</fonts>`
    // excel keeps the first two fills for itself
    + `<fills count="${3 + light.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("1F6F43")}${light.map(fill).join("")}</fills>`
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="${styles.length}">${styles.join("")}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
}

export function planExcel(data: PlanData, colorOf: (css: string) => Rgb): Uint8Array<ArrayBuffer> {
  const kinds = new Map(data.years.flatMap((y) => y.courses.map((c) => [c.kind.id, c.kind.color] as const)))
  const ids = [...kinds.keys()]
  const rel = (id: number, type: string, target: string) => `<Relationship Id="rId${id}" Type="${RELS}/${type}" Target="${target}"/>`
  const part = (name: string, type: string) => `<Override PartName="/xl/${name}.xml" ContentType="${TYPE}.${type}+xml"/>`

  const files: Record<string, string> = {
    "[Content_Types].xml": HEAD + `<Types xmlns="${PACKAGE}/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + part("workbook", "sheet.main") + part("worksheets/sheet1", "worksheet") + part("worksheets/sheet2", "worksheet") + part("styles", "styles") + "</Types>",
    "_rels/.rels": HEAD + `<Relationships xmlns="${PACKAGE}/relationships">${rel(1, "officeDocument", "xl/workbook.xml")}</Relationships>`,
    "xl/workbook.xml": HEAD + `<workbook ${MAIN} xmlns:r="${RELS}"><sheets><sheet name="Plan" sheetId="1" r:id="rId1"/><sheet name="Courses" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": HEAD + `<Relationships xmlns="${PACKAGE}/relationships">${rel(1, "worksheet", "worksheets/sheet1.xml")}${rel(2, "worksheet", "worksheets/sheet2.xml")}${rel(3, "styles", "styles.xml")}</Relationships>`,
    "xl/styles.xml": stylesXml(ids.map((id) => colorOf(kinds.get(id)!))),
    "xl/worksheets/sheet1.xml": planSheet(data, (id) => FIRST_COLOR + ids.indexOf(id)),
    "xl/worksheets/sheet2.xml": coursesSheet(data),
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)])))
}
