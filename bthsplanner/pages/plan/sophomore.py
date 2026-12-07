import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import DropdownOptions, PlannerState
from bthsplanner.components import (
    year_stats,
    course_card,
    elective_card,
    dropdown_card,
    open_slot,

)

def sophomore_column():
    return(
        rx.vstack(
        rx.heading("Sophomore", size="4", margin_bottom="2px", color=theme.text),
        year_stats(PlannerState.sophomore_periods, PlannerState.sophomore_ap_count),
        
        dropdown_card("English", DropdownOptions.so_eng_opts, PlannerState.so_eng, PlannerState.change_so_eng),
        dropdown_card("Social Studies", DropdownOptions.so_hist_opts, PlannerState.so_hist, PlannerState.change_so_hist),
        course_card("Science", "Regents Chemistry"),
        rx.cond(PlannerState.math_is_accelerated, course_card("Math", "Pre-Calculus"), course_card("Math", "Algebra II")),
        rx.cond(PlannerState.lang_is_accelerated, course_card("Language", PlannerState.language_base + " III"), course_card("Language", PlannerState.language_base + " II")),
        course_card("Required", "AP Computer Science Principles"),
        course_card("Required", "Health Education"),
        rx.vstack(
            rx.foreach(
                PlannerState.sophomore_electives,
                lambda course: elective_card(course, "Sophomore")
            ),
            course_card("Phys Ed/Lunch", "Physical Education"),
            course_card("Phys Ed/Lunch", "Lunch"),                        
            open_slot(PlannerState.sophomore_periods, "Sophomore"),
            width="100%", 
            spacing="2",
            margin_top="0px"
        ),
        align_items="stretch",
        spacing="2",
        id="year-sophomore",
        # outlined while the add course panel is adding to this year
        class_name=rx.cond(
            PlannerState.is_search_open & (PlannerState.current_modal_grade == "Sophomore"),
            "year-col target",
            "year-col",
        ),
        **theme.year_box
    ),
)