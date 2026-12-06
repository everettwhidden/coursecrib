# CourseCrib

The course platform for Brooklyn Technical High School students to map out all four years of high school in one place.

**Live site:** [coursecrib.com](https://coursecrib.com)

## Why?

At Brooklyn Tech, course and major selection are obscure. Students are given a google form for these selections, and nothing is provided that clearly explains how these decisions can affect the rest of their time at high school—which, as we know, do to a significant extent. This is why I built BTHS Planner: to give every student a way to understand these decisions and approach course selection with confidence. 

This tool has been proven to be effective through its usage by numerous guidance counselors. I plan for BTHS Planner to be school-wide, and to forever change how Brooklyn Tech does scheduling. 

## What it does

- **Four-year plan:** pick a major and build out freshman through senior year with dropdowns that only offer courses you can actually take.
- **Conflict handling:** courses you've already taken, major requirements, and AP limits are accounted for, so the options update as you choose.
- **Period and credit tracking:** see how many periods and courses each year adds up to.
- **Explore page:** search the full course catalog (140+ courses) and filter by grade, major, type (elective, AP), number of periods, subject, and more.
- **Plan export:** download your plan as an excel spreadsheet, pdf, or png.

## Run it locally

You need Python 3.12 and Node.js (Reflex uses it to build the frontend).

```bash
git clone https://github.com/everettwhidden/BTHSPlanner.git
cd BTHSPlanner

python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate

pip install -r requirements.txt
reflex run
```

Then open http://localhost:3000.

## How it's organized

- `bthsplanner/backend/`: the app's logic (planner state, dropdown rules, Explore filtering, Excel export)
- `bthsplanner/components/`: reusable UI pieces (cards, filters, sidebar, modals)
- `bthsplanner/pages/`: one file per page (home, plan, explore, how it works)
- `data/courses/`: the course catalog and major requirements, as plain Python dictionaries

The course catalog and major requirements live in plain Python dictionaries in `data/courses/`, so updating a course description or a major's requirements is easy.

## Built with

[Reflex](https://reflex.dev), a framework for building web apps in pure Python; [openpyxl](https://openpyxl.readthedocs.io) for Excel export; some [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript) for additional features.

## Notes

This is an unofficial student project and isn't affiliated with Brooklyn Technical High School. Course and major information may change, so check with your guidance counselor before finalizing your schedule.
