"""Turns data/courses (python) into the json files in data/ next to this script.

    python3 web/src/schools/bths/convert_data.py           write the json, then check it
    python3 web/src/schools/bths/convert_data.py --check   only check it

The check turns the json back into the python dicts and compares them with the originals,
so if a field, a course or even the order got lost it fails.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3]))

from data.courses import AP_COURSES, CORE_COURSES, COURSE_CATALOG, MAJORS, SUMMARIES, catalog, variables

COLORS = {name: value for name, value in vars(catalog).items() if isinstance(value, str) and value.startswith("var(--")}

FIELDS = {
    "description": "description", "periods": "periods", "semesters": "semesters", "credits": "credits",
    "is_elective": "isElective", "subject": "subject", "grades": "grades", "available_grades": "availableGrades",
    "covers": "covers", "allow_multiple": "allowMultiple", "lunch_or_gym": "lunchOrGym", "color": "color",
}
SETS = {"covers"}   # json has no sets, these are saved as sorted lists

ORIGINAL = {
    "courses": COURSE_CATALOG,
    "majors": MAJORS,
    "summaries": SUMMARIES,
    "lists": {
        "apCourses": AP_COURSES,
        "coreCourses": CORE_COURSES,
        "languages": variables.language_opts,
        "alternatingPairs": variables.double_alternates,
        "alternatesWithGym": variables.alternates_with_gym,
        "colors": COLORS,
    },
}


def convert() -> dict:
    # a field missing from FIELDS is a KeyError here, not a silent drop
    courses = {
        name: {FIELDS[key]: sorted(value) if key in SETS else value for key, value in course.items()}
        for name, course in COURSE_CATALOG.items()
    }
    return {**ORIGINAL, "courses": courses, "lists": {**ORIGINAL["lists"], "coreCourses": sorted(CORE_COURSES)}}


def restore(files: dict) -> dict:
    # json back to what python had
    python_name = {new: old for old, new in FIELDS.items()}
    courses = {
        name: {python_name[key]: set(value) if python_name[key] in SETS else value for key, value in course.items()}
        for name, course in files["courses"].items()
    }
    lists = files["lists"]
    lists = {**lists, "coreCourses": set(lists["coreCourses"]), "alternatingPairs": [tuple(p) for p in lists["alternatingPairs"]]}
    return {**files, "courses": courses, "lists": lists}


def in_order(value):
    # == ignores dict order, this doesn't
    if isinstance(value, dict):
        return [(key, in_order(item)) for key, item in value.items()]
    return value


def main():
    paths = {name: HERE / "data" / f"{name}.json" for name in ORIGINAL}
    if "--check" not in sys.argv:
        for name, value in convert().items():
            paths[name].write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    saved = restore({name: json.loads(path.read_text(encoding="utf-8")) for name, path in paths.items()})
    lost = [name for name in ORIGINAL if in_order(saved[name]) != in_order(ORIGINAL[name])]
    if lost:
        sys.exit(f"doesn't match data/courses: {', '.join(lost)}")
    print(f"matches data/courses: {len(COURSE_CATALOG)} courses, {len(MAJORS)} majors, {len(SUMMARIES)} summaries")


if __name__ == "__main__":
    main()
