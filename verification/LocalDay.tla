---- MODULE LocalDay ----
EXTENDS Naturals
\* Tomorrow is available and rainy. Today is dry, with a complete, partial or absent row.
VARIABLES row, selected, preview
Init == /\ row \in {"absent", "partial", "complete"}
        /\ selected = "pending" /\ preview = "pending"
Join == /\ selected = "pending"
        /\ selected' = IF row = "absent" THEN "none" ELSE "today"
        /\ preview' = "tomorrow"
        /\ UNCHANGED row
Next == Join \/ UNCHANGED <<row, selected, preview>>
SameCalendarDay == selected # "pending" =>
    /\ selected \in {"none", "today"}
    /\ (selected = "today") = (row # "absent")
    /\ preview = "tomorrow"
====
