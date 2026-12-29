---- MODULE Sources ----
EXTENDS Naturals
VARIABLES kind, value, offered
Init == kind = 0 /\ value = 0 /\ offered = FALSE
Observed == /\ kind = 0
    /\ kind' = 1
    /\ value' = 6
    /\ UNCHANGED <<offered>>
OfflineFallback == /\ kind = 0
    /\ kind' = 2
    /\ value' = 6
    /\ UNCHANGED <<offered>>
MissingRow == /\ kind = 0
    /\ kind' = 3
    /\ value' = 0
    /\ UNCHANGED <<offered>>
Personalize == /\ kind = 1 /\ ~offered
    /\ offered' = TRUE
    /\ UNCHANGED <<kind, value>>
Next == Observed \/ OfflineFallback \/ MissingRow \/ Personalize \/ UNCHANGED <<kind, value, offered>>
NoSyntheticAdvice == offered => kind # 2
MissingIsNotAReading == offered => kind # 3
====
