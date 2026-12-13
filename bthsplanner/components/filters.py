import reflex as rx
import bthsplanner.theme as theme
from bthsplanner.backend import ExploreState, MAJOR_NAMES
from bthsplanner.backend.course_page import SUBJECTS
from .sidebar.display import sidebar_backdrop, sidebar_group, sidebar_section_title
from .sidebar.styled_select import styled_select
from .chips import chip

required_courses_labels = ["Major Course", "Required Course"]

GRADE_OPTIONS = ["Freshman", "Sophomore", "Junior", "Senior"]
ORDER_OPTIONS = ["A-Z", "Z-A", "Grade level"]
FILTER_OPTIONS = ["AP", "Elective", "Non-elective"]
PERIOD_LENGTH_OPTIONS = ["1 period", "2 periods"]
SEMESTER_OPTIONS = ["1 semester", "2 semesters"]

def checkbox_option(label, checked, on_click, font_size="16px", font_weight="600"):
    # visual-only checkbox, the row handles the click
    box = rx.box(
        rx.cond(
            checked,
            rx.icon("check", size=12, color="white"),
        ),
        width="16px",
        height="16px",
        flex_shrink="0",
        display="flex",
        align_items="center",
        justify_content="center",
        border_radius="4px",
        border=rx.cond(checked, "2px solid var(--accent)", f"2px solid #A5A5AD"),
        background_color=rx.cond(checked, "var(--accent)", "transparent"),
    )
    return rx.box(
        rx.hstack(
            box,
            rx.text(
                label,
                font_size=font_size,
                color=theme.text,
                font_weight=font_weight,
            ),
            spacing="2",
            align_items="center",
        ),
        width="100%",
        padding="8px 12px",
        min_height="36px",
        border_radius="6px",
        cursor="pointer",
        on_click=on_click,
        _hover={"background_color": "rgba(128, 128, 128, 0.2)"},
    )

def filter_popover(trigger_label, *items) -> rx.Component:
    return rx.popover.root(
        rx.popover.trigger(
            rx.button(
                rx.hstack(
                    rx.text(trigger_label, font_size="16px", font_weight="600px"),
                    rx.spacer(),
                    rx.icon("chevron-down", size=13),
                    width="100%",
                    align_items="center",
                ),
                style={
                    "background_color": theme.illini_blue,
                    "border": f"1px solid {theme.border}",
                    "color": theme.text,
                    "height": "42px",           # Adjust button height here (e.g., "36px" for smaller, "48px" for larger)
                    "width": "100%",
                    "padding": "10px 14px",
                    "border_radius": "12px",
                },
            )
        ),
        rx.popover.content(
            rx.vstack(*items, align="start", spacing="2"),
            max_height="300px",
            width="240px",
            overflow_y="auto",
            style={"background_color": theme.illini_blue, "border": f"1px solid {theme.border}"},
        ),
    )

def filter_dropdown(trigger_label: rx.Component | str, *items: rx.Component, font: str = "14px", width: str = "100%", class_name: str = "") -> rx.Component:
    # class_name goes on the trigger button, for restyling one dropdown in css
    return rx.popover.root(
        rx.popover.trigger(
            rx.button(
                rx.hstack(
                    rx.text(trigger_label, font_size=font, font_weight="500"),
                    rx.spacer(),
                    rx.icon("chevron-down", size=16, color=theme.text),
                    width="100%",
                    align_items="center",
                ),
                style={
                    "background_color": theme.lighter_aa_blue,
                    "padding": "8px 12px",
                    "height": "auto",
                    "border": f"1px solid {theme.border}",
                    "box_shadow": "none",
                    "border_radius": "0.5rem",
                    "width": width,
                    "font_weight": "500",
                    "color": theme.text,
                    "cursor": "pointer",
                    "_hover": {"background_color": "rgba(128, 128, 128, 0.25) !important"},
                },
                class_name=class_name,
            )
        ),
        rx.popover.content(
            rx.vstack(*items, align="start", spacing="2"),
            max_height="300px",
            width="260px",
            overflow_y="auto",
            side="bottom",
            align="start",
            style={
                "background_color": theme.lighter_aa_blue,
                "border": f"1px solid {theme.border}",
                "border_radius": "0.5rem",
                "padding": "5px",
            },
        ),
    )

