# Known issues

Minor bugs left alone for now. The fixtures record what the planner does today, so they include these.

- **Repeated toast.** When the Geometry credit falls back to Calc AB, the toast says it twice: "Junior math set to AP Calc AB, BC doesn't fit. Junior math changed to AP Calculus AB". (`toggle_pre_credit` in `choices.py`)
- **Your own pick shows up as "Removed".** Switching between Physics C courses says "Removed AP Physics C: Electricity & Magnetism from senior physics", as if it were a side effect. (`change_sn_phys_c` in `choices.py`)
- **Same card twice in one year.** Turn senior math off, add Multivariable Calculus as an elective, turn math back on: both cards show, and it's counted once. AP Chemistry can do the same junior year for biology and neuroscience majors who switch to freshman AP Biology.
- **"is now a free period" toast can't happen.** `_knock_on_changes` has wording for it, but nothing ever sets a free period as a side effect.
