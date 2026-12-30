---- MODULE Restoration ----
EXTENDS Naturals
\* Both reads may fail independently. A retry resolves an unknown into a real value or confirmed absence.
VARIABLES settings, timer, alarm, reconciled
Init == /\ settings \in {"failed", "enabled", "disabled"}
        /\ timer \in {"failed", "armed", "empty"}
        /\ alarm = TRUE /\ reconciled = FALSE
RetrySettings == /\ settings = "failed" /\ settings' \in {"enabled", "disabled"}
                 /\ UNCHANGED <<timer, alarm, reconciled>>
RetryTimer == /\ timer = "failed" /\ timer' \in {"armed", "empty"}
              /\ UNCHANGED <<settings, alarm, reconciled>>
Known == settings # "failed" /\ timer # "failed"
Reconcile == /\ ~reconciled /\ Known
             /\ reconciled' = TRUE
             /\ alarm' = (settings = "enabled" /\ timer = "armed")
             /\ UNCHANGED <<settings, timer>>
Next == RetrySettings \/ RetryTimer \/ Reconcile \/ UNCHANGED <<settings, timer, alarm, reconciled>>
PreserveUnknown == ~Known => (alarm /\ ~reconciled)
MatchesRestored == reconciled => (alarm = (settings = "enabled" /\ timer = "armed"))
====
