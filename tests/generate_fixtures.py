"""Runs the real PlannerState through about 500 plans and saves what it does.

    venv/bin/python tests/generate_fixtures.py

Only rerun this when you changed a rule on purpose, then read the diff.
"""
import copy
import json
import re
import sys
from pathlib import Path
from types import FunctionType

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from reflex.state import State

from bthsplanner.backend import DropdownOptions, PlannerState
from bthsplanner.components import cards
from bthsplanner.pages.plan.freshman import freshman_column
from bthsplanner.pages.plan.junior import junior_column
from bthsplanner.pages.plan.senior import senior_column
from bthsplanner.pages.plan.sophomore import sophomore_column
from data.courses import MAJORS

FIXTURE_PATH = ROOT / "tests" / "fixtures" / "plans.json"
YEARS = ["Freshman", "Sophomore", "Junior", "Senior"]
CREDITS = ["Algebra I", "Geometry", "US History", "Biology/Living Environment", "Language"]


# ---------- reading the page ----------
# which dropdowns show up is decided by rx.cond in pages/plan/*.py. instead of copying
# those conditions here, run the real column functions with a fake rx and live values

class Flag(int):
    # a bool where ~ & | work like they do on reflex vars
    def __invert__(self): return Flag(not self)
    def __and__(self, other): return Flag(bool(self) and bool(other))
    def __or__(self, other): return Flag(bool(self) or bool(other))
    __rand__, __ror__ = __and__, __or__


class Text(str):
    def __eq__(self, other): return Flag(str.__eq__(self, other))
    def __ne__(self, other): return Flag(str.__ne__(self, other))
    __hash__ = str.__hash__


class Group(set):
    def contains(self, item): return Flag(item in self)
    def length(self): return len(self)


class Handler(str):
    # PlannerState.toggle_x("a") on the page turns into ["toggle_x", "a"]
    def __call__(self, *args): return [str(self), *map(str, args)]


class LiveVars:
    # stands in for the PlannerState / DropdownOptions classes the pages use
    def __init__(self, state):
        self._state = state

    def __getattr__(self, name):
        if name in PlannerState.event_handlers:
            return Handler(name)
        value = getattr(self._state, name)
        if isinstance(value, bool):
            return Flag(value)
        if isinstance(value, str):
            return Text(value)
        if isinstance(value, set):
            return Group(value)
        return value


class FakeRx:
    @staticmethod
    def cond(test, yes, no=None): return yes if test else no

    @staticmethod
    def foreach(items, render): return [render(i) for i in items]

    def __getattr__(self, name):
        # vstack, fragment, tooltip... all just hold their children
        return lambda *children, **props: list(children)


def _course_card(label, name): return {"card": "course", "label": label, "value": str(name)}
def _elective_card(name, year): return {"card": "elective", "label": "Elective", "value": str(name)}

def _dropdown_card(label, options, value, on_change):
    return {"card": "dropdown", "label": label, "value": str(value), "options": list(options), "handler": str(on_change)}

def _toggle_card(body, selected, on_toggle, disabled=False, **_):
    toggle = on_toggle if isinstance(on_toggle, list) else [str(on_toggle)]
    return {**body, "on": bool(selected), "toggle": toggle, "locked": bool(disabled)}

def _toggle_dropdown_card(label, options, value, on_change, **toggle):
    return _toggle_card(_dropdown_card(label, options, value, on_change), **toggle)


def _rebuild(fn, fakes):
    # same code, different globals. the real module isn't touched
    return FunctionType(fn.__code__, {**fn.__globals__, **fakes}, fn.__name__, fn.__defaults__, fn.__closure__)


def _flatten(node):
    if isinstance(node, dict):
        yield node
    elif isinstance(node, (list, tuple)):
        for child in node:
            yield from _flatten(child)


# ---------- driving the planner ----------

