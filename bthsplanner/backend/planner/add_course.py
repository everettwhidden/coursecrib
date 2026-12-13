import reflex as rx

from data.courses import COURSE_CATALOG, CORE_COURSES, language_opts

from ..catalog_search import search_electives
from ..constants import YEARS
from ..helpers import majors_for_course


class AddCourseMixin(rx.State, mixin=True):
    # the add course panel on the plan page: search, filters, which year it adds to.

    #search and filter stuff

    search_query: str = ""             # Live search text string

    is_search_open: bool = False         # add course panel, which grade is in current_modal_grade

    _back_to_search: bool = False        # course page was opened from the add course panel, reopen it on the way back

    library_fits_only: bool = True       # add course panel only shows courses that fit the year

    library_subjects: list[str] = []

    current_modal_grade: str = "Junior"

    course_add_year: str = ""            # year picked in the course page panel, "" = first one that fits

    # --- Global Pop-up Event Actions ---
    def set_search_query(self, val: str):
        self.search_query = val

    def open_search_for_grade(self, grade_name: str):
        self.current_modal_grade = grade_name
        self.search_query = ""
        self.is_search_open = True
        return self._scroll_to_year(grade_name)

    def _scroll_to_year(self, grade_name: str):
        # the grid scrolls sideways on smaller screens, slide it so the year is visible.
        # only moves the grid left/right, never the page up/down. waits for the
        # panel to finish opening since that shrinks the grid
        return rx.call_script(
            "setTimeout(() => {"
            f" const col = document.getElementById('year-{grade_name.lower()}');"
            " const grid = col?.closest('.plan-grid-scroll');"
            " if (!grid) return;"
            " const c = col.getBoundingClientRect(), g = grid.getBoundingClientRect();"
            " if (c.left < g.left) grid.scrollBy({left: c.left - g.left - 8, behavior: 'smooth'});"
            " else if (c.right > g.right) grid.scrollBy({left: c.right - g.right + 8, behavior: 'smooth'});"
            "}, 200)"
        )

    def set_library_year(self, grade_name: str | list[str]):
        # year switcher inside the panel, keeps the search text.
        # radix types this as str | list[str], it's always a str for a single-pick control
        if isinstance(grade_name, list):
            grade_name = grade_name[0]
        self.current_modal_grade = grade_name
        return self._scroll_to_year(grade_name)

    def close_library(self):
        self.is_search_open = False

    def toggle_library_fits(self):
        self.library_fits_only = not self.library_fits_only

    def toggle_library_subject(self, subject: str):
        if subject in self.library_subjects:
            self.library_subjects.remove(subject)
        else:
            self.library_subjects.append(subject)

    def add_course_from_library(self, course_name: str):
        year = self.current_modal_grade
        problem = self.add_course(course_name, year)
        if problem:
            return problem
        # on phones the sheet covers the plan, so say where it went
        return rx.toast.success(f"Added to {year}", class_name="link-toast", duration=1800)
    
    def _year_periods(self, year: str) -> int:
        return getattr(self, f"{year.lower()}_periods")

    def _search_year(self, grade: str, query: str) -> list[dict]:
        # electives the student could add to one year, with disabled/reason for ones that don't fit
        years = ["Freshman", "Sophomore", "Junior", "Senior"]
        ap_counts = {
            "Freshman": self.freshman_ap_count, "Sophomore": self.sophomore_ap_count,
            "Junior": self.junior_ap_count, "Senior": self.senior_ap_count,
        }
        # an unrecognized grade is treated as senior
        year = grade if grade in years else "Senior"
        return search_electives(
            query=query,
            grade=grade,
            major=self.major,
            language_base=self.language_base,
            lang_is_accelerated=self.lang_is_accelerated,
            chose_economics_jr=self.chose_economics_jr,
            took_ap_calc_bc_junior=self.took_ap_calc_bc_junior,
            courses_by_year={y: self._courses_for_year(y) for y in years},
            current_periods=self._year_periods(year),
            ap_count=ap_counts[year],
        )

    def compute_filtered_catalog(self) -> list[dict]:
        return self._search_year(str(self.current_modal_grade).strip(), self.search_query)

    # --- course page: what this course means for the student's plan ---

    @rx.var
    def course_plan_status(self) -> dict[str, str]:
        # text + button for the bottom of the course page panel.
        # action is "add", "view" (link to the plan page) or "" for no button
        name = self.course_page.get("name", "")
        if not name:
            return {"text": "", "action": "", "year": "", "label": "", "years": ""}
        data = COURSE_CATALOG.get(name, {})

        in_years = [y for y in YEARS if name in self._courses_for_year(y)]
        repeatable = data.get("allow_multiple", False)
        if in_years and not repeatable:
            years = " and ".join(y.lower() for y in in_years)
            return {"text": f"In your {years} year.", "action": "view", "year": in_years[0], "label": "View in plan", "years": ""}

        majors = majors_for_course(name)
        if majors and name not in CORE_COURSES and not data.get("is_elective", False):
            who = majors[0] if len(majors) == 1 else ", ".join(majors[:-1]) + " and " + majors[-1]
            return {"text": f"Only for {who} students. Your plan is {self.major}.", "action": "", "year": "", "label": "", "years": ""}

        if not data.get("is_elective", False) and name not in language_opts:
            return {
                "text": "Not in your plan right now. Core courses are picked from the dropdowns on the Plan page.",
                "action": "view", "year": "", "label": "Go to plan", "years": "",
            }

        # electives: every year it could go in. repeatable ones (band, chorus) skip years they're already in
        fits, reasons = [], set()
        for year in YEARS:
            if year in in_years:
                continue
            match = next((c for c in self._search_year(year, name) if c["name"] == name), None)
            if match is None:
                continue
            if match["disabled"]:
                reasons.add(match["reason"])
            else:
                fits.append(year)

        already = f"In your {' and '.join(y.lower() for y in in_years)} year. " if in_years else ""

        if fits:
            year = self.course_add_year if self.course_add_year in fits else fits[0]
            left = max(0, 10 - self._year_periods(year))
            periods = "1 period" if left == 1 else f"{left} periods"
            if len(fits) == 1:
                text = f"{already}Fits in your {year.lower()} year, which has {periods} open."
            else:
                text = f"{already}Fits in {len(fits)} of your years. {year} year has {periods} open."
            return {
                "text": text, "action": "add", "year": year,
                "label": f"Add to {year.lower()} year", "years": ",".join(fits),
            }

        if in_years:
            # repeatable course with no other year it fits in
            return {"text": already.strip(), "action": "view", "year": in_years[0], "label": "View in plan", "years": ""}

        if reasons:
            if reasons == {"AP limit reached"}:
                text = "You're at the 3 AP limit in every year it's offered."
            elif reasons == {"No room"}:
                text = "No room for it right now. Free up a period in a year it's offered."
            else:
                text = "Doesn't fit right now. The years it's offered are full or at the AP limit."
            return {"text": text, "action": "view", "year": "", "label": "Go to plan", "years": ""}
        return {
            "text": "Not available with your current plan. It might need a prerequisite or a different grade.",
            "action": "", "year": "", "label": "", "years": "",
        }

    @rx.var
    def course_fit_years(self) -> list[dict[str, str]]:
        # options for the year picker, only filled when more than one year works
        years = self.course_plan_status.get("years", "")
        if "," not in years:
            return []
        short = {"Freshman": "Fr", "Sophomore": "So", "Junior": "Jr", "Senior": "Sr"}
        return [{"value": y, "label": short[y]} for y in years.split(",")]

    def set_course_add_year(self, year: str | list[str]):
        # radix types this as str | list[str], it's always a str for a single-pick control
        self.course_add_year = year[0] if isinstance(year, list) else year

    def add_course_from_page(self):
        status = self.course_plan_status
        if status["action"] != "add":
            return
        year = status["year"]
        problem = self.add_course(self.course_page["name"], year)
        if problem:
            return problem
        return rx.toast.success(f"Added to {year}", class_name="link-toast", duration=1800)

   #login 

    @rx.var
    def filtered_catalog(self) -> list[dict]:
        return self.compute_filtered_catalog()

    @rx.var
    def filtered_catalog_count(self) -> int:
        return len(self.filtered_catalog)

    @rx.var
    def library_results(self) -> list[dict]:
        # filtered_catalog plus the panel's own filters
        results = self.filtered_catalog
        if self.library_subjects:
            results = [c for c in results if c["subject"] in self.library_subjects]
        if self.library_fits_only:
            results = [c for c in results if not c["disabled"]]
        return results

    @rx.var
    def library_hidden_count(self) -> int:
        # courses "fits my schedule" is hiding, so the panel can offer to show them
        if not self.library_fits_only:
            return 0
        results = self.filtered_catalog
        if self.library_subjects:
            results = [c for c in results if c["subject"] in self.library_subjects]
        return sum(1 for c in results if c["disabled"])

    @rx.var
    def library_periods_open(self) -> int:
        periods = {
            "Freshman": self.freshman_periods, "Sophomore": self.sophomore_periods,
            "Junior": self.junior_periods, "Senior": self.senior_periods,
        }
        return max(0, 10 - periods.get(self.current_modal_grade, 10))

    @rx.var
    def library_ap_count(self) -> int:
        counts = {
            "Freshman": self.freshman_ap_count, "Sophomore": self.sophomore_ap_count,
            "Junior": self.junior_ap_count, "Senior": self.senior_ap_count,
        }
        return counts.get(self.current_modal_grade, 0)
