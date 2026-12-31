import reflex as rx

from data.courses import double_alternates

from ..helpers import build_partner_map, next_lang_level

from ..constants import AP_LOTES, SN_MATH_AFTER, FIELD_LABELS, ELECTIVE_YEARS


def _toast_error(msg: str):
    return rx.toast.error(msg, class_name="link-toast", duration=2500)

def _toast_info(msg: str):
    return rx.toast.info(msg, class_name="link-toast", duration=2500)

def _toast_undo(msg: str, on_undo):
    return rx.toast.info(
        msg,
        class_name="link-toast",
        duration=8000,
        close_button=True,
        action={"label": "Undo", "on_click": on_undo},
    )

class ChoicesMixin(rx.State, mixin=True):
    # the student's picks: major, every dropdown, electives, and the handlers that change them.

    pre_credits: dict[str, bool] = {
        "Algebra I": False,
        "Geometry": False,
        "US History" : False,
        "Biology/Living Environment" : False,
    }

    partner_map: dict[str, str] = build_partner_map(double_alternates)
    _undo_snapshot: dict = {}

    def toggle_pre_credit(self, credit: str, checked: bool):
        snapshot = self._export_progress_dict()
        self.pre_credits[credit] = checked
        note = None
        if credit == "Geometry":
            if checked:
                # bc if junior year has room for its 2 periods, otherwise ab
                self.j_math = "AP Calculus BC"
                if self._year_problem("Junior"):
                    self.j_math = "AP Calculus AB"
                    note = "Junior math set to AP Calc AB, BC doesn't fit"
            else:
                self.j_math = "Pre-Calculus"
            self._pick_sn_math()

        if credit == "US History":
            self.j_his = self._default_j_his()
            self.sn_his = self._default_sn_his()

        if credit == "Language":
            if checked:
                self.f_lang = next_lang_level(self.pre_language)
            else:
                self.f_lang = self.pre_language
            
        
        if credit == "Biology/Living Environment":
            self.sync_f_sci()
        
        return self._finish(snapshot, note=note)
        
    pre_language: str = "Spanish I"

    def change_pre_language(self, val: str):
        snapshot = self._export_progress_dict()
        self.pre_language = val
        if self.pre_credits.get("Language", False):
            self.f_lang = next_lang_level(val)
        else:
            self.f_lang = val
        # ap spanish and advanced spanish don't make sense for a french student
        for year in ("Junior", "Senior"):
            for course in list(self._electives_for(year)):
                if course in AP_LOTES and self.language_base not in course:
                    self._electives_for(year).remove(course)
        return self._finish(snapshot, "f_lang")

    def sync_f_sci(self):
        has_bio = self.pre_credits.get("Biology/Living Environment", False)
        
        if not has_bio:
            self.f_sci = "Regents Biology"
        else:
            self.f_sci = "Regents Physics"

    def _default_j_his(self) -> str:
        # what junior history should default to, based on the US History credit
        if not self.pre_credits.get("US History", False):
            return "Regents US History"
        if self.has_gov_conflict:
            # gov is covered by the major (law & society), so just econ
            return "Economics"
        return "Participation in Government"

    
    def _default_sn_his(self) -> str:
        # gov already covered (law & society, ap gov), so econ is the senior pick
        if self.has_gov_conflict or self.chose_government_jr:
            return "Economics"
        return "Participation in Government"

    def _default_f_sci(self) -> str:
        if not self.pre_credits.get("Biology/Living Environment", False):
            return "Regents Biology"
        else:
            return self.f_sci

    #initial courses and majors; one that can change, so not hardcoded ones 
    major: str = "Aerospace Engineering"
    f_sci: str = "Regents Biology"
    f_lang: str = "Spanish I"
    so_eng: str = "English 10"
    so_hist: str = "AP European History"
    j_eng: str = "English 11"
    j_his: str = "Regents US History"
    j_phys: str = "Regents Physics"
    j_math: str = "Pre-Calculus"
    sn_math: str = "AP Calculus BC"
    sn_math_active: bool = True
    sn_eng: str = "Creative Writing"
    sn_his: str = "Participation in Government"
    sn_ec: str = "Economics"
    sn_gov: str = "Participation in Government"

    # elective tracking lists 
    freshman_electives: list[str] = []

    sophomore_electives: list[str] = []

    junior_electives: list[str] = []   

    senior_electives: list[str] = []   

    # import/export data functions

    def _export_progress_dict(self) -> dict:
        return {
            "major": self.major,
            "f_sci": self.f_sci,  "f_lang": self.f_lang, "pre_language": self.pre_language,
            "so_eng": self.so_eng, "so_hist": self.so_hist,
            "j_eng": self.j_eng, "j_his": self.j_his, "j_phys": self.j_phys, "j_math": self.j_math,
            "sn_eng": self.sn_eng, "sn_his": self.sn_his, "sn_ec": self.sn_ec, "sn_gov": self.sn_gov, "sn_math": self.sn_math,
            "freshman_electives": list(self.freshman_electives),
            "sophomore_electives": list(self.sophomore_electives),
            "junior_electives": list(self.junior_electives),
            "senior_electives": list(self.senior_electives),
            "pre_credits" : dict(self.pre_credits),
            "sn_math_active" : self.sn_math_active,
            "selected_senior_physics": set(self.selected_senior_physics),
            "sn_phys_c": self.sn_phys_c
        }

    def _import_progress_dict(self, data: dict):
        self.major = data.get("major", self.major)
        self.f_sci = data.get("f_sci", self.f_sci)
        self.f_lang = data.get("f_lang", self.f_lang)
        self.pre_language = data.get("pre_language", self.pre_language)
        self.so_eng = data.get("so_eng", self.so_eng)
        self.so_hist = data.get("so_hist", self.so_hist)
        self.j_eng = data.get("j_eng", self.j_eng)
        self.j_his = data.get("j_his", self.j_his)
        self.j_phys = data.get("j_phys", self.j_phys)
        self.j_math = data.get("j_math", self.j_math)
        self.sn_eng = data.get("sn_eng", self.sn_eng)
        self.sn_his = data.get("sn_his", self.sn_his)
        self.sn_ec = data.get("sn_ec", self.sn_ec)
        self.sn_gov = data.get("sn_gov", self.sn_gov)
        self.sn_math = data.get("sn_math", self.sn_math)
        self.freshman_electives = list(data.get("freshman_electives", []))
        self.sophomore_electives = list(data.get("sophomore_electives", []))
        self.junior_electives = list(data.get("junior_electives", []))
        self.senior_electives = list(data.get("senior_electives", []))
        self.pre_credits = dict(data.get("pre_credits", self.pre_credits))
        self.sn_math_active = data.get("sn_math_active", self.sn_math_active)
        self.selected_senior_physics = set(data.get("selected_senior_physics", self.selected_senior_physics))
        self.sn_phys_c = data.get("sn_phys_c", self.sn_phys_c)         

    
    def undo_last(self):
        if self._undo_snapshot:
            self._import_progress_dict(self._undo_snapshot)
            self._undo_snapshot = {}

    # shared ending for every change: drop dupes, block if a limit breaks,
    # otherwise tell the user about anything that changed besides what they clicked
    def _finish(self, snapshot: dict, user_field: str | None = None, note: str | None = None):
        self._undo_snapshot = {}  
        self._evict_duplicates()
        problem = self._limit_problem()
        if problem:
            self._import_progress_dict(snapshot)
            return _toast_error(problem)

        messages = [note] if note else []
        messages += self._knock_on_changes(snapshot, user_field)
        if messages:
            self._undo_snapshot = snapshot
            return _toast_undo(". ".join(messages), type(self).undo_last)
    def _knock_on_changes(self, snapshot: dict, user_field: str | None) -> list[str]:
        # compare the plan before and after, skipping what the user picked themselves
        after = self._export_progress_dict()
        changes = []

        for key, label in FIELD_LABELS.items():
            if key == user_field or snapshot.get(key) == after.get(key):
                continue
            new = after.get(key)
            if new.startswith("None ("):
                # free period placeholders read badly in a sentence
                changes.append(f"{label} is now a free period")
            else:
                changes.append(f"{label} changed to {new}")

        for key, year in ELECTIVE_YEARS.items():
            for course in snapshot.get(key, []):
                if course not in after.get(key, []):
                    changes.append(f"Removed {course} from {year} year")

        for course in snapshot.get("selected_senior_physics", set()):
            if course not in after.get("selected_senior_physics", set()):
                changes.append(f"Removed {course} from senior physics")

        return changes
    
    #helper for change_
    def _apply_choice(self, field: str, val: str):
        snapshot = self._export_progress_dict()
        setattr(self, field, val)
        return self._finish(snapshot, field)

    def change_major(self, val: str):
        self._undo_snapshot = {}   # an old undo would bring the last major back
        self.major = val
        # reset junior and senior courses
        self.j_eng = "English 11"
        self.j_his = self._default_j_his()
        self.j_phys = "Regents Physics"
        self.j_math = self.j_math if self.math_is_accelerated else "Pre-Calculus"
        self.sn_eng = "Creative Writing"
        self.sn_his = self._default_sn_his()
        self.sn_ec = "Economics"
        self.sn_gov = "Participation in Government"
        self.junior_electives = []
        self.senior_electives = []
        self.sn_math_active = True
        self.sn_math = "Multivariable Calculus" if self.math_is_accelerated else "AP Calculus BC"
        if val == "Applied Mathematics" and self.j_math == "AP Calculus AB":
            self.sn_math = "AP Calculus BC"


    def change_f_sci(self, val: str):
        return self._apply_choice("f_sci", val)


    def change_f_lang(self, val: str):
        return self._apply_choice("f_lang", val)

    def change_so_eng(self, val: str):
        snapshot = self._export_progress_dict()
        self.so_eng = val
        if val == "AP Capstone Seminar":
    
            if self.senior_ap_count < 3:
                self.sn_eng = "AP Capstone Research"
                
        elif self.sn_eng == "AP Capstone Research":
            # research needs seminar, anything else is fine to keep
            self.sn_eng = "Creative Writing"
        
        return self._finish(snapshot, "so_eng")

    def change_so_hist(self, val: str):
        return self._apply_choice("so_hist", val)

    def change_j_his(self, val: str):
        snapshot = self._export_progress_dict()
        prev = self.j_his
        self.j_his = val
        prev_needed_senior_econ = prev in ("Economics", "None (free period, econ senior year)")
        prev_needed_senior_gov = prev in ("Participation in Government", "None (free period, gov senior year)")
        if val == "None (free period, econ senior year)" or (prev_needed_senior_econ and val != "Economics"):
            self.sn_his = "Economics"
            if "AP Macroeconomics with Government" in self.senior_electives:
                self.senior_electives.remove("AP Macroeconomics with Government")
        if val == "None (free period, gov senior year)" or (prev_needed_senior_gov and val != "Participation in Government"):
            self.sn_his = "Participation in Government" 
            
            if "AP US Government" in self.senior_electives:
                self.senior_electives.remove("AP US Government")
            if "AP Comparative Government" in self.senior_electives:
                self.senior_electives.remove("AP Comparative Government")

        return self._finish(snapshot, "j_his")
            

    def change_j_phys(self, val: str):
        return self._apply_choice("j_phys", val)

    def _pick_sn_math(self) -> bool:
        # first senior math after this junior math that fits. False if none do
        for option in SN_MATH_AFTER.get(self.j_math, []):
            self.sn_math = option
            if not self._year_problem("Senior"):
                return True
        return False

    def change_j_math(self, val: str):
        snapshot = self._export_progress_dict()
        self.j_math = val
        if not self._pick_sn_math():
            self._import_progress_dict(snapshot)
            return _toast_error("No senior math fits with that, free up a period or an AP first")
        return self._finish(snapshot, "j_math")
        
    def change_sn_math(self, val: str):
        snapshot = self._export_progress_dict()
        self.sn_math = val
        if val in self.senior_electives:
            self.senior_electives.remove(val)
        return self._finish(snapshot, "sn_math")

    def toggle_sn_math(self):
        snapshot = self._export_progress_dict()
        self.sn_math_active = not self.sn_math_active
        # turning math off can't break anything, only turning it on can
        if not self.sn_math_active:
            return

        return self._finish(snapshot)

    #for physcs majors physics II and or Physics c e and m
    selected_senior_physics: set[str] = {"AP Physics C: Electricity & Magnetism"}

    # which C course the dropdown is on (mechanics or E&M)
    sn_phys_c: str = "AP Physics C: Electricity & Magnetism"

    def toggle_senior_physics(self, course_name: str):
        snapshot = self._export_progress_dict()
        #makes sure physics majors keep atleast one
        if course_name in self.selected_senior_physics:
            if len(self.selected_senior_physics) > 1:
                self.selected_senior_physics.remove(course_name)
            return
        
        self.selected_senior_physics.add(course_name)
        return self._finish(snapshot)

    def change_sn_phys_c(self, new_course: str):
        snapshot = self._export_progress_dict()
        old_course = self.sn_phys_c
        self.sn_phys_c = new_course
        if old_course in self.selected_senior_physics:
            self.selected_senior_physics.remove(old_course)
            self.selected_senior_physics.add(new_course)
        return self._finish(snapshot)
        

    def change_j_eng(self, val: str):
        return self._apply_choice("j_eng", val)

    def change_sn_eng(self, val: str):
        return self._apply_choice("sn_eng", val)

    def change_sn_his(self, val: str):
        snapshot = self._export_progress_dict()
        self.sn_his = val
        if val == "None (free period, econ junior year)":
            self.j_his = "Economics"
        if val == "None (free period, gov junior year)":
            self.j_his = "Participation in Government"
        return self._finish(snapshot, "sn_his")


    def change_sn_gov(self, val: str):
        return self._apply_choice("sn_gov", val)

    #helper for add_course 
    def _electives_for(self, year: str) -> list[str]:
        return getattr(self, f"{year.lower()}_electives")
    
    def add_course(self, course_name: str, target_year: str):
        snapshot = self._export_progress_dict()
        electives = self._electives_for(target_year)
        if course_name not in electives:
            covered = self._already_covered(course_name)
            if covered:
                self._undo_snapshot = {}   # same as when _finish blocks something
                return _toast_error(f"Can't add {course_name}, {covered}")
            electives.append(course_name)
        return self._finish(snapshot)


    def delete_course(self, course_name: str, target_year: str):
        electives = self._electives_for(target_year)
        if course_name not in electives:
            return
        snapshot = self._export_progress_dict()
        before = self.all_courses
        self._undo_snapshot = {}   # an old undo would bring the elective back
        electives.remove(course_name)

        # an elective can stand in for a required course (ap physics for regents physics),
        # so deleting it can bring that one back and overfill a year
        came_back = self.all_courses - before
        problem = self._limit_problem()
        if came_back and problem:
            self._import_progress_dict(snapshot)
            return _toast_error(f"Can't remove {course_name}, {' and '.join(sorted(came_back))} would come back. {problem}")
