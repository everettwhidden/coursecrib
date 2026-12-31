import reflex as rx

from data.courses import COURSE_CATALOG, CORE_COURSES, language_opts

from ..catalog_search import search_electives
from ..course_page import SUBJECTS
from ..explore_state import _matches, _toggle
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

    def set_library_fits(self, checked: bool):
        self.library_fits_only = checked

    def toggle_library_subject(self, subject: str):
        _toggle(self.library_subjects, subject)

    # subject tag picker, same behavior as the one in the explore sidebar

    library_subject_query: str = ""

    library_subject_open: bool = False

    def open_library_subjects(self):
        self.library_subject_open = True

    def close_library_subjects(self):
        self.library_subject_open = False
        self.library_subject_query = ""

    def set_library_subject_query(self, val: str):
        self.library_subject_query = val
        self.library_subject_open = True

    def pick_library_subject(self, subject: str):
        _toggle(self.library_subjects, subject)
        self.library_subject_query = ""

    def clear_library_subjects(self):
        self.library_subjects = []

    def library_subject_key(self, key: str):
        # enter picks the top match, backspace on an empty box drops the last tag
        if key == "Enter" and self.library_subject_matches:
            self.pick_library_subject(self.library_subject_matches[0])
        elif key == "Backspace" and self.library_subject_query == "" and self.library_subjects:
            self.library_subjects.pop()
        elif key == "Escape":
            self.close_library_subjects()

    @rx.var
    def library_subject_matches(self) -> list[str]:
        return _matches(SUBJECTS, self.library_subjects, self.library_subject_query)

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

    def _is_addable(self, name: str) -> bool:
        # electives (and language options) can be added year by year, everything else can't
        return COURSE_CATALOG.get(name, {}).get("is_elective", False) or name in language_opts

    @rx.var
    def course_plan_status(self) -> dict[str, str]:
        # bottom of the course page panel for courses that aren't added year by year.
        # action is "view" (link to the plan page), "rows" (show course_year_rows) or "" for nothing
        name = self.course_page.get("name", "")
        if not name:
            return {"text": "", "action": "", "label": ""}
        if self._is_addable(name):
            return {"text": "", "action": "rows", "label": ""}

        in_years = [y for y in YEARS if name in self._courses_for_year(y)]
        if in_years:
            years = " and ".join(y.lower() for y in in_years)
            return {"text": f"In your {years} year.", "action": "view", "label": "View in plan"}

        majors = majors_for_course(name)
        if majors and name not in CORE_COURSES:
            who = majors[0] if len(majors) == 1 else ", ".join(majors[:-1]) + " and " + majors[-1]
            return {"text": f"Only for {who} students. Your major is {self.major}.", "action": "", "label": ""}

        return {
            "text": "Not in your plan right now. Core courses are picked from the dropdowns on the Plan page.",
            "action": "view", "label": "Go to plan",
        }

    @rx.var
    def course_year_rows(self) -> list[dict[str, str]]:
        # one row per year for electives: what's going on in that year and what you can do.
        # action is "add", "remove", "blocked" or ""
        name = self.course_page.get("name", "")
        if not name or not self._is_addable(name):
            return []
        repeatable = COURSE_CATALOG.get(name, {}).get("allow_multiple", False)
        in_years = [y for y in YEARS if name in self._courses_for_year(y)]

        rows = []
        for year in YEARS:
            if year in in_years:
                action = "remove" if name in self._electives_for(year) else ""
                rows.append({"year": year, "note": "in your plan", "action": action})
                continue
            # "blocked" shows a grayed out Add so the note reads as the reason
            if in_years and not repeatable:
                taken = " and ".join(y.lower() for y in in_years)
                rows.append({"year": year, "note": f"already in {taken}", "action": "blocked"})
                continue
            match = next((c for c in self._search_year(year, name) if c["name"] == name), None)
            if match is None:
                rows.append({"year": year, "note": "not available", "action": "blocked"})
            elif match["disabled"]:
                note = "at AP limit" if match["reason"] == "AP limit reached" else "year is full"
                rows.append({"year": year, "note": note, "action": "blocked"})
            else:
                left = max(0, 10 - self._year_periods(year))
                rows.append({"year": year, "note": f"{left} open", "action": "add"})
        return rows

    def add_course_to_year(self, year: str):
        problem = self.add_course(self.course_page["name"], year)
        if problem:
            # over a limit, or a knock-on change with an undo toast
            return problem
        return rx.toast.success(f"Added to {year.lower()} year", class_name="link-toast", duration=1800)

    def remove_course_from_year(self, year: str):
        problem = self.delete_course(self.course_page["name"], year)
        if problem:
            return problem
        return rx.toast.info(f"Removed from {year.lower()} year", class_name="link-toast", duration=1800)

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