class Planner:
    def __init__(self):
        root = self._root = State(_reflex_internal_init=True)
        self.state = root.get_substate(PlannerState.get_full_name().split("."))
        # child of PlannerState, so it can read everything
        self.options = root.get_substate(DropdownOptions.get_full_name().split("."))
        self._start = self.save()

        live = LiveVars(self.options)
        fakes = {
            "rx": FakeRx(), "PlannerState": live, "DropdownOptions": live,
            "course_card": _course_card, "elective_card": _elective_card,
            "dropdown_card": _dropdown_card, "toggle_card": _toggle_card,
            "toggle_dropdown_card": _toggle_dropdown_card,
            "render_major_course": lambda name: _course_card("Major", name),
            "year_stats": lambda *_: None, "open_slot": lambda *_: None,
        }
        fakes["physics_toggle_args"] = _rebuild(cards.physics_toggle_args, fakes)
        fakes["senior_physics_cards"] = _rebuild(cards.senior_physics_cards, fakes)
        columns = [freshman_column, sophomore_column, junior_column, senior_column]
        self._columns = {y: _rebuild(c, fakes) for y, c in zip(YEARS, columns)}

    def save(self) -> dict:
        s = self.state
        saved = dict(s._export_progress_dict(), pre_language=s.pre_language, _undo_snapshot=s._undo_snapshot)
        return copy.deepcopy(saved)

    def load(self, saved: dict):
        for name, value in copy.deepcopy(saved).items():
            if getattr(self.state, name) != value:
                setattr(self.state, name, value)
        self._root._clean()

    def reset(self):
        self.load(self._start)

    def do(self, action: list) -> dict | None:
        # action is [handler name, *args], returns the toast it popped up
        name, *args = action
        toast = read_toast(getattr(self.state, name)(*args))
        self._root._clean()   # reflex does this after every event too
        return toast

    def cards(self) -> dict[str, list[dict]]:
        return {year: list(_flatten(column())) for year, column in self._columns.items()}

    def moves(self, handler: str) -> list[list]:
        # every pick the page offers right now for one handler, minus the current one
        found = []
        for year_cards in self.cards().values():
            for c in year_cards:
                if c.get("handler") == handler:
                    found += [[handler, o] for o in c["options"] if o != c["value"]]
                if c.get("toggle", [""])[0] == handler and not c["locked"]:
                    found.append(c["toggle"])
        return found

    def credits(self) -> list[str]:
        return [c for c in CREDITS if self.state.pre_credits.get(c)]

    def sidebar(self) -> dict:
        return {"major": self.state.major, "language": self.state.pre_language, "credits": self.credits()}

    def years(self) -> list[dict]:
        # what each year column shows, freshman to senior
        s = self.state
        result = []
        for year, year_cards in self.cards().items():
            dropdowns = []
            for c in year_cards:
                if c["card"] == "dropdown":
                    d = {"handler": c["handler"], "value": c["value"], "options": c["options"]}
                    if "on" in c:
                        d["on"] = c["on"]   # has a +/x button, false means faded out
                    dropdowns.append(d)
            result.append({
                "year": year,
                "courses": sorted(s._courses_for_year(year)),
                "periods": getattr(s, f"{year.lower()}_periods"),
                "ap_count": getattr(s, f"{year.lower()}_ap_count"),
                "dropdowns": dropdowns,
            })
        return result


def read_toast(event) -> dict | None:
    # handlers return a toast event, the text is inside its js
    if event is None:
        return None
    js = "".join(str(value) for _, value in event.args)
    match = re.search(r'\["(error|info|success)"\]\(("(?:[^"\\]|\\.)*")', js)
    if not match:
        raise ValueError(f"not a toast: {js[:200]}")
    return {"kind": match[1], "message": json.loads(match[2]), "undo": "undo_last" in js}


# ---------- picking what to run ----------

HISTORY = ["change_j_his", "change_sn_his", "change_sn_gov"]
MATH = ["change_j_math", "change_sn_math", "toggle_sn_math"]
PHYSICS = ["change_f_sci", "change_j_phys", "toggle_senior_physics", "change_sn_phys_c"]


def walk(planner: Planner, handlers: list[str], path=()):
    # try every option of the first handler, and from each of those every option of the next...
    if not handlers:
        return
    here = planner.save()
    yield from walk(planner, handlers[1:], path)
    for action in planner.moves(handlers[0]):
        planner.load(here)
        toast = planner.do(action)
        yield [*path, action]
        if not (toast and toast["kind"] == "error"):
            yield from walk(planner, handlers[1:], (*path, action))
    planner.load(here)


UNDO = ["undo_last"]

def major(name): return ["change_major", name]
def credit(name, on=True): return ["toggle_pre_credit", name, on]
def add(name, year): return ["add_course", name, year]
def remove(name, year): return ["delete_course", name, year]

BIO, GEO, USH, LANG = "Biology/Living Environment", "Geometry", "US History", "Language"

