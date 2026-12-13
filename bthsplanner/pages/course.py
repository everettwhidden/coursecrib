import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import ExploreState, PlannerState
from bthsplanner.components import navigation_layout, notice_an_issue

course = PlannerState.course_page

def explore_link(label, on_click, tip: str) -> rx.Component:
    # side column value that opens explore filtered to it. normal text, blue + underline on hover
    return rx.tooltip(
        rx.link(
            label,
            on_click=[on_click, rx.redirect("/explore")],
            color=theme.text,
            font_size="16px",
            font_weight="500",
            underline="hover",
            cursor="pointer",
            _hover={"color": "var(--accent)"},
        ),
        content=tip,
    )


def major_link(major) -> rx.Component:
    return explore_link(major, ExploreState.show_major(major), "View major courses")


def fact_row(label: str, value) -> rx.Component:
    # one line in the right panel, dim label on the left
    return rx.hstack(
        rx.text(label, color=theme.text_dim, font_size="15px", width="90px", min_width="90px"),
        rx.box(value, color=theme.text, font_size="15px", font_weight="500", min_width="0"),
        width="100%",
        align_items="start",
    )


def header() -> rx.Component:
    return rx.hstack(
        rx.vstack(
            rx.heading(course["name"], color=theme.text, line_height="1.2", class_name="course-title"),
            rx.text(
                course["subject"],
                rx.cond(course["summary"] != "", " · " + course["summary"].to(str), ""),
                color=theme.text_dim,
                class_name="course-subtitle",
            ),
            spacing="1",
            align_items="start",
            flex="1",
            min_width="0",
        ),
        rx.icon_button(
            rx.icon("share", size=18),
            on_click=[
                rx.call_script("navigator.clipboard.writeText(window.location.href)"),
                rx.toast.info("Link copied", close_button=True, class_name="link-toast"),
            ],
            variant="ghost",
            size="2",
            style=theme.ICON_BTN_STYLE,
            title="Copy link",
        ),
        spacing="4",
        align_items="center",
        width="100%",
        padding_bottom="24px",
        border_bottom=f"0.5px solid {theme.border}",
    )


def fit_row(fit) -> rx.Component:
    return rx.hstack(
        major_link(fit["major"]),
        rx.text(fit["year"] + " year", color=theme.text_dim, font_size="15px"),
        justify="between",
        width="100%",
        padding_y="12px",
        border_bottom=f"0.5px solid {theme.border}",
    )


def where_it_fits() -> rx.Component:
    fits = course["fits"].to(list[dict[str, str]])
    return rx.vstack(
        rx.text("Who takes", font_size="18px", font_weight="600", color=theme.text),
        rx.cond(
            fits.length() > 0,
            rx.box(
                rx.foreach(fits, fit_row),
                width="100%",
                border_top=f"0.5px solid {theme.border}",
            ),
        ),
        rx.cond(
            course["fits_note"] != "",
            rx.text(course["fits_note"], color=theme.text_dim, font_size="15px"),
        ),
        spacing="3",
        align_items="start",
        width="100%",
    )


def main_column() -> rx.Component:
    return rx.vstack(
        rx.text(course["description"], color=theme.text, font_size="16px", line_height="1.65"),
        where_it_fits(),
        spacing="7",
        align_items="start",
        width="100%",
    )


