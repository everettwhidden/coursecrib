import reflex as rx


from bthsplanner.pages import hide_watermark_style


old_hosts = [
    "bthsplanner.com", "www.bthsplanner.com",
]

# send old domains to the new one, keeping the path
redirect_js = f"""
if ({old_hosts}.includes(location.hostname)) {{
  location.replace("https://coursecrib.com" + location.pathname + location.search);
}}
"""


app = rx.App(
    # order matters: later files win ties. base first, responsive last
    stylesheets=[
        "/css/base.css",
        "/css/plan.css",
        "/css/controls.css",
        "/css/nav.css",
        "/css/home.css",
        "/css/explore.css",
        "/css/course.css",
        "/css/help.css",
        "/css/responsive.css",
    ],
    style=hide_watermark_style,
    theme=rx.theme(appearance="light"),
    head_components=[
        rx.script(redirect_js),
        rx.el.meta(property="og:image", content="https://bthsplanner.com/preview.png"),
        rx.el.meta(name="twitter:card", content="summary_large_image"),
        rx.el.meta(name="twitter:image", content="https://bthsplanner.com/preview.png"),
        rx.el.link(rel="icon", type="image/png", href="/favicon.ico"),
        rx.el.meta(name="apple-mobile-web-app-capable", content="yes"),
        
        rx.el.script(
            "if (navigator.standalone || matchMedia('(display-mode: standalone)').matches)"
            " document.documentElement.classList.add('standalone');"
        ),

        
        rx.el.script(
            "document.addEventListener('keydown', (e) => {"
            " if (e.key !== 'Escape') return;"
            " if (location.pathname.startsWith('/course/')) document.getElementById('course-back')?.click();"
            " else if (document.querySelector('.library-panel.open')) document.getElementById('library-close')?.click(); });"
        ),
        rx.el.script(
            "(() => {"
            " const check = () => document.querySelectorAll('.plan-grid-scroll').forEach((g) => {"
            "  const on = g.classList.contains('overflowing');"
            "  const over = on ? g.scrollWidth > g.clientWidth - 40 : g.scrollWidth > g.clientWidth + 1;"
            "  if (on !== over) g.classList.toggle('overflowing', over);"

            "  if (window.__planScroll != null && document.querySelector('.library-panel.open')) {"
            "   g.scrollLeft = window.__planScroll;"
            "   window.__planScroll = null;"
            "  }"
            " });"
            " addEventListener('resize', check);"
            " document.addEventListener('transitionend', check);"
            " new MutationObserver(check).observe(document.documentElement,"
            "  {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});"
            "})();"
        ),
        # swipe the add course bottom sheet down to close it on phones
        rx.el.script(src="/sheet.js", defer=True),
        # pdf/png plan downloads
        rx.el.script(src="/export.js", defer=True),
        # explore, plan and help keep their scroll spot when you leave and come back
        rx.el.script(src="/page_scroll.js", defer=True),
        rx.el.script(
            src="https://umami-production-07b7.up.railway.app/script.js",
            defer=True,
            custom_attrs={"data-website-id": "779aee42-e79c-4289-b881-65d70df59e21"},
        ),
    ],
)