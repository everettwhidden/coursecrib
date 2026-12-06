import reflex as rx

import bthsplanner.theme as theme

from bthsplanner.backend import PlannerState

required_courses_labels = ["Major Course", "Required Course"]

# shared look for the icon buttons (theme toggle, menu)



def nav_link(label: str, href: str) -> rx.Component:
    # active tab comes from the current url, so there's nothing to flash
    is_active = PlannerState.router.page.path == href
    return rx.link(
        rx.box(
            rx.text(
                label,
                size="2",
                color="inherit",
                font_weight="600",
            ),
            color=rx.cond(is_active, theme.text, theme.text_dim),
            padding_x="10px",
            padding_y="8px",
            border_radius="6px",
            transition="background-color 0s ease, color 0s ease",
            _hover={"background_color": "rgba(128, 128, 128, 0.15)", "color": theme.text},
        ),
        href=href,
        text_decoration="none",
        border_bottom=rx.cond(is_active, "2px solid var(--accent)", "2px solid transparent"),
    )


def brand(text_size: str) -> rx.Component:
    # logo + name, text size is a param so mobile can use a smaller one
    return rx.tooltip(
        rx.link(
            rx.hstack(
                rx.text(
                    "CourseCrib", size=text_size,  color=theme.text, class_name="brand-font",
                    white_space="nowrap",
                    transition="opacity 0s ease",
                    _hover={"opacity": "0.7"},
                ),
                spacing="3",
                align_items="center",
            ),
            href="/",
            style={
                "text_decoration": "none",
                "_hover": {"text_decoration": "none"},
            },
        ),
        content="Home",
    )


def theme_toggle() -> rx.Component:
    return rx.icon_button(
        rx.cond(
            rx.color_mode == "light",
            rx.icon("moon", size=20),
            rx.icon("sun", size=20),
        ),
        on_click=rx.toggle_color_mode,
        variant="ghost",
        color_scheme="gray",
        size="2",
        style=theme.ICON_BTN_STYLE,
    )


# filled versions of lucide icons for the active bottom tab. hand-made because
# css can't reorder the shapes inside lucide's svgs (house door would get painted over)
_SVG_OPEN = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" '
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
)

# lucide icons newer than the lucide build reflex ships with, so rx.icon doesn't
# know them yet. inner shapes copied from lucide.dev
CUSTOM_ICONS = {
    "graph-path": """
        <path d="m10.628 11.163 3.744 2.674"/>
        <path d="m16.895 13.21 2.21-4.42"/>
        <path d="m5.163 15.372 2.674-3.744"/>
        <circle cx="16" cy="15" r="2"/>
        <circle cx="20" cy="7" r="2"/>
        <circle cx="4" cy="17" r="2"/>
        <circle cx="9" cy="10" r="2"/>
    """,
}


def icon(name: str, size: int = 22) -> rx.Component:
    # rx.icon, but falls back to CUSTOM_ICONS for the ones reflex doesn't have
    if name in CUSTOM_ICONS:
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" '
            'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
            + CUSTOM_ICONS[name] + "</svg>"
        )
        return rx.html(svg, line_height="0", display="inline-flex")
    return rx.icon(name, size=size)


FILLED_ICONS = {
    # house filled, door drawn on top in the bar color so it reads as a cutout
    "house": _SVG_OPEN + """
        <path fill="currentColor" d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <path style="stroke: var(--illini-blue)" d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>
    </svg>""",
    # tube closed into one shape so it can fill, lens + mount filled, legs stay lines.
    # detail lines (tube band, lens edge, mount ring) redrawn in the bar color on top
    "telescope": _SVG_OPEN + """
        <path fill="currentColor" d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44L17.892 10.823L13.56 11.747z"/>
        <path fill="currentColor" d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z"/>
        <path d="m16 21-3.105-6.21"/>
        <path d="m8 21 3.105-6.21"/>
        <circle fill="currentColor" cx="12" cy="13" r="2"/>
        <g style="stroke: var(--illini-blue)" stroke-width="1.5">
            <path d="m6.158 8.633 1.114 4.456"/>
            <path d="M16.485 5.94l1.091 4.365"/>
            <circle cx="12" cy="13" r="1"/>
        </g>
    </svg>""",
}