def checkbox_dropdown(options: list[str], selected, toggle, plural: str, empty_label: str, class_name: str = "") -> rx.Component:
    # dropdown of checkboxes, label shows how many are picked
    count = selected.length()
    label = rx.cond(count > 0, plural + " (" + count.to_string() + ")", empty_label)
    return filter_dropdown(
        label,
        *[checkbox_option(o, selected.contains(o), toggle(o), "14px") for o in options],
        class_name=class_name,
    )


def tag_picker(name: str, placeholder: str, selected, matches, query, set_query, on_key, pick, clear,
               is_open=None, on_open=None, on_close=None) -> rx.Component:
    # picked options show as removable tags in the box, type to search the rest.
    # menu items and the x buttons use mouse down + prevent_default so clicking them
    # doesn't blur the input (blur closes the menu).
    # open/close default to explore's, the add course panel passes its own
    if is_open is None:
        is_open = ExploreState.open_picker == name
    if on_open is None:
        on_open = ExploreState.open_tag_picker(name)
    if on_close is None:
        on_close = ExploreState.close_tag_picker
    input_id = name + "-picker-input"

    def tag(value) -> rx.Component:
        return rx.box(
            rx.text.span(value),
            rx.el.button(
                rx.icon("x", size=12),
                on_mouse_down=rx.prevent_default,
                on_click=[rx.stop_propagation, pick(value)],   # don't open the menu
                class_name="tag-x",
                aria_label="Remove",
            ),
            class_name="tag",
        )

    def option(value) -> rx.Component:
        return rx.box(
            value,
            on_mouse_down=[rx.prevent_default, pick(value)],
            class_name="tag-option",
        )

    field = rx.box(
        rx.foreach(selected, tag),
        rx.el.input(
            id=input_id,
            value=query,
            on_change=set_query,
            on_focus=on_open,
            on_blur=on_close,
            on_key_down=on_key,
            placeholder=rx.cond(selected.length() > 0, "", placeholder),
            class_name="tag-input",
            auto_complete="off",
        ),
        rx.cond(
            selected.length() > 0,
            rx.el.button(
                rx.icon("x", size=16),
                on_mouse_down=rx.prevent_default,
                on_click=[rx.stop_propagation, clear],
                class_name="tag-clear",
                aria_label="Clear all",
            ),
        ),
        # clicking anywhere in the box focuses the input
        on_click=rx.set_focus(input_id),
        class_name=rx.cond(is_open, "tag-field open", "tag-field"),
    )

    menu = rx.cond(
        is_open,
        rx.box(
            rx.foreach(matches, option),
            rx.cond(matches.length() == 0, rx.box("No matches", class_name="tag-empty")),
            class_name="tag-menu",
        ),
    )

    return rx.box(field, menu, class_name="tag-picker")


def major_dropdown() -> rx.Component:
    return tag_picker(
        "major", "Any major",
        ExploreState.selected_majors, ExploreState.major_matches, ExploreState.major_query,
        ExploreState.set_major_query, ExploreState.major_key,
        ExploreState.pick_major, ExploreState.clear_majors,
    )


def subject_dropdown() -> rx.Component:
    return tag_picker(
        "subject", "Any subject",
        ExploreState.selected_subjects, ExploreState.subject_matches, ExploreState.subject_query,
        ExploreState.set_subject_query, ExploreState.subject_key,
        ExploreState.pick_subject, ExploreState.clear_subjects,
    )
def chip_group(options: list[str], selected, toggle) -> rx.Component:
    # one chip per option, selected is the state list, toggle is the handler
    return rx.flex(
        *[chip(o, selected.contains(o), toggle(o)) for o in options],
        wrap="wrap",
        gap="8px",
        width="100%",
    )


