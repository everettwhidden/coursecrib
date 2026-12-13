import re

from data.courses import COURSE_CATALOG, AP_COURSES, MAJORS, SUMMARIES

from .helpers import grade_badges, majors_for_course
from .explore_helpers import _credit_label


def slugify(name: str) -> str:
    # "AP Physics C: Mechanics" -> "ap-physics-c-mechanics"
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


# url slug -> real course name, built once at startup
SLUG_TO_COURSE = {slugify(name): name for name in COURSE_CATALOG}


# every subject a course can have, in the order the explore filter lists them.
# a course's subject is in data/courses/catalog.py
SUBJECTS = [
    "Math",
    "Science",
    "Engineering",
    "Computer Science",
    "English",
    "History & Social Science",
    "World Languages",
    "Law",
    "Business & Finance",
    "Art & Media",
    "Music & Theater",
    "Health & PE",
    "Other",
]


def course_subject(name: str) -> str:
    # anything missing or misspelled falls back to Other
    subject = COURSE_CATALOG.get(name, {}).get("subject", "Other")
    return subject if subject in SUBJECTS else "Other"


def course_meta(name: str) -> str:
    # "2 periods · Elective · AP" line used under related course names
    data = COURSE_CATALOG.get(name, {})
    periods = data.get("periods", 1)
    parts = ["1 period" if periods == 1 else f"{periods} periods"]
    parts.append("Elective" if data.get("is_elective") else "Non-elective")
    if name in AP_COURSES:
        parts.append("AP")
    return " · ".join(parts)


def course_fits(name: str) -> list[dict]:
    # every major that lists this course, with the year it's in
    return [
        {"major": major, "year": year}
        for major, info in MAJORS.items()
        for year in ("Junior", "Senior")
        if name in info.get(year, [])
    ]


def fits_by_year(fits: list[dict]) -> list[dict]:
    # [{"year": "Junior", "majors": [{"name": .., "sep": ..}]}] for the who takes sentence.
    # sep goes before each name: "", ", ", " and ", ", and "
    groups = []
    for year in ("Junior", "Senior"):
        names = [f["major"] for f in fits if f["year"] == year]
        if not names:
            continue
        majors = []
        for i, name in enumerate(names):
            if i == 0:
                sep = ""
            elif i < len(names) - 1:
                sep = ", "
            else:
                sep = " and " if len(names) == 2 else ", and "
            majors.append({"name": name, "sep": sep})
        groups.append({"year": year, "majors": majors})
    return groups


def fits_note(credit_type: str, has_majors: bool) -> str:
    # line under the where it fits rows (or instead of them when there are none)
    if credit_type == "Core":
        return "Counts toward the core requirements, any major can take this."
    if credit_type == "Elective":
        return "Also open to other majors as an elective." if has_majors else "Open to any major as an elective."
    return ""


def course_page_data(name: str) -> dict:
    data = COURSE_CATALOG.get(name, {})
    subject = course_subject(name)
    sems = data.get("semesters", 2)
    credit_type = _credit_label(name, data.get("is_elective", False))
    fits = course_fits(name)
    return {
        "name": name,
        "slug": slugify(name),
        "summary": SUMMARIES.get(name, ""),
        "description": data.get("description", "No description available for this course yet."),
        "periods": str(data.get("periods", 1)),
        "semesters": "1 (half year)" if sems == 1 else f"{sems} (full year)",
        "credits": f"{float(data.get('credits', 1.0)):.1f}",
        "is_elective": data.get("is_elective", False),
        "is_ap": name in AP_COURSES,
        "grade_badges": grade_badges(
            data.get("is_elective", False),
            data.get("grades", []),
            data.get("available_grades", []),
        ),
        "majors": majors_for_course(name),
        "subject": subject,
        "credit_type": credit_type,
        "fits": fits,
        "fits_by_year": fits_by_year(fits),
        "fits_note": fits_note(credit_type, bool(fits)),
        # external links section, comma separated on the page. label/url/tip each,
        # so new kinds of links are just more entries here
        "external_links": [
            {"label": f"{m} description", "url": MAJORS[m]["url"], "tip": "Go to Brooklyn Tech website"}
            for m in majors_for_course(name) if MAJORS.get(m, {}).get("url")
        ],
    }


def related_courses(name: str, limit: int = 4) -> list[dict]:
    # rough similarity: same subject counts the most, then shared majors and grades
    subject = course_subject(name)
    majors = set(majors_for_course(name))
    data = COURSE_CATALOG.get(name, {})
    grades = set(grade_badges(data.get("is_elective", False), data.get("grades", []),
                              data.get("available_grades", [])))

    scored = []
    for other, odata in COURSE_CATALOG.items():
        if other == name or other == "Lunch":
            continue
        score = 0
        if course_subject(other) == subject:
            score += 5
        score += 2 * len(majors & set(majors_for_course(other)))
        other_grades = grade_badges(odata.get("is_elective", False), odata.get("grades", []),
                                    odata.get("available_grades", []))
        score += len(grades & set(other_grades))
        if (other in AP_COURSES) == (name in AP_COURSES):
            score += 1
        scored.append((score, other))

    scored.sort(key=lambda t: (-t[0], t[1]))
    results = []
    for _, other in scored[:limit]:
        results.append({
            "name": other,
            "slug": slugify(other),
            "summary": SUMMARIES.get(other, ""),
            "meta": course_meta(other),
        })
    return results
