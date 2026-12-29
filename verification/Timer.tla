---- MODULE Timer ----
EXTENDS Naturals
VARIABLES step, timer
Init == step = 0 /\ timer = FALSE
Begin == /\ step = 0
    /\ step' = 1
    /\ timer' = TRUE
Headers == /\ step = 1
    /\ step' = 2
    /\ UNCHANGED <<timer>>
Payload == /\ step = 2
    /\ step' = 3
    /\ timer' = FALSE
ConnectionFails == /\ step \in {1,2}
    /\ step' = 4
    /\ timer' = FALSE
TimeoutFires == /\ timer
    /\ timer' = FALSE
    /\ step' = 4
Next == Begin \/ Headers \/ Payload \/ ConnectionFails \/ TimeoutFires \/ UNCHANGED <<step, timer>>
NoSettledTimer == step \in {3,4} => ~timer
DeadlineCoversBody == step = 2 => timer
====
