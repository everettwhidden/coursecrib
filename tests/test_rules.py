"""Replays every case in fixtures/plans.json and checks PlannerState still does the same thing.

    venv/bin/python -m pytest tests

These say what the planner does now, not what it should do. If one fails and you meant to
change that rule, rerun generate_fixtures.py and read the diff.
"""
import itertools
import json

import pytest

from data.courses import MAJORS
from generate_fixtures import (
    BIO, CREDITS, FIXTURE_PATH, GEO, SEQUENCES, USH, Planner, add, credit, major, remove, run_case,
)

CASES = {c["name"]: c["steps"] for c in json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))}


def differences(saved, live):
    # only the parts that changed, so a failure is short enough to read
    found = []
    for key in ("toast", "sidebar"):
        if saved.get(key) != live.get(key):
            found.append(f"{key}:\n    saved {saved.get(key)}\n    now   {live.get(key)}")
    for old, new in zip(saved.get("years", []), live.get("years", []), strict=True):
        for key in old:
            if old[key] != new[key]:
                found.append(f"{old['year']} {key}:\n    saved {old[key]}\n    now   {new[key]}")
    return found


@pytest.mark.parametrize("name", CASES)
def test_case(name):
    saved = CASES[name]
    live = run_case(name, [s["action"] for s in saved])["steps"]
    for number, (old, new) in enumerate(zip(saved, live, strict=True), 1):
        found = differences(old, new)
        assert not found, f"step {number}, {old['action']}\n" + "\n".join(found)


# ---------- is the fixture itself complete ----------

def test_every_major_has_defaults_and_each_credit():
    for major in MAJORS:
        assert f"{major}: defaults" in CASES
        for credit in CREDITS:
            assert f"{major}: {credit}" in CASES


@pytest.mark.parametrize("handler", [
    "change_j_his", "change_sn_his", "change_sn_gov", "change_j_math", "change_sn_math",
    "change_f_sci", "change_j_phys", "change_sn_phys_c",
])
def test_every_offered_option_is_covered(handler):
    steps = [s for steps in CASES.values() for s in steps]
    dropdowns = [d for s in steps for y in s.get("years", []) for d in y["dropdowns"] if d["handler"] == handler]
    offered = {option for d in dropdowns for option in d["options"]}
    covered = {d["value"] for d in dropdowns} | {s["action"][1] for s in steps if s["action"][0] == handler}
    assert offered and offered <= covered


def test_sequences_hit_blocks_knock_ons_and_undo():
    steps = [s for name in SEQUENCES for s in CASES[name]]
    messages = [s["toast"]["message"] for s in steps if s["toast"]]
    for text in ("Over 10 periods", "Too many APs", "No senior math fits", "changed to", "Removed "):
        assert any(text in m for m in messages), f"no toast says {text!r}"
    assert any(s["action"] == ["undo_last"] for s in steps)


def test_blocked_changes_leave_the_plan_alone():
    for name in SEQUENCES:
        for before, after in itertools.pairwise(CASES[name]):
            if after["toast"] and after["toast"]["kind"] == "error":
                assert (after["years"], after["sidebar"]) == (before["years"], before["sidebar"]), (name, after["action"])


def test_undo_right_after_a_change_puts_the_plan_back():
    for name in SEQUENCES:
        steps = CASES[name]
        for before, change, undo in zip(steps, steps[1:], steps[2:]):
            if undo["action"] == ["undo_last"] and change["toast"] and change["toast"]["undo"]:
                assert (undo["years"], undo["sidebar"]) == (before["years"], before["sidebar"]), (name, change["action"])


# ---------- what the planner should do ----------
# unlike the saved cases, these say what's right

def plan_after(*actions):
    planner = Planner()
    toasts = [planner.do(action) for action in actions]
    return planner, toasts


def in_year(planner, name):
    year = next(y for y in planner.years() if y["year"] == name)
    return year["courses"], {d["handler"]: d for d in year["dropdowns"]}


GOV = {"Participation in Government", "AP US Government", "AP Comparative Government"}


@pytest.mark.parametrize("name", ["Finance", "Chemistry"])
@pytest.mark.parametrize("senior_pick", ["Participation in Government", "AP US Government"])
def test_junior_gov_is_not_repeated_senior_year(name, senior_pick):
    planner, _ = plan_after(
        major(name), credit(USH), ["change_j_his", "AP US History"],
        ["change_sn_his", senior_pick], ["change_j_his", "Participation in Government"],
    )
    courses, dropdowns = in_year(planner, "Senior")
    assert not GOV & set(courses)
    assert "change_sn_his" not in dropdowns


