import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import PlannerState
from bthsplanner.backend.constants import DATA_DISCLAIMER
from bthsplanner.components import (
    notice_an_issue,
    navigation_layout,
    plan_sidebar,
    export_button,
    options_button,
    add_course_panel,
)
from .freshman import freshman_column
from .sophomore import sophomore_column
from .junior import junior_column
from .senior import senior_column



@rx.page(route="/plan", title="CourseCrib - Plan Your Courses", description="Simulate and plan your 4-year high school course schedule at Brooklyn Technical High School.", on_load=[PlannerState.change_tab("Plan"), PlannerState.on_plan_load])
def index() -> rx.Component:
    plan_content = rx.hstack(
        
        plan_sidebar(),
        rx.box(
            rx.vstack(
                rx.vstack(
                    rx.heading("Course Plan", font_size="25px", color=theme.text, class_name="page-title"),   # phones only, see style.css
                    # toolbar: sidebar toggle on the left, export on the right
                    rx.hstack(
                        options_button(),
                        rx.spacer(),
                        export_button(),
                        align_items="center",
                        width="100%",
                    ),
                    spacing="3",
                    width="100%",
                ),
                rx.cond(
                    PlannerState.major_note != "",
                    # quiet one-liner, it's a side note not a warning
                    rx.hstack(
                        rx.icon("info", size=14, flex_shrink="0"),
                        rx.text(PlannerState.major_note),
                        align_items="center",
                        spacing="2",
                        color=theme.text_dim,
                        font_size="13px",
                    ),
                ),
                # always 4 columns. once they hit their min width the grid
                # scrolls sideways instead of wrapping, see style.css
                rx.box(
                    rx.box(
                        freshman_column(),
                        sophomore_column(),
                        junior_column(),
                        senior_column(),
                        class_name="plan-grid",
                    ),
                    class_name="plan-grid-scroll",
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
                        class_name="plan-disclaimer",   # shrinks with the grid on phones
                    ),
                    notice_an_issue(margin_top="4px"),
                    spacing="2",
                    align_items="start",
                    width="100%",
                ),
                spacing="5",
                width="100%",
                align_items="stretch",
            ),
            # these belong on the box, not the vstack
            flex="1",
            class_name="plan-main",   # min width set in style.css
            padding_top="20px",       # gap between nav bar and the heading
            padding_bottom="32px",
            padding_x=rx.breakpoints(initial="16px", sm="32px"),
        ),
        add_course_panel(),
        align="start",
        spacing="0",
        width="100%",
        overflow_x="clip",   # hide the pushed-off part without breaking the sticky sidebar
    )
    return navigation_layout(plan_content, full_width=True)