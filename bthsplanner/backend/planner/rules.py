import reflex as rx

from data.courses import COURSE_CATALOG, MAJORS

from ..constants import YEARS
from ..helpers import calculate_total_periods


class RulesMixin(rx.State, mixin=True):
    # everything worked out from the picks: periods, AP counts, major courses, which
    # dropdowns show up, plus the rules that keep a plan valid (no dupes, AP cap, 10 periods).

    #adnvaced language courses electives, exclude spanish because it has advanced spanish so logic is different
    none_history_placeholders = {
    "None (free period, econ senior year)",
    "None (free period, econ junior year)",
    "None (free period, gov senior year)",
    "None (free period, gov junior year)",
}

    @rx.var
    def freshman_math_courses(self) -> list[str]:
        if self.math_is_accelerated:
            return ["Algebra II"]
        if not self.pre_credits.get("Algebra I", False):
            return ["Algebra I", "Geometry"]
        return ["Geometry"]

    def _calculate_total_periods(self, year: str) -> int:
        return calculate_total_periods(self._courses_for_year(year))

    @rx.var
    def freshman_periods(self) -> int:
        return self._calculate_total_periods("Freshman")

    @rx.var
    def sophomore_periods(self) -> int:
        return self._calculate_total_periods("Sophomore")

    @rx.var
    def junior_periods(self) -> int:
        return self._calculate_total_periods("Junior")

    @rx.var
    def senior_periods(self) -> int:
        return self._calculate_total_periods("Senior")

    @rx.var
    def freshman_course_count(self) -> int:
        return len(self._courses_for_year("Freshman"))

    @rx.var
    def sophomore_course_count(self) -> int:
        return len(self._courses_for_year("Sophomore"))

    @rx.var
    def junior_course_count(self) -> int:
        return len(self._courses_for_year("Junior"))

    @rx.var
    def senior_course_count(self) -> int:
        return len(self._courses_for_year("Senior"))

    @rx.var
    def total_course_count(self) -> int:
        return (self.freshman_course_count + 
                self.sophomore_course_count + 
                self.junior_course_count + 
                self.senior_course_count)

    # --- AP Course Counters ---
    @rx.var
    def freshman_ap_count(self) -> int:
        count = 0
        for c in self._courses_for_year("Freshman"):
            # pre ap world is not ap
            if c[:2] == "AP":
                count += 1
        return count

    @rx.var
    def sophomore_ap_count(self) -> int:
        return sum(1 for c in self._courses_for_year("Sophomore") if "AP" in c)

    @rx.var
    def junior_ap_count(self) -> int:
        return sum(1 for c in self._courses_for_year("Junior") if "AP" in c)

    @rx.var
    def senior_ap_count(self) -> int:
        return sum(1 for c in self._courses_for_year("Senior") if "AP" in c)

    # --- Computed Vars ---
    @rx.var(cache=True)
    def room(self) -> str: return MAJORS[self.major].get("room", "N/A")

    @rx.var(cache=True)
    def major_note(self) -> str: return MAJORS[self.major].get("note", "")

    @rx.var(cache=True)
    def math_is_accelerated(self) -> bool: return self.pre_credits.get("Geometry", False)

    @rx.var
    def took_ap_calc_bc_junior(self) -> bool:
        return self.math_is_accelerated or self.j_math == "AP Calculus BC" or self.j_math == "AP Calculus AB"

    @rx.var
    def sn_math_counts(self) -> bool:
        # required when they didn't take calc junior year, otherwise it's up to the toggle
        return not self.took_ap_calc_bc_junior or self.sn_math_active
    
    @rx.var(cache=True)
    def lang_is_accelerated(self) -> bool: return "II" in self.f_lang

    @rx.var(cache=True)
    def language_base(self) -> str: return self.f_lang.split()[0] if self.f_lang else ""

    @rx.var(cache=True)
    def took_seminar(self) -> bool: return self.so_eng == "AP Capstone Seminar"

#------------ more hist stuff ------------------
    @rx.var(cache=True)
    def chose_economics_jr(self) -> bool: 
        took_reg_econ = self.j_his == "Economics"
        return took_reg_econ

    @rx.var(cache=True)
    def chose_african_jr(self) -> bool:
        return self.j_his == "AP African American Studies" 