US_HISTORY = {"AP US History", "Regents US History", "AP African American Studies"}


@pytest.mark.parametrize("name", MAJORS)
def test_junior_history_without_the_credit_is_only_us_history(name):
    _, dropdowns = in_year(plan_after(major(name))[0], "Junior")
    assert set(dropdowns["change_j_his"]["options"]) == US_HISTORY


@pytest.mark.parametrize("name, extra", [
    ("Chemistry", {"Participation in Government", "None (free period, econ senior year)"}),
    ("Finance", {"Participation in Government", "None (free period, gov senior year)"}),
    ("Law & Society", {"Economics", "None (free period, econ senior year)"}),
])
def test_junior_history_with_the_credit_opens_gov_and_econ(name, extra):
    _, dropdowns = in_year(plan_after(major(name), credit(USH))[0], "Junior")
    assert set(dropdowns["change_j_his"]["options"]) == {"AP US History", "AP African American Studies"} | extra


FULL_JUNIOR_YEAR = [
    # ap physics senior year means no regents physics junior year, and band takes that spot
    major("Finance"), credit(GEO), add("AP Physics I", "Senior"), add("Band", "Junior"),
]


def test_deleting_an_elective_cant_push_a_year_over_the_limit():
    planner, toasts = plan_after(*FULL_JUNIOR_YEAR, remove("AP Physics I", "Senior"))
    assert toasts[-1]["kind"] == "error"
    for part in ("AP Physics I", "Regents Physics", "Over 10 periods junior year"):
        assert part in toasts[-1]["message"]
    assert "AP Physics I" in in_year(planner, "Senior")[0]
    assert all(y["periods"] <= 10 for y in planner.years())


def test_course_page_doesnt_say_removed_when_the_delete_is_blocked():
    planner, _ = plan_after(*FULL_JUNIOR_YEAR)
    planner.state.course_page = {"name": "AP Physics I"}
    assert planner.do(["remove_course_from_year", "Senior"])["kind"] == "error"


def test_deleting_an_elective_still_works():
    planner, toasts = plan_after(major("Finance"), add("Band", "Junior"), remove("Band", "Junior"))
    assert toasts[-1] is None
    assert "Band" not in in_year(planner, "Junior")[0]


ECON_JUNIOR_YEAR = [
    major("Computer Engineering"), credit(USH), ["change_j_his", "AP US History"],
    ["change_sn_his", "None (free period, econ junior year)"],
]


@pytest.mark.parametrize("setup", [ECON_JUNIOR_YEAR, [major("Law & Society"), credit(USH)]])
def test_elective_cant_repeat_econ_or_gov_from_your_own_picks(setup):
    before, _ = plan_after(*setup)
    after, toasts = plan_after(*setup, add("AP Macroeconomics with Government", "Senior"))
    assert toasts[-1]["kind"] == "error"
    assert "Economics already covers econ" in toasts[-1]["message"]
    assert after.years() == before.years()


def test_gov_from_the_major_doesnt_block_a_gov_elective():
    planner, toasts = plan_after(major("Law & Society"), add("AP US Government", "Senior"))
    assert toasts[-1] is None
    assert "AP US Government" in in_year(planner, "Senior")[0]
    assert planner.state.j_his == "Regents US History"


@pytest.mark.parametrize("actions, expected", [
    # calc bc doesn't fit junior year, so the geometry credit gives ab
    ([major("Applied Mathematics"), ["change_j_eng", "AP English Language & Composition"], add("Band", "Junior"),
      credit(GEO)], "AP Calculus BC"),
    # calc ab carried over from another major
    ([major("Chemistry"), credit(GEO), ["change_j_math", "AP Calculus AB"], major("Applied Mathematics")], "AP Calculus BC"),
    ([major("Applied Mathematics"), credit(GEO)], "Multivariable Calculus"),
    ([major("Applied Mathematics")], "AP Calculus BC"),
])
def test_applied_math_senior_card_matches_what_counts(actions, expected):
    planner, _ = plan_after(*actions)
    shown = {c["value"] for c in planner.cards()["Senior"]}
    counted = set(in_year(planner, "Senior")[0])
    calcs = {"AP Calculus BC", "Multivariable Calculus"}
    assert shown & calcs == counted & calcs == {expected}


