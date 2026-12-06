import reflex as rx

from bthsplanner.theme import gradient, text, border
from bthsplanner.backend import PlannerState, HomeState
from bthsplanner.backend.constants import FEEDBACK_FORM_URL, TESTIMONIAL_FORM_URL
from bthsplanner.components import (
    navigation_layout,
)
from data.courses import COURSE_CATALOG, MAJORS


# hero bullet counts
COURSE_COUNT = len(COURSE_CATALOG)
MAJOR_COUNT = len(MAJORS)


def mobile_hero() -> rx.Component:
    return rx.box(
        rx.vstack(
            rx.text("The home for your courses at Tech.", class_name="home-phrase"),
            rx.el.ul(
                # counts in accent blue
                rx.el.li(
                    rx.text.span(
                        "Explore ",
                        rx.text.span(str(COURSE_COUNT), class_name="home-num"),
                        " courses and ",
                        rx.text.span(str(MAJOR_COUNT), class_name="home-num"),
                        " majors",
                    ),
                ),
                rx.el.li("Check your plan against AP and period limits automatically"),
                rx.el.li("Export your plan to show your guidance counselor"),
                class_name="home-bullets",
            ),
            # main action filled, explore is the quieter second button
            rx.hstack(
                rx.link(
                    rx.el.button(
                        rx.text.span("Go to plan"),
                        rx.icon("arrow-right", size=16),
                        class_name="home-btn primary",
                    ),
                    href="/plan",
                    underline="none",
                ),
                rx.link(
                    rx.el.button(
                        rx.text.span("Explore courses"),
                        class_name="home-btn secondary",
                    ),
                    href="/explore",
                    underline="none",
                ),
                spacing="3",
                wrap="wrap",
            ),
            spacing="4",
            align_items="start",
            class_name="home-hero-text",
        ),
        # plan board with an elective card + arrow to its empty slot, one image per theme. style.css shows the right one
        rx.box(
            rx.image(src="/board_dark.svg?v=7", alt="", class_name="plan-cards-dark"),
            rx.image(src="/board_light.svg?v=7", alt="", class_name="plan-cards-light"),
            class_name="home-drawing",
        ),
        class_name="home-mobile-hero",
    )


@rx.page(route="/", title="CourseCrib", description="Brooklyn Tech's Course Planner", on_load=[PlannerState.change_tab("Home"), PlannerState.reset_course_nav, HomeState.on_load])
def home_page() -> rx.Component:
    home_page_content = rx.box(
        # wrapper: page color + clips the board sideways so there's no h-scroll
        rx.box(
            mobile_hero(),
            class_name="home-top",
        ),

        # --- ABOUT SECTION ---
        rx.box(
            rx.container(
                rx.vstack(
                    rx.heading("About", font_size = "30px", margin_bottom="1rem", class_name="home-about-title"),
                    rx.text(
                        "CourseCrib is built specifically for Brooklyn Technical High School students, offering an intuitive way to plan and explore courses. Real course information and scheduling constraints are used in order to make planning and exploring feel realistic, ultimately preparing students to approach course and major selection with confidence. "
                        ,
                        font_size = "18px",
                        line_height="1.7",
                        margin_bottom="1rem",
                        text_align="center",
                        font_weight="500",
                        class_name="home-about-text",
                    ),
                    rx.text(
                        "CourseCrib is currently in Beta, which means it is still developing, may contain bugs, and is provided as is. We are always open to feedback and suggestions to improve the platform.", 
                        font_size = "18px",         
                        line_height="1.7",
                        margin_bottom="1rem",
                        font_weight="500",
                        text_align="center",
                        class_name="home-about-text"),
                    rx.divider(border_color= border),
                    rx.spacer(),
                    rx.heading("Contact", font_size = "15px", margin_bottom = "5px",),
                    # plain blue text link, underline on hover (style.css), tooltip says what it is
                    rx.tooltip(
                        rx.link(
                            "I'm feeling kind today",
                            href=TESTIMONIAL_FORM_URL,
                            is_external=True,
                            class_name="kind-link",
                        ),
                        content="Testimonial form",
                    ),
                    rx.link(
                        rx.button(
                            "Feedback",
                            color=text,
                            border=f"2px solid {text}",
                            border_radius="9999px",
                            background="transparent",
                            height="36px",
                            padding_x="20px",
                            font_size="14px",
                            font_weight="medium",
                            transition="all 0.2s ease",
                            _hover={
                                "color": gradient,
                                "border_color": gradient,
                                "background": "transparent",
                            },
                        ),
                        href=FEEDBACK_FORM_URL,
                        is_external=True,
                        text_decoration="none",
                    ),
                    rx.link(
                        rx.hstack(
                            
                            rx.text(
                                "Everett Whidden", 
                                color="inherit", 
                                weight="medium", 
                                font_size="14px"
                            ),
                            # Standalone LinkedIn Logo (No background tile, color customizable via 'fill')
                            rx.html(
                                f"""
                                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="display: block;">
                                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                                </svg>
                                """
                            ),
                            spacing="2",
                            align="center",
                        ),
                        href="https://www.linkedin.com/in/everettwhidden",
                        is_external=True,
                        color = text,
                        text_decoration="none",                   
                        transition="color 0.1s ease",
                        _hover={"color": gradient},
                    ),
                    spacing="5",
                    align="center",
                    align_items="center",
                    max_width="800px",
                    margin_x="auto"
                ),
                padding_y="6rem",
                class_name="home-about",
            ),
            width="100%",
        ),
        width="100%",
        overflow_x="hidden",
    )
    return navigation_layout(home_page_content, full_width = True)