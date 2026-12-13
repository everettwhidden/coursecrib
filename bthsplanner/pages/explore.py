import reflex as rx
from data.courses import elective_color
import bthsplanner.theme as theme
from bthsplanner.backend import ExploreState, PlannerState
from bthsplanner.backend.constants import DATA_DISCLAIMER
from bthsplanner.components import (
    notice_an_issue,
    navigation_layout,
    explore_sidebar,
    filters_button,
    sort_select,
)
def search_input(placeholder: str, size_class: str) -> rx.Component:
    return rx.input(
        rx.input.slot(rx.icon("search", size=16, color=theme.text_dim)),
        placeholder=placeholder,
        on_change=ExploreState.set_explore_search_query,
        value=ExploreState.explore_search_query,
        flex="1",
        size="3",
        background_color=theme.lighter_aa_blue,
        class_name="search-bar " + size_class,  
    )


def meta_badge(content) -> rx.Component:
    return rx.badge(content, color_scheme="gray", variant="soft", radius="full")

def meta_text(content, color) -> rx.Component:
    # small detail text on the bottom line of a card
    return rx.text(content, font_size="13px", font_weight="500", color=color)


def course_card(course) -> rx.Component:
    return rx.box(
        rx.vstack(
            # title + description on top
            rx.vstack(
                rx.text(course["name"], size="3", weight="bold", color=theme.text, line_height="1.3"),
                rx.cond(
                    course["summary"] != "",
                    rx.text(course["summary"], size="2", color=theme.text_dim, line_height="1.5"),
                ),
                spacing="1",
                align_items="start",
                width="100%",
            ),
            # details pinned to the bottom: length, periods, elective
            rx.hstack(
                meta_text(
                    rx.cond(course["semesters"] == 1, "1 semester", "Full year"),
                    rx.cond(course["semesters"] == 1, theme.period_color, theme.text_dim),
                ),
                meta_text(
                    rx.cond(
                        course["periods"] == 1,
                        f"{course['periods']} period",
                        f"{course['periods']} periods",
                    ),
                    rx.cond(course["periods"] == 1, theme.text_dim, theme.period_color),
                ),
                rx.cond(
                    course["is_elective"],
                    meta_text("Elective", elective_color),
                ),
                spacing="4",
                align_items="center",
                wrap="wrap",
            ),
            justify="between",
            align_items="start",
            height="100%",
            width="100%",
        ),
        on_click=PlannerState.open_explore_course(course["name"]),
        class_name="explore-card",
        border=f"0.5px solid {theme.border}",
        border_radius="8px",
        padding="20px",
        height="165px",
        width="100%",
        overflow="hidden",
    )


def view_toggle() -> rx.Component:
    # shows the view you'd switch to, not the one you're on
    return rx.el.button(
        rx.cond(
            ExploreState.view_mode == "grid",
            rx.icon("list", size=20),
            rx.icon("layout-grid", size=20),
        ),
        on_click=ExploreState.toggle_view_mode,
        class_name="view-toggle",
        aria_label="Switch between grid and rows",
        title=rx.cond(ExploreState.view_mode == "grid", "Show as rows", "Show as grid"),
    )


def course_row(course) -> rx.Component:
    return rx.el.tr(
        rx.el.td(course["name"]),
        rx.el.td(course["subject"], class_name="col-subject"),
        rx.el.td(course["grades_short"], class_name="col-grades"),
        # anything other than 1 period / full year shows in the period red
        rx.el.td(
            rx.text.span(
                course["periods_label"],
                class_name=rx.cond(course["periods"] != 1, "unusual", ""),
            ),
            # comma is only red when the periods part is red too
            rx.cond(
                course["is_one_sem"],
                rx.fragment(
                    rx.text.span(", ", class_name=rx.cond(course["periods"] != 1, "unusual", "")),
                    rx.text.span("1 sem", class_name="unusual"),
                ),
            ),
            class_name="col-length",
        ),
        # AP and Elective get tinted badges, core/major stay plain
        rx.el.td(
            rx.cond(course["is_ap"], rx.text.span("AP", class_name="row-badge ap")),
            class_name="col-level",
        ),
        rx.el.td(
            rx.cond(
                course["credit"] == "Elective",
                rx.text.span("Elective", class_name="row-badge elective"),
                course["credit"],
            ),
            class_name="col-credit",
        ),
        on_click=PlannerState.open_explore_course(course["name"]),
        class_name="explore-row",
    )