@pytest.mark.parametrize("name", ["Applied Mathematics", "LIU Pharmacy", "Finance"])
def test_switching_major_turns_senior_math_back_on(name):
    # applied math and liu have no +/x button, so off would be stuck off
    planner, _ = plan_after(credit(GEO), ["toggle_sn_math"], major(name))
    assert "Multivariable Calculus" in in_year(planner, "Senior")[0]


def test_switching_language_drops_the_repeated_elective_and_can_be_undone():
    planner, toasts = plan_after(major("Finance"), add("Chinese I", "Senior"), ["change_pre_language", "Chinese I"])
    assert "Chinese I" not in in_year(planner, "Senior")[0]
    assert toasts[-1] == {"kind": "info", "message": "Removed Chinese I from senior year", "undo": True}

    planner.do(["undo_last"])
    assert planner.sidebar()["language"] == "Spanish I"
    assert "Spanish I" in in_year(planner, "Freshman")[0]
    assert "Chinese I" in in_year(planner, "Senior")[0]


def test_old_undo_cant_split_the_language_from_the_plan():
    planner, _ = plan_after(credit(GEO), ["change_pre_language", "French I"], ["undo_last"])
    assert planner.sidebar()["language"] in in_year(planner, "Freshman")[0]


@pytest.mark.parametrize("setup, change", [
    ([], major("Finance")),
    ([add("Weston Research", "Junior")], remove("Weston Research", "Junior")),
])
def test_old_undo_is_gone_after_a_major_change_or_delete(setup, change):
    # seminar offers an undo, then something else changes before it's clicked
    planner, toasts = plan_after(*setup, ["change_so_eng", "AP Capstone Seminar"], change)
    assert toasts[-2]["undo"]
    before = planner.years(), planner.sidebar()
    planner.do(["undo_last"])
    assert (planner.years(), planner.sidebar()) == before


@pytest.mark.parametrize("on", [True, False])
def test_algebra_credit_leaves_freshman_science_alone(on):
    planner, toasts = plan_after(
        credit(BIO), credit("Algebra I", not on), ["change_f_sci", "AP Biology"], credit("Algebra I", on))
    assert "AP Biology" in in_year(planner, "Freshman")[0]
    assert toasts[-1] is None


@pytest.mark.parametrize("senior_english, after", [
    ("AP English Literature & Composition", "AP English Literature & Composition"),
    ("Drama", "Drama"),
    ("AP Capstone Research", "Creative Writing"),
])
def test_leaving_seminar_only_resets_research(senior_english, after):
    planner, _ = plan_after(
        ["change_so_eng", "AP Capstone Seminar"], ["change_sn_eng", senior_english], ["change_so_eng", "English 10"])
    assert in_year(planner, "Senior")[1]["change_sn_eng"]["value"] == after


@pytest.mark.parametrize("name", CASES)
def test_selected_value_is_always_an_option(name):
    # otherwise the dropdown shows up blank
    for number, step in enumerate(CASES[name], 1):
        for year in step.get("years", []):
            for d in year["dropdowns"]:
                assert d["value"] in d["options"], f"step {number}, {year['year']} {d['handler']}"


def test_switching_language_drops_the_old_languages_electives():
    planner, toasts = plan_after(
        major("Finance"), credit("Language"), add("Advanced Spanish", "Junior"),
        add("AP Spanish Language & Culture", "Senior"), add("Band", "Junior"), ["change_pre_language", "French I"])
    assert toasts[2:5] == [None, None, None]   # all three fit
    assert "Advanced Spanish" not in in_year(planner, "Junior")[0]
    assert "AP Spanish Language & Culture" not in in_year(planner, "Senior")[0]
    assert "Band" in in_year(planner, "Junior")[0]
    assert toasts[-1]["undo"]
    assert "Removed Advanced Spanish from junior year" in toasts[-1]["message"]

    planner.do(["undo_last"])
    assert "Advanced Spanish" in in_year(planner, "Junior")[0]
    assert "AP Spanish Language & Culture" in in_year(planner, "Senior")[0]


@pytest.mark.parametrize("setup", [ECON_JUNIOR_YEAR, [major("Law & Society"), credit(USH)], [major("Chemistry")]])
def test_ap_macro_with_gov_isnt_in_the_add_panel(setup):
    # it's a senior history pick, as an elective it would always repeat econ
    planner, _ = plan_after(*setup)
    names = {c["name"] for c in planner.state._search_year("Senior", "")}
    assert "Studio Art" in names
    assert "AP Macroeconomics with Government" not in names