def tab_link(label: str, href: str, icon_name: str) -> rx.Component:
    # one tab in the bottom bar, current page is full color
    path = PlannerState.router.page.path
    if href == "/":
        # reflex stores the home route as "index", not "/"
        is_active = (path == "/") | (path == "/index") | (path == "index")
    else:
        is_active = path == href
    if icon_name in FILLED_ICONS:
        icon_el = rx.cond(is_active, rx.html(FILLED_ICONS[icon_name], line_height="0"), icon(icon_name, 22))
    else:
        icon_el = icon(icon_name, 22)
    return rx.link(
        icon_el,
        rx.text(label),
        href=href,
        # tab-<icon> lets style.css fill each icon its own way
        class_name=rx.cond(is_active, f"bottom-tab tab-{icon_name} active", f"bottom-tab tab-{icon_name}"),
        underline="none",
    )


def bottom_tabs() -> rx.Component:
    # phones and small tablets get page tabs at the bottom instead of nav links up top.
    # shown under 768px, see style.css
    return rx.box(
        tab_link("Home", "/", "house"),
        tab_link("Plan", "/plan", "map"),
        tab_link("Explore", "/explore", "telescope"),
        tab_link("Help", "/help", "info"),
        class_name="bottom-tabs",
    )


def desktop_nav() -> rx.Component:
    return rx.hstack(
        brand("6"),
        rx.spacer(),
        rx.hstack(
            nav_link("Plan", "/plan"),
            nav_link("Explore", "/explore"),
            nav_link("Help", "/help"),
            #nav_link("Settings", "/settings"), temporarily removed
            spacing="4",
            margin_right="16px",
        ),
        rx.hstack(
            theme_toggle(),
            #put sign in button herer one day
            spacing="3",
            align_items="center",
        ),
        align_items="center",
        width="100%",
    )


def mobile_nav() -> rx.Component:
    return rx.hstack(
        brand("4"),
        rx.spacer(),
        theme_toggle(),
        spacing="3",
        align_items="center",
        width="100%",
    )


def navigation_layout(content: rx.Component, full_width: bool = False, zero_gap: bool = False, show_border: bool = True) -> rx.Component:
    return rx.vstack(
        # Navigation Bar
        rx.box(
            # only one of these is visible at a time, depending on screen width
            # full nav at 768px and up, logo + bottom tabs below. reflex's sm = 48em = 768px.
            # keep in sync with the 47.99em media query in style.css
            rx.box(desktop_nav(), width="100%", display=rx.breakpoints(initial="none", sm="block")),
            rx.box(mobile_nav(), width="100%", display=rx.breakpoints(initial="block", sm="none")),
            class_name="top-nav",   # sidebar color extends up behind the logo, see style.css
            position="sticky",
            top="0",
            z_index="100",
            background_color=theme.illini_blue,
            border_bottom=f"0.5px solid {theme.border}" if show_border else "none",
            # fixed height so everything that sits below the nav lines up exactly
            height=theme.NAV_HEIGHT,
            box_sizing="border-box",
            display="flex",
            align_items="center",
            padding_x="16px",
            width="100%",
        ),
        # Page Content Container
        rx.box(
            content,
            padding_x="0px" if full_width else "32px",
            padding_y="0px" if full_width else "25px",
            width="100%",
            max_width="none" if full_width else "1400px",
            margin="0" if full_width else "0 auto",
        ),
        bottom_tabs(),
        width="100%",
        min_height="100vh",
        background_color=theme.illini_blue,
        spacing="0",
    )