---- MODULE Watch ----
EXTENDS Naturals
VARIABLES mounted, waiting, live, starts
Init == mounted = TRUE /\ waiting = 0 /\ live = 0 /\ starts = 0
BeginWatch == /\ mounted /\ live = 0 /\ waiting = 0 /\ starts < 2
    /\ waiting' = waiting + 1
    /\ starts' = starts + 1
    /\ UNCHANGED <<mounted, live>>
Unmount == /\ mounted
    /\ mounted' = FALSE
    /\ live' = (IF live > 0 THEN live - 1 ELSE 0)
    /\ UNCHANGED <<waiting, starts>>
ResolveWatch == /\ waiting > 0
    /\ waiting' = waiting - 1
    /\ live' = (IF mounted THEN live + 1 ELSE 0)
    /\ UNCHANGED <<mounted, starts>>
RejectWatch == /\ waiting > 0
    /\ waiting' = waiting - 1
    /\ UNCHANGED <<mounted, live, starts>>
Next == BeginWatch \/ Unmount \/ ResolveWatch \/ RejectWatch \/ UNCHANGED <<mounted, waiting, live, starts>>
NoOrphan == ~mounted => live = 0
NoOverlap == live <= 1
====
