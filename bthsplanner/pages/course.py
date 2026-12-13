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
            font_size="15px",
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
            rx.cond(
                course["summary"] != "",
                rx.text(course["summary"], color=theme.text_dim, class_name="course-subtitle"),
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


def major_in_sentence(major) -> rx.Component:
    return rx.fragment(rx.text.span(major["sep"]), major_link(major["name"]))


def year_sentence(group) -> rx.Component:
    # "Junior year in Aerospace Engineering, Electrical Engineering, and Physics. "
    return rx.fragment(
        rx.text.span(group["year"], " year in "),
        rx.foreach(group["majors"].to(list[dict[str, str]]), major_in_sentence),
        rx.text.span(". "),
    )


def who_takes() -> rx.Component:
    groups = course["fits_by_year"].to(list[dict])
    return rx.vstack(
        rx.text("Who takes", font_size="18px", font_weight="600", color=theme.text),
        rx.text(
            rx.foreach(groups, year_sentence),
            course["fits_note"],
            color=theme.text,
            font_size="15px",
            line_height="1.65",
        ),
        spacing="3",
        align_items="start",
        width="100%",
    )


def external_link(link, i) -> rx.Component:
    # comma before every link but the first
    return rx.fragment(
        rx.cond(i > 0, rx.text.span(", ", color=theme.text_dim)),
        rx.tooltip(
            rx.link(
                link["label"],
                href=link["url"],
                is_external=True,
                color="var(--accent)",
                font_weight="500",
                underline="hover",
            ),
            content=link["tip"],
        ),
    )


def external_links() -> rx.Component:
    links = course["external_links"].to(list[dict[str, str]])
    return rx.cond(
        links.length() > 0,
        rx.vstack(
            rx.text("External links", font_size="18px", font_weight="600", color=theme.text),
            rx.text(rx.foreach(links, external_link), font_size="15px"),
            spacing="3",
            align_items="start",
            width="100%",
        ),
    )


def main_column() -> rx.Component:
    return rx.vstack(
        rx.text(course["description"], color=theme.text, font_size="15px", line_height="1.65"),
        your_plan(),
        who_takes(),
        external_links(),
        spacing="7",
        align_items="start",
        width="100%",
    )


def year_row(row) -> rx.Component:
    # year, what's going on in it, and add/remove. same row style as who takes
    return rx.hstack(
        rx.text(row["year"], color=theme.text, font_size="15px", flex="1"),
        rx.text(row["note"], color=theme.text_dim, font_size="15px"),
        rx.box(
            rx.match(
                row["action"],
                ("add", rx.link(
                    "Add",
                    on_click=PlannerState.add_course_to_year(row["year"]),
                    color="var(--accent)",
                    font_size="15px",
                    font_weight="600",
                    underline="hover",
                    cursor="pointer",
                )),
                ("remove", rx.link(
                    "Remove",
                    on_click=PlannerState.remove_course_from_year(row["year"]),
                    color=theme.text_dim,
                    font_size="15px",
                    underline="always",
                    cursor="pointer",
                )),
                ("blocked", rx.text(
                    "Add",
                    color=theme.text_dim,
                    font_size="15px",
                    font_weight="600",
                    opacity="0.45",
                    cursor="not-allowed",
                )),
                rx.fragment(),
            ),
            width="64px",
            text_align="right",
        ),
        width="100%",
        align_items="center",
        padding_y="12px",
        border_bottom=f"0.5px solid {theme.border}",
    )


def your_plan() -> rx.Component:
    # what this course means for the student's own plan
    status = PlannerState.course_plan_status
    body = rx.match(
        status["action"],
        ("rows", rx.box(
            rx.foreach(PlannerState.course_year_rows, year_row),
            width="100%",
            border_top=f"0.5px solid {theme.border}",
        )),
        ("view", rx.text(
            status["text"], " ",
            rx.link(status["label"], href="/plan", color=theme.text, underline="always"),
            color=theme.text_dim,
            font_size="15px",
        )),
        rx.text(status["text"], color=theme.text_dim, font_size="15px"),
    )
    # nothing to say until a course is loaded
    return rx.cond(
        (status["action"] != "") | (status["text"] != ""),
        rx.vstack(
            rx.text("Your plan", font_size="18px", font_weight="600", color=theme.text),
            body,
            spacing="3",
            align_items="start",
            width="100%",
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
            "Majors",
            rx.cond(
                course["majors"].to(list[str]).length() > 0,
                rx.flex(
                    rx.foreach(course["majors"].to(list[str]), major_link),
                    direction="column",
                    row_gap="4px",
                ),
                "All majors",
            ),
        ),
        fact_row(
            "Subject",
            explore_link(course["subject"], ExploreState.show_subject(course["subject"]), "View subject courses"),
        ),
        spacing="4",
        align_items="start",
        # grid rows stretch to the tallest column, keep the panel at its own height
        align_self="start",
        width="100%",
        padding="20px 22px",
        border_radius="10px",
        border=f"0.5px solid {theme.border}",
        background_color=theme.lighter_aa_blue,
    )


def related_item(item: dict) -> rx.Component:
    return rx.hstack(
        rx.vstack(
            rx.text(item["name"], color=theme.text, font_size="15px", font_weight="600"),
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
        rx.text("Students may also take", font_size="18px", font_weight="600", color=theme.text),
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
