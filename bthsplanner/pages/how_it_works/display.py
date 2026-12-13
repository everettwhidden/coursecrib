import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import PlannerState
from bthsplanner.components import navigation_layout
from bthsplanner.components import notice_an_issue
from .content import HELP_SECTIONS


def group_sections(sections: list[dict]) -> dict[str, list[dict]]:
    # {"Getting started": [...], "Rules": [...]}, keeps the order from content.py
    groups: dict[str, list[dict]] = {}
    for section in sections:
        label = "Rules" if section.get("rule") else "Getting started"
        groups.setdefault(label, []).append(section)
    return groups


def table_row(label: str, credits: int, detail: str) -> rx.Component:
    return rx.vstack(
        rx.hstack(
            rx.text(label, color=theme.text),
            rx.text(str(credits), color=theme.text, class_name="help-table-num"),
            justify="between",
            width="100%",
        ),
        rx.text(detail, color=theme.text_dim, class_name="help-table-detail"),
        spacing="0",
        width="100%",
        class_name="help-table-row",
    )


def help_table(rows: list[tuple]) -> rx.Component:
    # one column on phones, two on desktop
    return rx.grid(
        *[table_row(label, credits, detail) for label, credits, detail in rows],
        columns=rx.breakpoints(initial="1", sm="2"),
        column_gap="36px",
        width="100%",
        class_name="help-table",
    )


def help_item(section: dict) -> rx.Component:
    table = section.get("table")
    return rx.accordion.item(
        header=rx.text(section["heading"], class_name="help-question", color=theme.text),
        content=rx.vstack(
            rx.text(section["body"], color=theme.text, font_size="16px", line_height="1.65"),
            help_table(table) if table else rx.fragment(),
            spacing="4",
            align_items="start",
            width="100%",
            class_name="help-answer",
        ),
        value=section["heading"],
        class_name="help-item",
    )


def help_group(label: str, sections: list[dict]) -> rx.Component:
    return rx.vstack(
        rx.text(label, class_name="help-group-label", color=theme.text_dim),
        rx.accordion.root(
            *[help_item(section) for section in sections],
            type="multiple",
            collapsible=True,
            # open questions live in state so they're still open when you come back
            value=PlannerState.help_open,
            on_value_change=lambda opened: PlannerState.set_help_group(
                [section["heading"] for section in sections], opened
            ),
            variant="ghost",
            color_scheme="gray",
            class_name="help-accordion",
            width="100%",
        ),
        spacing="2",
        width="100%",
        align_items="start",
    )


@rx.page(route="/help", title="CourseCrib - Help", description="Learn about how CourseCrib works.", on_load=PlannerState.change_tab("Help"))
def help_page() -> rx.Component:
    groups = group_sections(HELP_SECTIONS)
    help_content = rx.vstack(
        rx.vstack(
            rx.heading("Help", color=theme.text, line_height="1.2", class_name="course-title"),
            spacing="1",
            align_items="start",
        ),
        *[help_group(label, sections) for label, sections in groups.items()],
        notice_an_issue(),
        spacing="6",
        align_items="start",
        width="100%",
        max_width="720px",
        margin_x="auto",
        padding_top="12px",
        padding_bottom="48px",
    )
    return navigation_layout(help_content)