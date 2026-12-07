import reflex as rx

import bthsplanner.theme as theme
from bthsplanner.backend import DropdownOptions, PlannerState
from bthsplanner.components import (
    year_stats,
    course_card,
    elective_card,
    dropdown_card,
    open_slot,

    render_major_course,

)

def junior_column():
    return(
    rx.vstack(
        rx.heading("Junior", size="4", margin_bottom="2px", color=theme.text),
        year_stats(PlannerState.junior_periods, PlannerState.junior_ap_count),
        
        
        rx.cond(
            PlannerState.major != "LIU Pharmacy",
            dropdown_card("English", DropdownOptions.j_eng_opts, PlannerState.j_eng, PlannerState.change_j_eng),
            rx.fragment()
        ),
        rx.cond(
            PlannerState.needs_j_his
            & (PlannerState.j_his != "None (free period, econ senior year)")
            & (PlannerState.j_his != "None (free period, gov senior year)"),
            dropdown_card("Social Studies", DropdownOptions.j_his_opts, PlannerState.j_his, PlannerState.change_j_his),
            rx.fragment(),
        ),
        rx.cond(
            PlannerState.chose_economics_jr & ~PlannerState.has_econ_gov_conflict & ~PlannerState.chose_government_jr & ~PlannerState.has_gov_conflict,
            course_card("Social Studies", "Participation in Government")
        ),
        rx.cond(
            PlannerState.chose_pig_jr,
            course_card("Economics", "Economics")
        ),
        rx.cond(
            PlannerState.need_regents_physics_junior,
            rx.cond(
                PlannerState.junior_ap_room_for_physics,
                dropdown_card("Science", DropdownOptions.j_phys_opts, PlannerState.j_phys, PlannerState.change_j_phys),
                course_card("Science", "Regents Physics")
            )
        ),
        
        # 2. refular math card. safe fallback logic. Only shows up down here if it wasn't pulled into the major stack above!
        rx.cond(
            PlannerState.junior_math_override == "",
            dropdown_card("Math", DropdownOptions.j_math_opts, PlannerState.j_math, PlannerState.change_j_math)
            
        ),
        
        rx.cond(~PlannerState.lang_is_accelerated, course_card("Language", PlannerState.language_base + " III")),
        
    # 1. 🎯 MAJOR SEQUENCE SLOTS: Only pulls math up if a major math requirement exists
        rx.cond(
            PlannerState.junior_math_override != "",
            dropdown_card("Major", DropdownOptions.j_math_opts, PlannerState.j_math, PlannerState.change_j_math)
        ),
                                    

        rx.foreach(PlannerState.filtered_junior_major_courses, render_major_course),
            

        

        rx.vstack(
            rx.foreach(
                PlannerState.junior_electives,
                lambda course: elective_card(course, "Junior")
                ),
            course_card("Phys Ed/Lunch", "Physical Education"),
            course_card("Phys Ed/Lunch", "Lunch"),
            open_slot(PlannerState.junior_periods, "Junior"),
            width="100%", 
            spacing="2",
            margin_top="0px"
        ),
        align_items="stretch",
        spacing="2",
        id="year-junior",
        # outlined while the add course panel is adding to this year
        class_name=rx.cond(
            PlannerState.is_search_open & (PlannerState.current_modal_grade == "Junior"),
            "year-col target",
            "year-col",
        ),
        **theme.year_box
    ),
)