#---------------------------------------- Gov / econ stuff -------------------------------------------
    def _covers(self, courses) -> set[str]:
        tags = set()
        for course in courses:
            tags |= COURSE_CATALOG.get(course, {}).get("covers", set())
        return tags

    def _already_covered(self, course: str) -> str:
        # why this course would repeat econ or gov, or "" if it doesn't. only counts what the
        # student picked, so law & society can still take a gov class on top of the major's
        picks = self._courses_for_year("Junior") | self._courses_for_year("Senior")
        picks -= set(self.junior_major_courses + self.senior_major_courses)
        for tag in sorted(self._covers([course])):
            for pick in sorted(picks):
                if tag in self._covers([pick]):
                    return f"{pick} already covers {tag}"
        return ""

    # what the major alone covers
    @rx.var(cache=True)
    def major_covers(self) -> set[str]:
        return self._covers(self.junior_major_courses + self.senior_major_courses)

    # what electives cover. only junior/senior, econ and gov courses can't be taken before junior year
    @rx.var(cache=True)
    def elective_covers(self) -> set[str]:
        return self._covers(self.junior_electives + self.senior_electives)

    # major plus electives
    @rx.var(cache=True)
    def outside_covers(self) -> set[str]:
        return self.major_covers | self.elective_covers

    @rx.var(cache=True)
    def has_macro(self) -> bool:
        # major covers both econ and gov (liu pharmacy's macro w/ gov)
        return {"econ", "gov"} <= self.major_covers

    @rx.var(cache=True)
    def has_econ_gov_conflict(self) -> bool:
        # econ is covered by major or by electives
        return "econ" in self.outside_covers

    @rx.var(cache=True)
    def has_gov_conflict(self) -> bool:
        # major covers gov but not econ (law & society)
        return "gov" in self.major_covers and "econ" not in self.major_covers

    @rx.var(cache=True)
    def chose_government_jr(self) -> bool:
        # a gov course added as an elective. electives only on purpose, counting the
        # major here would change law & society's senior history
        return "gov" in self.elective_covers
    
    @rx.var(cache=True)
    def needs_j_his(self) -> bool:
        # nothing left for junior history when us history is pre-credited and the major
        # covers econ and gov (liu pharmacy)
        has_us_history = self.pre_credits.get("US History", False)
        return not (has_us_history and {"econ", "gov"} <= self.major_covers)
    
    @rx.var(cache=True)
    def senior_history_done(self) -> bool:
        # the major or junior year already took care of it, so senior year has no history.
        # senior.py hides the cards with this and _courses_for_year skips the courses
        return self.has_macro or self.chose_economics_jr or self.j_his == "Participation in Government"

    @rx.var(cache=True)
    def chose_pig_jr(self) -> bool:
        # non-finance kids who took gov junior year, econ comes with it
        return self.j_his == "Participation in Government" and not self.has_econ_gov_conflict

    @rx.var(cache=True)
    def needs_sn_ec(self) -> bool:
        # econ gets added senior year when the senior pick is gov-only and econ isn't handled elsewhere
        if self.has_econ_gov_conflict or self.chose_economics_jr or self.chose_government_jr:
            return False
        pick = self._covers([self.sn_his])
        return "gov" in pick and "econ" not in pick
    
