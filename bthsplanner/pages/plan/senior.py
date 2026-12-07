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
    senior_physics_cards,
    toggle_dropdown_card
)

# --- SENIOR COLUMN ---
def senior_column():
    return(
    rx.vstack(
        rx.heading("Senior", size="4", margin_bottom="2px", color=theme.text),
        year_stats(PlannerState.senior_periods, PlannerState.senior_ap_count),
        
        dropdown_card("English", DropdownOptions.sn_eng_opts, PlannerState.sn_eng, PlannerState.change_sn_eng),
        rx.cond(
            ~PlannerState.chose_economics_jr & ~PlannerState.has_macro & ~PlannerState.chose_gov_jr_finance & ~PlannerState.chose_pig_jr,
            rx.fragment(
                dropdown_card("Social Studies", DropdownOptions.sn_his_opts, PlannerState.sn_his, PlannerState.change_sn_his),
                rx.cond(
                    ((PlannerState.sn_his == "AP US Government") | (PlannerState.sn_his == "Participation in Government") | (PlannerState.sn_his == "AP Comparative Government")) & ~PlannerState.chose_economics_jr & ~PlannerState.has_econ_gov_conflict, 
                    course_card("Social Studies", PlannerState.sn_ec)),
                rx.cond(
                    (PlannerState.sn_his == "Economics") & ~PlannerState.chose_government_jr & ~PlannerState.has_gov_conflict, 
                    dropdown_card("Social Studies", DropdownOptions.sn_gov_opts, PlannerState.sn_gov, PlannerState.change_sn_gov)),
            ),
        ),
    #NON-MAJOR MATH SLOT (Only displays for majors that DO NOT have math in their major requirements)
        rx.cond(
            PlannerState.senior_math_override == "",
            rx.cond(
                PlannerState.took_ap_calc_bc_junior,
                toggle_dropdown_card(
                    "Math",
                    DropdownOptions.sn_math_opts,
                    PlannerState.sn_math,
                    PlannerState.change_sn_math,
                    selected=PlannerState.sn_math_active,
                    on_toggle=PlannerState.toggle_sn_math,
                    tooltip="Taking Math all four years is highly encouraged",
                ),
                dropdown_card("Math", DropdownOptions.sn_calcs, PlannerState.sn_math, PlannerState.change_sn_math),
            )
        ),
        # Major section
        rx.cond(
            PlannerState.major == "Physics",
            senior_physics_cards(),


            rx.vstack(
                rx.cond(
                    PlannerState.senior_math_override != "",
                    rx.cond(
                        PlannerState.took_ap_calc_bc_junior,
                        # took bc junior year: math majors get multivariable, everyone else picks multi or lin alg
                        rx.cond(
                            PlannerState.major == "Applied Mathematics",
                            course_card("Major", "Multivariable Calculus"),
                            dropdown_card("Major", DropdownOptions.sn_math_opts, PlannerState.sn_math, PlannerState.change_sn_math),
                        ),
                        # no bc yet: math majors must take bc, everyone else chooses a calc
                        rx.cond(
                            PlannerState.major == "Applied Mathematics",
                            course_card("Major", "AP Calculus BC"),
                            dropdown_card("Major", DropdownOptions.sn_calcs, PlannerState.sn_math, PlannerState.change_sn_math),
                        ),
                    ),
                ),

                rx.foreach(PlannerState.filtered_senior_major_courses, render_major_course),

                width="100%", spacing="2", margin_top="0px"
            )
        ),

        

        # ELECTIVES SECTION
        rx.vstack(
            rx.foreach(
                PlannerState.senior_electives,
                lambda course: elective_card(course, "Senior")
                ),
            course_card("Phys Ed/Lunch", "Physical Education"),
            course_card("Phys Ed/Lunch", "Lunch"),
            open_slot(PlannerState.senior_periods, "Senior"),
            width="100%", 
            spacing="2",
            margin_top="0px"
        ),
        align_items="stretch",
        spacing="2",
        id="year-senior",
        # outlined while the add course panel is adding to this year
        class_name=rx.cond(
            PlannerState.is_search_open & (PlannerState.current_modal_grade == "Senior"),
            "year-col target",
            "year-col",
        ),
        **theme.year_box
    ),
)