SEQUENCES = {
    # blocked by a limit
    "blocked: 4th junior ap": [
        ["change_j_eng", "AP English Language & Composition"], ["change_j_his", "AP US History"],
        ["change_j_math", "AP Calculus AB"]],
    "blocked: 4th senior ap": [
        major("Social Science Research"), ["change_sn_eng", "AP English Literature & Composition"],
        ["change_sn_his", "AP US Government"], ["change_sn_his", "AP Macroeconomics with Government"]],
    "blocked: over 10 periods": [
        major("Electrical Engineering"), ["change_j_math", "AP Calculus AB"], ["change_j_math", "AP Calculus BC"],
        add("Studio Art", "Junior"), add("Band", "Junior"), add("Band", "Senior"), add("Chorus", "Senior")],
    "blocked: freshman year full": [add("Band", "Freshman"), add("Chorus", "Freshman"), add("Orchestra", "Freshman")],
    "blocked: turning senior math back on": [
        credit(GEO), ["toggle_sn_math"], add("Band", "Senior"), add("Chorus", "Senior"), ["toggle_sn_math"]],
    "blocked: ap physics c doubles for physics majors": [
        major("Physics"), ["toggle_senior_physics", "AP Physics II"],
        ["change_sn_phys_c", "AP Physics C: Mechanics"], ["toggle_senior_physics", "AP Physics II"],
        ["change_sn_phys_c", "AP Physics C: Electricity & Magnetism"]],
    "blocked: no senior math fits": [
        major("Social Science Research"), ["change_j_math", "AP Calculus BC"],
        ["change_sn_eng", "AP English Literature & Composition"], ["change_sn_his", "AP US Government"],
        ["change_j_math", "Pre-Calculus"]],
    "blocked change keeps no undo": [
        ["change_so_eng", "AP Capstone Seminar"], add("Band", "Senior"), add("Chorus", "Senior"), UNDO],

    # one pick changing another, then undo
    "geometry credit moves math, undo": [credit(GEO), UNDO, credit(GEO), credit(GEO, False), UNDO],
    "geometry credit falls back to calc ab": [
        major("Architectural Engineering"), add("Studio Art", "Junior"), credit(GEO), UNDO],
    "us history credit moves history, undo": [credit(USH), UNDO, credit(USH), credit(USH, False)],
    "seminar gives research, undo": [
        ["change_so_eng", "AP Capstone Seminar"], UNDO, ["change_so_eng", "AP Capstone Seminar"],
        ["change_so_eng", "English 10"], UNDO],
    "junior math moves senior math, undo": [
        ["change_j_math", "AP Calculus BC"], UNDO, ["change_j_math", "AP Calculus AB"],
        ["change_sn_math", "Linear Algebra"], ["change_j_math", "Pre-Calculus"], UNDO],
    "biology credit and ap bio swap the major course": [
        major("Biological Sciences"), credit(BIO), ["change_f_sci", "AP Biology"], credit(BIO, False), UNDO],
    "freshman ap bio removes the elective": [
        major("Finance"), credit(BIO), add("AP Biology", "Junior"), ["change_f_sci", "AP Biology"], UNDO],
    "senior free period moves econ to junior year": [
        credit(USH), ["change_j_his", "AP US History"], ["change_sn_his", "None (free period, econ junior year)"], UNDO],
    "finance gov moves between years": [
        major("Finance"), credit(USH), ["change_j_his", "AP US History"], ["change_j_his", "Participation in Government"],
        ["change_j_his", "None (free period, gov senior year)"],
        ["change_sn_his", "None (free period, gov junior year)"], UNDO],
    "law and society econ moves between years": [
        major("Law & Society"), credit(USH), ["change_j_his", "None (free period, econ senior year)"],
        ["change_sn_his", "None (free period, econ junior year)"], UNDO],
    "ap macro elective after junior econ": [
        major("Computer Engineering"), credit(USH), ["change_j_his", "AP US History"], ["change_sn_his", "AP US Government"],
        ["change_sn_his", "None (free period, econ junior year)"], add("AP Macroeconomics with Government", "Senior"), UNDO],
    "elective moved earlier drops the later one": [
        major("Computer Engineering"), add("Studio Art", "Senior"), add("Studio Art", "Junior"), UNDO],
    "ap physics 1 as an elective replaces regents physics": [
        major("Finance"), credit(GEO), add("AP Physics I", "Senior"), add("Band", "Junior"),
        remove("AP Physics I", "Senior")],
    "economics senior year opens the gov dropdown": [
        major("Chemistry"), credit(USH), ["change_j_his", "AP US History"],
        ["change_j_his", "None (free period, econ senior year)"], ["change_sn_gov", "AP US Government"],
        ["change_sn_his", "None (free period, econ junior year)"], UNDO],
    "algebra credit with freshman ap bio": [credit(BIO), ["change_f_sci", "AP Biology"], credit("Algebra I"), UNDO],
    "leaving seminar with another senior english": [
        ["change_so_eng", "AP Capstone Seminar"], ["change_sn_eng", "AP English Literature & Composition"],
        ["change_so_eng", "English 10"], UNDO],
    "applied math with calc ab junior year": [
        major("Applied Mathematics"), ["change_j_eng", "AP English Language & Composition"],
        add("Band", "Junior"), credit(GEO), UNDO],
    "calc ab junior year then switch to applied math": [
        major("Chemistry"), credit(GEO), ["change_j_math", "AP Calculus AB"], major("Applied Mathematics")],
    "finance with a senior gov ap and junior gov": [
        major("Finance"), credit(USH), ["change_j_his", "AP US History"],
        ["change_sn_his", "AP US Government"], ["change_j_his", "Participation in Government"]],
    "senior math elective picked as the math class": [
        credit(GEO), major("Media Communications"), add("Linear Algebra", "Senior"),
        ["change_sn_math", "Linear Algebra"], UNDO],

    # changes that skip the shared ending in _finish
    "undo after switching major": [
        ["change_so_eng", "AP Capstone Seminar"], major("Finance"), UNDO],
    "undo after removing an elective": [
        add("Weston Research", "Junior"), ["change_so_eng", "AP Capstone Seminar"], remove("Weston Research", "Junior"), UNDO],
    "undo after switching language": [credit(GEO), ["change_pre_language", "French I"], UNDO],
    "undo twice": [credit(GEO), UNDO, UNDO],
    "switching major after picking aps": [
        major("Finance"), credit(GEO), major("Electrical Engineering"), ["change_so_hist", "AP World History"]],
    "switching major keeps capstone": [["change_so_eng", "AP Capstone Seminar"], major("Finance")],
    "language credit then switch language": [
        credit(LANG), ["change_pre_language", "French I"], credit(LANG, False), ["change_pre_language", "Chinese I"]],
    "senior math off then switch to applied math": [credit(GEO), ["toggle_sn_math"], major("Applied Mathematics")],
    "senior math off, same course as an elective, back on": [
        major("Finance"), credit(GEO), ["toggle_sn_math"], add("Multivariable Calculus", "Senior"), ["toggle_sn_math"]],
    "switching to the language already an elective": [
        major("Finance"), add("Chinese I", "Senior"), ["change_pre_language", "Chinese I"]],
    "switching language with a language elective": [
        credit(LANG), major("Finance"), add("Advanced Spanish", "Junior"), ["change_pre_language", "French I"]],
}


