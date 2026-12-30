---- MODULE Refresh ----
EXTENDS Naturals
VARIABLES place, pending, busy, shown
Init == place = 1 /\ pending = TRUE /\ busy = 0 /\ shown = 0
StartRefresh == /\ pending
    /\ busy' = place
    /\ pending' = FALSE
    /\ UNCHANGED <<place, shown>>
MoveToB == /\ place = 1
    /\ place' = 2
    /\ pending' = TRUE
    /\ UNCHANGED <<busy, shown>>
FinishRefresh == /\ busy # 0
    /\ shown' = (IF busy = place THEN busy ELSE shown)
    /\ busy' = 0
    /\ UNCHANGED <<place, pending>>
Next == StartRefresh \/ MoveToB \/ FinishRefresh \/ UNCHANGED <<place, pending, busy, shown>>
LatestOnIdle == (busy = 0 /\ ~pending) => shown = place
ValidPlace == place \in 1..2 /\ busy \in 0..2 /\ shown \in 0..2
====
