import reflex as rx

class BannerState(rx.State):
    # saved in the browser so it stays closed after they dismiss it
    banner_dismissed: str = rx.LocalStorage("", name="crib_banner_dismissed")

    @rx.event
    def dismiss_banner(self):
        self.banner_dismissed = "1"


def rename_banner() -> rx.Component:
    return rx.cond(
        BannerState.banner_dismissed == "",
        rx.box(
            rx.text("BTHS Planner is now CourseCrib (coursecrib.com)!", class_name="rename-banner-text"),
            rx.el.button(
                rx.icon("x", size=16),
                on_click=BannerState.dismiss_banner,
                class_name="rename-banner-close",
                aria_label="Dismiss",
            ),
            class_name="rename-banner",
        ),
    )