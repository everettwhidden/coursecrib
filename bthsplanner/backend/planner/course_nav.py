import reflex as rx
import time

from ..course_page import SLUG_TO_COURSE, course_page_data, related_courses, slugify


# every key the course page reads, so it can render before a course is loaded.
# name "" means nothing's loaded yet, the page shows blank instead of the last course
EMPTY_COURSE_PAGE = {
    "name": "",
    "slug": "",
    "summary": "",
    "description": "",
    "periods": "",
    "semesters": "",
    "credits": "",
    "is_elective": False,
    "is_ap": False,
    "grade_badges": [],
    "majors": [],
    "subject": "",
    "credit_type": "",
    "fits": [],
    "fits_by_year": [],
    "fits_note": "",
    "external_links": [],
}


class CourseNavMixin(rx.State, mixin=True):
    # getting to and from a course page (/course/<slug>) from anywhere in the app.

    course_page: dict = EMPTY_COURSE_PAGE

    related: list[dict] = []

    course_not_found: bool = False

    course_back_label: str = "Explore"   # where the back link on the course page goes

    _course_from_app: bool = False       # got to the course page by clicking, so history.back() stays on the site

    def _clear_course_page(self):
        # wipe the last course before navigating, otherwise it flashes on screen
        # until the new page's on_load fills in the new one
        self.course_page = dict(EMPTY_COURSE_PAGE)
        self.related = []
        self.course_not_found = False

    def _go_to_course(self, name: str):
        self._clear_course_page()
        path = self.router.url.path.rstrip("/") or "/"
        if path.startswith("/course"):
            # related course, swap the page instead of stacking history
            # so back still goes to wherever they came from
            return rx.redirect(f"/course/{slugify(name)}", replace=True)
        labels = {"/": "Home", "/plan": "Plan", "/explore": "Explore", "/help": "Help"}
        self.course_back_label = labels.get(path, "Back")
        self._course_from_app = True
        return rx.redirect(f"/course/{slugify(name)}")

    def load_course_page(self):
        # on_load for /course/[slug]
        # url looks like /course/ap-physics-c-mechanics
        slug = self.router.url.path.rstrip("/").split("/")[-1]
        name = SLUG_TO_COURSE.get(slug)
        if name is None:
            self.course_not_found = True
            return
        self.course_not_found = False
        self.course_page = course_page_data(name)
        self.related = related_courses(name)

    def course_go_back(self):
        if self._course_from_app:
            self._course_from_app = False
            return rx.call_script("window.history.back()")
        # opened from a shared link, there's nothing on the site to go back to
        return rx.redirect("/explore")

    def open_related_course(self, slug: str):
        self._clear_course_page()
        return rx.redirect(f"/course/{slug}", replace=True)

    def on_plan_load(self):
        # coming back from a course opened in the add course panel: the panel never
        # closed, so it's already open when the plan shows up. anything else closes it
        self.is_search_open = self._back_to_search
        self._back_to_search = False
        self._course_from_app = False

    def reset_course_nav(self):
        self.is_search_open = False
        self._back_to_search = False
        self._course_from_app = False

    def open_course_details(self, name: str):
        # course clicked inside the add course panel. the panel stays open (is_search_open
        # isn't touched) so coming back doesn't replay its opening slide
        if time.time() - self._last_dropdown_change < 0.6:
            return
        self._back_to_search = True
        # remember the plan's sideways scroll, the script in bthsplanner.py puts it back
        return [
            rx.call_script("window.__planScroll = document.querySelector('.plan-grid-scroll')?.scrollLeft ?? null"),
            self._go_to_course(name),
        ]

    def open_plan_course(self, name: str):
        # plan page course cards
        # skip the leftover click right after picking from a dropdown
        if time.time() - self._last_dropdown_change < 0.6:
            return
        return self._go_to_course(name)

    def open_explore_course(self, name: str):
        return self._go_to_course(name)

    def open_course_panel(self, name: str):
        # home page discover pills
        return self._go_to_course(name)
