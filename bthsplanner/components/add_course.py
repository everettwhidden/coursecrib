import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import PlannerState
from bthsplanner.backend.course_page import SUBJECTS
from .filters import tag_picker

YEARS = ["Freshman", "Sophomore", "Junior", "Senior"]


def open_slot(period_count: rx.Var, year: str) -> rx.Component:
    # bottom of each year column. shows how much room is left and opens the panel
    open_periods = 10 - period_count
    is_target = PlannerState.is_search_open & (PlannerState.current_modal_grade == year)
    return rx.cond(
        period_count >= 10,
        rx.box(
            rx.text("Schedule full", font_size="14px", font_weight="500"),
            class_name="open-slot full",
        ),
        rx.el.button(
            # two lines, the columns are too narrow for both on one
            rx.vstack(
                rx.hstack(
                    rx.icon("plus", size=16),
                    rx.text("Add course", font_size="14px", font_weight="600"),
                    spacing="1",
                    align_items="center",
                ),
                rx.text(
                    open_periods.to_string(),
                    rx.cond(open_periods == 1, " period open", " periods open"),
                    font_size="12px",
                    class_name="open-slot-count",
                ),
                spacing="0",
                align_items="start",
            ),
            on_click=PlannerState.open_search_for_grade(year),
            class_name=rx.cond(is_target, "open-slot active", "open-slot"),
        ),
    )


def _result_row(course: dict) -> rx.Component:
    # clicking the text opens the course page, Add adds it
    return rx.vstack(
        rx.hstack(
            rx.text(
                course["name"],
                font_size="15px",
                font_weight="600",
                color=theme.text,
                flex="1",
                min_width="0",
                cursor="pointer",
                on_click=PlannerState.open_course_details(course["name"]),
            ),
            rx.cond(
                course["disabled"],
                rx.text(course["reason"], font_size="13px", color=theme.text_dim, white_space="nowrap"),
                rx.el.button(
                    "Add",
                    on_click=PlannerState.add_course_from_library(course["name"]),
                    class_name="library-add-link",
                ),
            ),
            spacing="3",
            align_items="baseline",
            width="100%",
        ),
        rx.text(
            course["periods"].to_string(),
            rx.cond(course["periods"] == 1, " period", " periods"),
            rx.cond(course["is_ap"], " · AP", ""),
            font_size="13px",
            color=theme.text_dim,
        ),
        rx.text(
            course["summary"],
            font_size="13px",
            color=theme.text,
            max_lines=1,
            cursor="pointer",
            on_click=PlannerState.open_course_details(course["name"]),
        ),
        spacing="1",
        align_items="start",
        width="100%",
        class_name=rx.cond(course["disabled"], "library-row dimmed", "library-row"),
    )


def _year_tab(year: str) -> rx.Component:
    # folder tab, the open one joins the panel below it (see plan.css)
    return rx.el.button(
        year,
        on_click=PlannerState.set_library_year(year),
        class_name=rx.cond(PlannerState.current_modal_grade == year, "library-tab on", "library-tab"),
    )


def _header() -> rx.Component:
    return rx.vstack(
        rx.hstack(
            rx.text("Add courses", font_size="18px", font_weight="700", color=theme.text),
            rx.spacer(),
            rx.icon_button(
                rx.icon("x", size=18),
                id="library-close",
                on_click=PlannerState.close_library,
                variant="ghost",
                size="2",
                style=theme.ICON_BTN_STYLE,
                aria_label="Close",
            ),
            width="100%",
            align_items="center",
            padding="16px 16px 0",
        ),
        # full width so the folder's top edge runs all the way across
        rx.box(*[_year_tab(y) for y in YEARS], class_name="library-tabs", width="100%"),
        spacing="3",
        width="100%",
    )


def _controls() -> rx.Component:
    # under the tabs: room left, search, filters
    ap_count = PlannerState.library_ap_count
    return rx.vstack(
        rx.text(
            PlannerState.library_periods_open.to_string(),
            rx.cond(PlannerState.library_periods_open == 1, " period open", " periods open"),
            " · ",
            ap_count.to_string(),
            " of 3 APs",
            font_size="13px",
            color=theme.text_dim,
        ),
        rx.hstack(
            rx.input(
                rx.input.slot(rx.icon("search", size=16, color=theme.text_dim)),
                placeholder="Search courses",
                value=PlannerState.search_query,
                on_change=PlannerState.set_search_query,
                flex="1",
                min_width="0",
                size="2",
                class_name="search-bar library-search",
            ),
            rx.text(
                "Showing ",
                PlannerState.library_results.length().to_string(),
                rx.cond(PlannerState.library_results.length() == 1, " course", " courses"),
                font_size="13px",
                color=theme.text_dim,
                white_space="nowrap",
            ),
            spacing="3",
            align_items="center",
            width="100%",
        ),
        rx.hstack(
            rx.checkbox(
                "Fits my schedule",
                checked=PlannerState.library_fits_only,
                on_change=PlannerState.set_library_fits,
                size="1",
                class_name="library-fits",   # checked color is the accent, see plan.css
            ),
            rx.box(
                tag_picker(
                    "library-subject", "Any subject",
                    PlannerState.library_subjects, PlannerState.library_subject_matches,
                    PlannerState.library_subject_query, PlannerState.set_library_subject_query,
                    PlannerState.library_subject_key, PlannerState.pick_library_subject,
                    PlannerState.clear_library_subjects,
                    is_open=PlannerState.library_subject_open,
                    on_open=PlannerState.open_library_subjects,
                    on_close=PlannerState.close_library_subjects,
                ),
                flex="1",
                min_width="0",
            ),
            spacing="4",
            align_items="center",
            width="100%",
        ),
        spacing="3",
        width="100%",
        padding="12px 16px 12px",
        class_name="library-body",
    )


def _results() -> rx.Component:
    show_hidden = rx.cond(
        PlannerState.library_hidden_count > 0,
        rx.el.button(
            "Show ",
            PlannerState.library_hidden_count.to_string(),
            " more that don't fit",
            on_click=PlannerState.toggle_library_fits,
            class_name="library-show-more",
        ),
    )
    return rx.box(
        rx.cond(
            PlannerState.library_results.length() > 0,
            rx.vstack(
                rx.foreach(PlannerState.library_results, _result_row),
                show_hidden,
                spacing="0",
                width="100%",
            ),
            rx.vstack(
                rx.text("No courses match", font_weight="600", color=theme.text),
                rx.text("Try a different search or subject.", font_size="13px", color=theme.text_dim),
                show_hidden,
                spacing="1",
                align_items="center",
                padding_top="32px",
                width="100%",
            ),
        ),
        flex="1",
        overflow_y="auto",
        class_name="library-results",   # sheet.js checks its scroll before dragging
        overscroll_behavior="contain",
        padding="4px 16px 16px",
    )


def add_course_panel() -> rx.Component:
    mode = rx.cond(PlannerState.is_search_open, "open", "closed")
    return rx.fragment(
        # phones only, dims the page behind the sheet (see style.css)
        rx.box(class_name="library-backdrop " + mode, on_click=PlannerState.close_library),
        rx.box(
            rx.box(class_name="library-grabber"),   # phones only
            rx.flex(
                _header(),
                _controls(),
                _results(),
                direction="column",
                class_name="library-inner",   # fixed width so it doesn't rewrap while sliding
                height="100%",
            ),
            class_name="library-panel " + mode,
        ),
    )