#-------------------------------------------------------------------------------------------------
    @rx.var(cache=True)
    def has_ap_physics_junior(self) -> bool: return any("AP Physics I" in c for c in MAJORS[self.major].get("Junior", []))

    @rx.var(cache=True)
    def need_regents_physics_junior(self) -> bool: 
        if "AP Physics I" in self.junior_electives or "AP Physics I" in self.senior_electives:
            return False
        return (self.f_sci != "Regents Physics") and not self.has_ap_physics_junior

    @rx.var(cache=True)
    def junior_ap_room_for_physics(self) -> bool:
        """Whether there's room for another AP junior year, not counting the
        Regents Physics / AP Physics I swap slot itself."""
        others = [c for c in self._courses_for_year("Junior") if "AP" in c and c != self.j_phys]
        return len(others) < 3

    @rx.var(cache=True)
    def junior_major_courses(self) -> list[str]:
        courses = MAJORS[self.major].get("Junior", [])
        final_courses = []
        for c in courses:
            if "AP Biology" in c and self.f_sci == "AP Biology":
                final_courses.append("AP Chemistry")
            else:
                final_courses.append(c)
        return final_courses

    @rx.var(cache=True)
    def senior_major_courses(self) -> list[str]:
        courses = MAJORS[self.major].get("Senior", [])

        if self.major == "LIU Pharmacy" and self.f_sci == "AP Biology":
            courses = [course for course in courses if course != "AP Biology"]

        return courses

    # --- Math Major Overrides and Filtering Backend ---
    @property
    def _math_overrides(self) -> list[str]:
        return ["AP Calculus AB", "AP Calculus BC", "Multivariable Calculus", "Pre-Calculus"]

    @rx.var
    def junior_math_override(self) -> str:
        if self.major == "Applied Mathematics" or self.major == "LIU Pharmacy":
            return "Mathematics Major Override"
        for c in self.junior_major_courses:
            if any(kw in c for kw in self._math_overrides):
                return c
        return ""

    @rx.var
    def senior_math_override(self) -> str:
        if self.major == "Applied Mathematics" or self.major == "LIU Pharmacy":
            return "Mathematics Major Override"
        for c in self.senior_major_courses:
            if any(kw in c for kw in self._math_overrides):
                return c
        return ""

    @rx.var
    def filtered_junior_major_courses(self) -> list[str]:
        return [c for c in self.junior_major_courses if c not in self._math_overrides]

    @rx.var
    def filtered_senior_major_courses(self) -> list[str]:
        return [c for c in self.senior_major_courses if c not in self._math_overrides]

    def _courses_before(self, year: str) -> set:
        courses = set()
        for grade in YEARS:
            if grade == year:
                break
            courses |= self._courses_for_year(grade) 
        return courses
    
    # start with an empty set
    # loop over YEARS; stop when you hit `year`
    # union each earlier year's courses into the set
    # return the set

    def _courses_for_year(self, year: str) -> set:
        if year == "Freshman":
            return set([
                "Design & Drafting for Production (DDP)", "English 9",
                "Pre-AP World History", self.f_sci, self.f_lang, "Physical Education", "Lunch" 
            ] + self.freshman_math_courses + self.freshman_electives)

        if year == "Sophomore":
            math = "Pre-Calculus" if self.math_is_accelerated else "Algebra II"
            lang = (self.language_base + " III") if self.lang_is_accelerated else (self.language_base + " II")
            courses = ([
                "AP Computer Science Principles", "Health Education", self.so_eng, self.so_hist,
                "Regents Chemistry", math, lang, "Physical Education", "Lunch" 
            ] + self.sophomore_electives)
            
            return set(courses)
            
        if year == "Junior":
            math = self.j_math
            # Start with dropdowns and electives as a clean list
            courses = [ "Physical Education", "Lunch"] + self.junior_electives

            if self.needs_j_his:
                courses.append(self.j_his)
                
            if self.major != "LIU Pharmacy":
                courses.append(self.j_eng)

            # econ junior year means gov comes junior year too, unless gov is already covered
            if (
                self.j_his == "Economics"
                and not self.has_econ_gov_conflict
                and not self.chose_government_jr
                and not self.has_gov_conflict
            ):
                courses.append(self.sn_gov)

            if self.chose_pig_jr:
                courses.append("Economics")
            
            if self.junior_math_override != "":
                courses.extend(self.filtered_junior_major_courses)
                courses.append(math)
            else:
                courses.extend(self.junior_major_courses)
                courses.append(math)
                
            if not self.lang_is_accelerated:
                courses.append(self.language_base + " III")
            if self.need_regents_physics_junior:
                courses.append(self.j_phys)
            return set(c for c in courses if c not in self.none_history_placeholders)
        
        if year == "Senior":

            math = self.sn_math if self.sn_math else "AP Calculus BC"
            courses = [self.sn_eng, "Physical Education", "Lunch"] + self.senior_electives
            
            if self.major == "Physics":
                courses.extend(list(self.selected_senior_physics))
                courses.append("Modern Physics") 
            elif self.senior_math_override != "":
                courses.extend(self.filtered_senior_major_courses)
            else:
                courses.extend(self.senior_major_courses)

            if self.sn_math_counts:
                courses.append(math)
            if not self.senior_history_done:
                if self.chose_government_jr:
                    courses.append("Economics")
                else:
                    courses.append(self.sn_his)
                    if self.needs_sn_ec:
                        courses.append(self.sn_ec)
                    if self.sn_his == "Economics" and not self.has_gov_conflict:
                        courses.append(self.sn_gov)


            return set(c for c in courses if c not in self.none_history_placeholders)

    @rx.var
    def all_courses(self) -> set[str]:
        return self._courses_before(None)

    def _evict_duplicates(self):
        fr = self._courses_for_year("Freshman")
        so = self._courses_for_year("Sophomore")
        jr = self._courses_for_year("Junior")

        prior_after_fr = fr
        prior_after_so = fr | so
        prior_after_jr = fr | so | jr

        if self.so_eng in prior_after_fr and self.so_eng != "English 10":
            self.so_eng = "English 10"
        if self.so_hist in prior_after_fr:
            self.so_hist = "Regents Global History"
        self.sophomore_electives = [c for c in self.sophomore_electives if c not in prior_after_fr or COURSE_CATALOG.get(c, {}).get("allow_multiple", False)]

        if self.j_eng in prior_after_so:
            self.j_eng = "English 11"
        if self.j_his in prior_after_so:
            self.j_his = "Regents US History"
        self.junior_electives = [c for c in self.junior_electives if c not in prior_after_so or COURSE_CATALOG.get(c, {}).get("allow_multiple", False)]

        if self.sn_eng in prior_after_jr:
            self.sn_eng = "Creative Writing"
        if self.sn_his in prior_after_jr:
            self.sn_his = "Participation in Government"
        if self.sn_ec in prior_after_jr:
            self.sn_his = "Participation in Government"
        if self.sn_gov in prior_after_jr:
            self.sn_gov = "Participation in Government"
        self.senior_electives = [c for c in self.senior_electives if c not in prior_after_jr or COURSE_CATALOG.get(c, {}).get("allow_multiple", False)]


    def _year_problem(self, year: str) -> str | None:
        # limit this one year breaks, or None
        courses = self._courses_for_year(year)
        if calculate_total_periods(courses) > 10:
            return f"Over 10 periods {year.lower()} year"
        if sum(1 for c in courses if c.startswith("AP")) > 3:
            return f"Too many APs {year.lower()} year"
        return None

    def _limit_problem(self) -> str | None:
        # first limit the plan breaks, as a message for a toast. None if everything fits
        for year in YEARS:
            problem = self._year_problem(year)
            if problem:
                return problem
        return None