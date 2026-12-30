---- MODULE AutoLocate ----
EXTENDS Naturals
VARIABLES asking, attempts, fixed, failed
Init == asking = FALSE /\ attempts = 0 /\ fixed = FALSE /\ failed = FALSE
Request == /\ ~asking /\ ~fixed /\ ~failed /\ attempts < 2
    /\ asking' = TRUE
    /\ attempts' = attempts + 1
    /\ UNCHANGED <<fixed, failed>>
GpsFails == /\ asking
    /\ asking' = FALSE
    /\ failed' = TRUE
    /\ UNCHANGED <<attempts, fixed>>
GpsWorks == /\ asking
    /\ asking' = FALSE
    /\ fixed' = TRUE
    /\ UNCHANGED <<attempts, failed>>
Next == Request \/ GpsFails \/ GpsWorks \/ UNCHANGED <<asking, attempts, fixed, failed>>
NoImmediateReentry == failed => attempts <= 1
====
