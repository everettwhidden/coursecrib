import json
import reflex as rx
import time

from data.courses import COURSE_CATALOG, CORE_COURSES

from ..constants import SIDEBAR_BREAKPOINT
from ..export import build_plan_pdf, build_plan_xlsx
from ..helpers import period_cost


class UiMixin(rx.State, mixin=True):
    # plan page chrome: sidebar toggle, active tab, downloads, misc helpers.

    active_tab: str = "Plan"

    # "auto" = css decides from screen width, "open"/"closed" = user clicked the toggle
    sidebar_mode: str = "auto"

    def toggle_sidebar(self):
        if self.sidebar_mode == "auto":
            # backend doesn't know the screen size, so ask the browser first
            return rx.call_script("window.innerWidth", callback=type(self).toggle_sidebar_from_auto)
        self.sidebar_mode = "closed" if self.sidebar_mode == "open" else "open"

    def toggle_sidebar_from_auto(self, width: int):
        # auto looks closed on small screens and open on big ones, so flip what it looks like
        self.sidebar_mode = "open" if width <= SIDEBAR_BREAKPOINT else "closed"

    help_open: list[str] = []   # help page questions that are expanded, kept across pages

    def set_help_group(self, group: list[str], opened: str | list[str]):
        # one accordion per group on the help page, each only reports its own open items.
        # swap this group's part of the list and keep the other groups' open ones
        opened = [opened] if isinstance(opened, str) else opened
        self.help_open = [h for h in self.help_open if h not in group] + opened

    def change_tab(self, name: str):
        self.active_tab = name

    _last_dropdown_change: float = 0.0 

    @rx.var
    def current_page(self) -> str:
        return self.router.page.path

    def _export_data(self) -> dict:
        # everything the excel and pdf downloads need, as plain data
        years = ["Freshman", "Sophomore", "Junior", "Senior"]
        major_courses = set(self.junior_major_courses) | set(self.senior_major_courses)
        subject_order = ["English", "History & Social Science", "Science", "Math", "World Languages"]

        def describe(name: str, year: str) -> dict:
            info = COURSE_CATALOG.get(name, {})
            if name in CORE_COURSES:
                kind = "Core"
            elif name in self._electives_for(year):
                kind = "Elective"
            elif name in major_courses:
                kind = "Major"
            else:
                kind = "Core"
            # same color the plan card uses: major/required maroon, electives teal, else the catalog color
            color = info.get("color") or ""
            if kind == "Elective":
                color_key = "elective"
            elif kind == "Major" or not color:
                color_key = "req"
            else:
                color_key = color.removeprefix("var(--").removesuffix(")")
            return {
                "name": name,
                "subject": info.get("subject", "Other"),
                "periods": info.get("periods", 1),
                "pd_cost": period_cost(name),
                "color": color_key,
                "ap": name.startswith("AP"),
                "length": "One semester" if info.get("semesters") == 1 else "Full year",
                "type": kind,
            }

        def order(c: dict) -> tuple:
            # core subjects first, then major courses, electives, pe and lunch last
            if c["name"] in ("Physical Education", "Lunch"):
                rank = 3
            else:
                rank = {"Core": 0, "Major": 1, "Elective": 2}[c["type"]]
            subject = subject_order.index(c["subject"]) if c["subject"] in subject_order else len(subject_order)
            return (rank, subject, c["name"])

        pre_credits = [
            self.pre_language if name == "Language" else name
            for name, checked in self.pre_credits.items() if checked
        ]
        return {
            "major": self.major,
            "pre_credits": pre_credits,
            "years": {y: sorted((describe(c, y) for c in self._courses_for_year(y)), key=order) for y in years},
            "periods": {
                "Freshman": self.freshman_periods, "Sophomore": self.sophomore_periods,
                "Junior": self.junior_periods, "Senior": self.senior_periods,
            },
            "ap_counts": {
                "Freshman": self.freshman_ap_count, "Sophomore": self.sophomore_ap_count,
                "Junior": self.junior_ap_count, "Senior": self.senior_ap_count,
            },
        }

    def export_to_excel(self):
        data = build_plan_xlsx(self._export_data())
        return rx.download(data=data, filename="brooklyn_tech_plan.xlsx")

    def export_pdf(self, layout: str):
        # "table" or "by_year", see export.py
        data = build_plan_pdf(self._export_data(), layout)
        return rx.download(data=data, filename="brooklyn_tech_plan.pdf")

    def export_plan_picture(self, file_format: str):
        # png made in the browser from the plan grid, see assets/export.js
        return rx.call_script(f"exportPlan({json.dumps(file_format)}, {json.dumps(self.major)})")

    def mark_dropdown_change(self):
        # phones send a leftover click to whatever is under the dropdown after picking an option
        self._last_dropdown_change = time.time()

    @rx.var
    def dropdown_colors(self) -> dict[str, str]:
        return {name: data.get("color", "#1e2025") for name, data in COURSE_CATALOG.items()}
