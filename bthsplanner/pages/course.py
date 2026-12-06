import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import ExploreState, PlannerState
from bthsplanner.components import navigation_layout, notice_an_issue

course = PlannerState.course_page

def side_item(label: str, content: rx.Component) -> rx.Component:
    # dim label with the value under it, right column
    return rx.vstack(
        rx.text(label, font_size="14px", color=theme.text_dim, font_weight="500"),
        content,
        spacing="2",
        align_items="start",
        width="100%",
    )


def side_value(value) -> rx.Component:
    return rx.text(value, color=theme.text, font_size="16px", font_weight="500")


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


def detail_row(label: str, value) -> rx.Component:
    return rx.hstack(
        rx.text(label, color=theme.text_dim, font_size="15px", width="140px", min_width="140px"),
        rx.text(value, color=theme.text, font_size="15px", font_weight="500"),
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


def main_column() -> rx.Component:
    return rx.vstack(
        rx.text(course["description"], color=theme.text, font_size="16px", line_height="1.65"),
        rx.text("Course details", font_size="18px", font_weight="600", color=theme.text, margin_top="24px"),
        rx.vstack(
            detail_row("Periods", course["periods"]),
            detail_row("Semesters", course["semesters"]),
            detail_row("Credits", course["credits"]),
            detail_row("Type", rx.cond(course["is_elective"], "Elective", "Non-elective")),
            detail_row("Level", rx.cond(course["is_ap"], "AP (college level)", "Standard")),
            spacing="4",
            width="100%",
            padding="20px 24px",
            border_radius="14px",
            background_color=theme.lighter_aa_blue,
        ),
        spacing="3",
        align_items="start",
        width="100%",
    )


def side_column() -> rx.Component:
    return rx.vstack(
        side_item("Grades", side_value(course["grade_badges"].to(list[str]).join(", "))),
        side_item(
            "Majors",
            rx.cond(
                course["majors"].to(list[str]).length() > 0,
                rx.flex(
                    rx.foreach(course["majors"].to(list[str]), major_link),
                    wrap="wrap",
                    column_gap="14px",
                    row_gap="4px",
                ),
                side_value("Open to all majors"),
            ),
        ),
        side_item(
            "Subject",
            explore_link(course["subject"], ExploreState.show_subject(course["subject"]), "View subject courses"),
        ),
        spacing="6",
        align_items="start",
        width="100%",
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