# every credit alone, then a few combos
CREDIT_SETS = [[c] for c in CREDITS] + [[GEO, USH], [BIO, LANG], CREDITS]

# where the history, math and physics paths start. one major for each set of rules
NORMAL, OWN_GOV, OWN_ECON, OWN_BOTH = "Chemistry", "Law & Society", "Finance", "LIU Pharmacy"
PATHS = [
    (m, credits, ["change_j_his", *HISTORY] if m == NORMAL and credits else HISTORY)
    # junior history twice for the normal one because the route matters: econ senior year picked
    # from ap us history gives different senior dropdowns than picking it from gov
    for m in (NORMAL, OWN_GOV, OWN_ECON, OWN_BOTH) for credits in ([], [USH])
] + [
    (m, credits, MATH) for m in (NORMAL, "Applied Mathematics", OWN_BOTH) for credits in ([], [GEO])
] + [
    # finance picks its junior science, aerospace has ap physics built in, bio swaps ap bio out
    (m, credits, PHYSICS) for m in ("Finance", "Aerospace Engineering", "Biological Sciences", "Physics")
    for credits in ([], [BIO])
]


def all_cases() -> list[tuple[str, list[list]]]:
    # (name, actions) for everything that goes in the json
    cases = []
    for name in MAJORS:
        cases.append((f"{name}: defaults", [major(name)]))
        for credits in CREDIT_SETS:
            cases.append((f"{name}: {' + '.join(credits)}", [major(name), *map(credit, credits)]))

    for name, credits, handlers in PATHS:
        planner = Planner()
        setup = [major(name), *map(credit, credits)]
        for action in setup:
            planner.do(action)
        # picking junior history twice also gives every one-pick path again, skip those
        paths = {json.dumps(path): path for path in walk(planner, handlers)}
        for path in paths.values():
            picks = " > ".join(": ".join(a).removeprefix("change_") for a in path)
            cases.append((f"{name}: {' + '.join(credits) or 'no credits'}, then {picks}", [*setup, *path]))

    return cases + list(SEQUENCES.items())


# ---------- running it ----------

def run_case(name: str, actions: list[list]) -> dict:
    # the tests call this too, with the actions saved in the json
    planner = Planner()
    steps = []
    for number, action in enumerate(actions, 1):
        step = {"action": action, "toast": planner.do(action)}
        # sequences save the plan after every step, the rest only at the end
        if name in SEQUENCES or number == len(actions):
            step |= {"sidebar": planner.sidebar(), "years": planner.years()}
        steps.append(step)
    return {"name": name, "steps": steps}


def main():
    cases = all_cases()
    names = [name for name, _ in cases]
    assert len(names) == len(set(names)), "two cases have the same name"
    # one case per line
    lines = [json.dumps(run_case(*case), ensure_ascii=False, separators=(",", ":")) for case in cases]
    FIXTURE_PATH.parent.mkdir(exist_ok=True)
    FIXTURE_PATH.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")
    print(f"{len(cases)} cases, {len(SEQUENCES)} of them sequences")


if __name__ == "__main__":
    main()