def sort_select() -> rx.Component:
    # lives in the explore toolbar, not the sidebar. sort isn't a filter.
    # full dropdown on desktop, icon-only menu under 768px (style.css swaps them)
    full = rx.box(
        styled_select(
            ORDER_OPTIONS,
            ExploreState.order,
            ExploreState.set_order,
            "14px",
            "150px",
            labels=["Sort: " + o for o in ORDER_OPTIONS],
        ),
        class_name="sort-full",
    )
    compact = rx.box(
        rx.dropdown_menu.root(
            rx.dropdown_menu.trigger(
                rx.el.button(
                    rx.icon("arrow-down-wide-narrow", size=16),
                    class_name="toolbar-btn icon-only-btn",
                    aria_label="Sort",
                ),
            ),
            rx.dropdown_menu.content(
                *[
                    rx.dropdown_menu.item(
                        rx.hstack(
                            rx.text(o),
                            rx.spacer(),
                            rx.cond(ExploreState.order == o, rx.icon("check", size=14)),
                            width="100%",
                            align_items="center",
                        ),
                        on_click=ExploreState.set_order(o),
                    )
                    for o in ORDER_OPTIONS
                ],
                align="end",
                class_name="sort-menu",   # styled like the mobile nav menu, see style.css
            ),
        ),
        class_name="sort-icon",
    )
    return rx.fragment(full, compact)


def explore_sidebar() -> rx.Component:
    return rx.fragment(
        sidebar_backdrop(ExploreState.filters_mode, ExploreState.toggle_filters),
        _explore_sidebar_panel(),
    )


def _explore_sidebar_panel() -> rx.Component:
    return rx.box(
        # content fades out when collapsed
        rx.box(
            rx.vstack(
                # grade label with clear on the same line
                rx.vstack(
                    rx.hstack(
                        sidebar_section_title("Grade"),
                        rx.spacer(),
                        rx.button(
                            "Clear",
                            variant="ghost",
                            color_scheme="blue",
                            size="1",
                            on_click=ExploreState.clear_filters,
                            # radix's blue doesn't match ours, use the accent
                            style={"cursor": "pointer", "font_weight": "600", "margin": "0", "color": "var(--accent)"},
                        ),
                        width="100%",
                        align_items="center",
                    ),
                    chip_group(GRADE_OPTIONS, ExploreState.selected_grades, ExploreState.toggle_grade),
                    spacing="2",
                    width="100%",
                    align_items="start",
                ),
                sidebar_group("Type", chip_group(FILTER_OPTIONS, ExploreState.selected_filters, ExploreState.toggle_filter)),
                sidebar_group("Subject", subject_dropdown()),
                sidebar_group("Major", major_dropdown()),
                sidebar_group(
                    "Length",
                    rx.flex(
                        *[chip(p, ExploreState.selected_period_length.contains(p), ExploreState.toggle_period_length(p)) for p in PERIOD_LENGTH_OPTIONS],
                        *[chip(m, ExploreState.selected_semesters.contains(m), ExploreState.toggle_semester(m)) for m in SEMESTER_OPTIONS],
                        wrap="wrap",
                        gap="8px",
                        width="100%",
                    ),
                ),

                align_items="start",
                spacing="5",
                padding="16px",
                class_name="explore-sidebar-inner",   # width set in style.css
            ),
            class_name="sidebar-content",   # fade in/out lives in style.css
            overflow_y="auto",
            overflow_x="hidden",
            overscroll_behavior="contain",   # don't pass scroll through to the page
            width="100%",
            height="100%",
        ),
        # width lives in style.css so it can change per screen size
        class_name="explore-sidebar " + ExploreState.filters_mode,
        height=f"calc(100vh - {theme.NAV_HEIGHT})",
        position="sticky",
        top=theme.NAV_HEIGHT,
        align_self="flex-start",
        flex_shrink="0",
        overflow="hidden",
        background_color=theme.lighter_aa_blue,
        border_right=f"1px solid {theme.border}",
    )