def plan_status() -> rx.Component:
    # bottom of the panel: what this course means for the student's own plan
    status = PlannerState.course_plan_status
    return rx.cond(
        status["text"] != "",
        rx.vstack(
            rx.text(status["text"], color=theme.text_dim, font_size="14px", line_height="1.5"),
            rx.cond(
                PlannerState.course_fit_years.length() > 0,
                rx.segmented_control.root(
                    rx.foreach(
                        PlannerState.course_fit_years,
                        lambda y: rx.segmented_control.item(y["label"], value=y["value"]),
                    ),
                    value=status["year"],
                    on_change=PlannerState.set_course_add_year,
                    size="1",
                    width="100%",
                ),
            ),
            rx.match(
                status["action"],
                ("add", rx.button(
                    status["label"],
                    on_click=PlannerState.add_course_from_page,
                    color_scheme="gray",
                    high_contrast=True,
                    width="100%",
                    cursor="pointer",
                )),
                ("view", rx.button(
                    status["label"],
                    on_click=rx.redirect("/plan"),
                    variant="outline",
                    color_scheme="gray",
                    width="100%",
                    cursor="pointer",
                )),
                rx.fragment(),
            ),
            spacing="3",
            width="100%",
            padding_top="16px",
            border_top=f"0.5px solid {theme.border}",
        ),
    )


def side_column() -> rx.Component:
    # every course fact in one panel
    return rx.vstack(
        fact_row("Grades", course["grade_badges"].to(list[str]).join(", ")),
        fact_row("Periods", course["periods"]),
        fact_row("Semesters", course["semesters"]),
        fact_row("Credits", course["credits"]),
        fact_row("Type", course["credit_type"]),
        fact_row("Level", rx.cond(course["is_ap"], "AP (college level)", "Standard")),
        fact_row(
            "Subject",
            explore_link(course["subject"], ExploreState.show_subject(course["subject"]), "View subject courses"),
        ),
        plan_status(),
        spacing="4",
        align_items="start",
        width="100%",
        padding="20px 22px",
        border_radius="10px",
        border=f"0.5px solid {theme.border}",
        background_color=theme.lighter_aa_blue,
    )


def related_item(item: dict) -> rx.Component:
    return rx.hstack(
        rx.vstack(
            rx.text(item["name"], color=theme.text, font_size="16px", font_weight="600"),
            rx.text(item["summary"], color=theme.text, font_size="14px", max_lines=1),
            rx.text(item["meta"], color=theme.text_dim, font_size="13px"),
            spacing="1",
            align_items="start",
            min_width="0",
            flex="1",
        ),
        on_click=PlannerState.open_related_course(item["slug"]),
        class_name="related-course",
        spacing="4",
        align_items="start",
        width="100%",
    )


def related_section() -> rx.Component:
    return rx.vstack(
        rx.text("Related courses", font_size="18px", font_weight="600", color=theme.text),
        rx.box(rx.foreach(PlannerState.related, related_item), class_name="related-grid"),
        spacing="4",
        width="100%",
        padding_top="32px",
        margin_top="40px",
        border_top=f"0.5px solid {theme.border}",
    )

def not_found() -> rx.Component:
    return rx.vstack(
        rx.heading("Course not found", font_size="24px", color=theme.text),
        rx.text("That link doesn't match any course. It might have been renamed.", color=theme.text_dim),
        rx.link("Browse all courses", href="/explore", color=theme.text, text_decoration="underline"),
        spacing="3",
        padding_top="40px",
    )


@rx.page(
    route="/course/[slug]",
    title="CourseCrib - Course",
    description="Course details at Brooklyn Technical High School.",
    on_load=PlannerState.load_course_page,
)
def course_page() -> rx.Component:
    content = rx.box(
        rx.el.button(
            rx.icon("arrow-left", size=18),
            PlannerState.course_back_label,
            id="course-back",
            on_click=PlannerState.course_go_back,
            class_name="course-back",
        ),
        rx.cond(
            PlannerState.course_not_found,
            not_found(),
            # blank until the course loads, so the last one never flashes
            rx.cond(
                course["name"] != "",
                rx.box(
                    header(),
                    rx.box(
                        main_column(),
                        side_column(),
                        class_name="course-columns",   # two columns on desktop, stacked on phones
                    ),
                    related_section(),
                    notice_an_issue(),
                ),
            ),
        ),
        width="100%",
        max_width="1100px",
        margin="0 auto",
        class_name="course-page",
    )
    return navigation_layout(content)
