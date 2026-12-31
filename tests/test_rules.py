"""Replays every case in fixtures/plans.json and checks PlannerState still does the same thing.

    venv/bin/python -m pytest tests

These say what the planner does now, not what it should do. If one fails and you meant to
change that rule, rerun generate_fixtures.py and read the diff.
"""
import itertools
import json

import pytest

from data.courses import MAJORS
from generate_fixtures import CREDITS, FIXTURE_PATH, SEQUENCES, run_case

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
