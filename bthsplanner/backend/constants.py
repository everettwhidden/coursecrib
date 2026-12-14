from data.courses import MAJORS

MAJOR_NAMES = list(MAJORS.keys())

PHYSICS_MAJOR_SN_COURSES = ("AP Physics II", "AP Physics C: Mechanics", "AP Physics C: Electricity & Magnetism")

# senior math to try after each junior math, best first
SN_MATH_AFTER = {
    "AP Calculus BC": ["Multivariable Calculus", "Linear Algebra"],
    "AP Calculus AB": ["AP Calculus BC", "Multivariable Calculus", "Linear Algebra"],
    "Pre-Calculus": ["AP Calculus BC", "AP Calculus AB"],
}

AP_LOTES = ["AP Chinese Language & Culture", "AP French Language & Culture", "AP German Language & Culture", "AP Italian Language & Culture", "AP Spanish Language & Culture", "Advanced Spanish"]

# sidebars start collapsed at or below this width. same number as the @media rule in style.css
SIDEBAR_BREAKPOINT = 600

# phone home page headline, one is picked at random on each visit. 
HERO_PHRASES = [
    "Plan your future",
    "Made for Tech students",
    "Know before you pick",
    "Start planning now",
    "Own your schedule",
    "Skip the notes app",
    "Meet every requirement",
]

# how many random courses the home page picks under "Discover a course".
#phones only show first 6
DISCOVER_COURSE_COUNT = 6

# catalog entries that aren't real classes, never shown under "Discover a course"
DISCOVER_SKIP = {"Lunch", "Physical Education"}

YEARS = ["Freshman", "Sophomore", "Junior", "Senior"]

# readable names for the picks a knock-on change can touch
FIELD_LABELS = {
    "f_sci": "Freshman science",
    "f_lang": "Freshman language",
    "so_eng": "Sophomore English",
    "so_hist": "Sophomore history",
    "j_eng": "Junior English",
    "j_his": "Junior history",
    "j_phys": "Junior science",
    "j_math": "Junior math",
    "sn_eng": "Senior English",
    "sn_his": "Senior history",
    "sn_ec": "Senior economics",
    "sn_gov": "Senior government",
    "sn_math": "Senior math",
}

ELECTIVE_YEARS = {
    "freshman_electives": "freshman",
    "sophomore_electives": "sophomore",
    "junior_electives": "junior",
    "senior_electives": "senior",
}



FEEDBACK_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSebmbV4Ce9doWAPPl86DheyuMYkaYKGf_dxDp0k2z1sfz0BSQ/viewform?usp=header"
# kind messages / testimonials. /viewform is the fill-out page (/edit is the editor)
TESTIMONIAL_FORM_URL = "https://docs.google.com/forms/d/1YYhNI00D-oF3AvoEo2y2K_IA-af4yrPHetp7kv3eS-w/viewform"


DATA_DISCLAIMER = (
    "Course information comes from online sources and personal knowledge, so check with your guidance counselor if you're unsure. "
    "Some descriptions were written with AI when the Brooklyn Tech website didn't have them, and may contain mistakes. "
)
