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

# --- FRESHMAN ---
def freshman_column(): 
    return (
        rx.vstack(
        rx.heading("Freshman", size="4", margin_bottom="2px", color=theme.text),
        year_stats(PlannerState.freshman_periods, PlannerState.freshman_ap_count),

        rx.tooltip(
            course_card("English", "English 9"),
            content = "Double period, alternates daily with DDP"
        ),

        course_card("Social Studies", "Pre-AP World History"),
            
        rx.cond(
            PlannerState.pre_credits["Biology/Living Environment"],
            dropdown_card("Science", DropdownOptions.f_sci_opts, PlannerState.f_sci, PlannerState.change_f_sci),
            course_card("Science", PlannerState.f_sci),),

        rx.foreach(
            PlannerState.freshman_math_courses,
            lambda course: course_card("Math", course)
        ),
        course_card("Language", PlannerState.f_lang),
        rx.tooltip(
            course_card("Required", "Design & Drafting for Production (DDP)"),
            content = "Double period, alternates daily with English 9"
        ),
        rx.vstack(
            rx.foreach(
                PlannerState.freshman_electives,
                lambda course: elective_card(course, "Freshman")
                ),
            course_card("Phys Ed/Lunch", "Physical Education"),
            course_card("Phys Ed/Lunch", "Lunch"),                            
            open_slot(PlannerState.freshman_periods, "Freshman"),
            width="100%", 
            spacing="2",
            margin_top="0px"
        ),
        align_items="stretch",
        spacing="2",
        id="year-freshman",
        # outlined while the add course panel is adding to this year
        class_name=rx.cond(
            PlannerState.is_search_open & (PlannerState.current_modal_grade == "Freshman"),
            "year-col target",
            "year-col",
        ),
        **theme.year_box
        ),
    )