def course_table() -> rx.Component:
    return rx.el.table(
        rx.el.colgroup(
            rx.el.col(class_name="w-course"),
            rx.el.col(class_name="w-subject col-subject"),
            rx.el.col(class_name="w-grades col-grades"),
            rx.el.col(class_name="w-length col-length"),
            rx.el.col(class_name="w-level col-level"),
            rx.el.col(class_name="w-credit col-credit"),
        ),
        rx.el.thead(
            rx.el.tr(
                rx.el.th("Course", class_name="col-course"),
                rx.el.th("Subject", class_name="col-subject"),
                rx.el.th("Grades", class_name="col-grades"),
                rx.el.th("Length", class_name="col-length"),
                rx.el.th("Level", class_name="col-level"),
                rx.el.th("Credit", class_name="col-credit"),
            ),
        ),
        rx.el.tbody(rx.foreach(ExploreState.explore_catalog, course_row)),
        class_name="explore-table",
    )


@rx.page(route="/explore", title="CourseCrib - Explore Courses", description="Explore all of the course offerings at Brooklyn Technical High School.", on_load=[PlannerState.change_tab("Explore"), PlannerState.reset_course_nav])
def explore_page() -> rx.Component:
    explore_main = rx.vstack(
        rx.heading("Explore Courses", font_size="25px", margin_bottom="8px", color=theme.text, class_name="page-title"),   # phones only, see style.css
        # toolbar: filters toggle next to the search bar
        rx.hstack(
            rx.hstack(view_toggle(), filters_button(), spacing="0", align_items="center"),
            search_input("Search by course title, description, or keywords", "search-full"),
            search_input("Search", "search-short"),
            sort_select(),
            align_items="center",
            spacing="3",
            width="100%",
            max_width="900px",
            class_name="explore-toolbar",
            margin_top="12px",
            margin_bottom="10px",
        ),

        # count only shows in grid view, rows view starts right at the table header
        rx.cond(
            ExploreState.view_mode == "grid",
            rx.text(
                "Showing " + ExploreState.explore_catalog_count.to_string()
                + " of " + ExploreState.explore_total_count.to_string() + " courses",
                color=theme.text,
                size="3",
            ),
        ),

        rx.cond(
            ExploreState.view_mode == "grid",
            rx.box(
                rx.foreach(ExploreState.explore_catalog, course_card),
                # grid columns are in style.css so phones can drop to one column
                class_name="explore-grid",
                width="100%",
            ),
            course_table(),
        ),

        # nothing matches the search + filters. sits after the table so the
        # column headers stay on top in rows view
        rx.cond(
            ExploreState.explore_catalog_count == 0,
            rx.vstack(
                rx.text("No courses found"),
                rx.text("Maybe try removing a filter?"),
                align_items="center",
                spacing="1",
                width="100%",
                padding_y="48px",
                color=theme.text_dim,
                font_size="16px",
                font_weight="400",
            ),
        ),
        rx.vstack(
            rx.text(
                DATA_DISCLAIMER,
                color=theme.text_dim,
                size="1",
                text_align="left",
                width="100%",
                max_width="600px",
                margin_x="0px",
                margin_top="16px",
            ),
            notice_an_issue(margin_top="4px"),
            spacing="2",
            align_items="start",
            width="100%",
        ),
        
        align_items="start",
        width="100%"
    )
    explore_content = rx.hstack(
        explore_sidebar(),
        rx.box(
            explore_main,
            flex="1",
            class_name="explore-main",   # min width set in style.css
            padding_x=rx.breakpoints(initial="16px", sm="32px"),
            padding_top="20px",       # gap between nav bar and the heading
            padding_bottom="32px",
        ),
        align="start",
        spacing="0",
        width="100%",
        margin="0",
        overflow_x="clip",   # hide the pushed-off part without breaking the sticky sidebar
    )
    return navigation_layout(explore_content, full_width = True)