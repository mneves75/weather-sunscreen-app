---- MODULE Preferences ----
EXTENDS Naturals
VARIABLES edited, queued, saved, screen
Init == edited = FALSE /\ queued = FALSE /\ saved = FALSE /\ screen = FALSE
Edit == /\ ~edited
    /\ edited' = TRUE
    /\ queued' = TRUE
    /\ UNCHANGED <<saved, screen>>
PersistAndCommit == /\ queued
    /\ queued' = FALSE
    /\ screen' = TRUE
    /\ saved' = TRUE /\ UNCHANGED <<edited>>
Reject == /\ queued /\ queued' = FALSE /\ UNCHANGED <<edited, saved, screen>>
Next == Edit \/ PersistAndCommit \/ Reject \/ UNCHANGED <<edited, queued, saved, screen>>
AppliedMeansSaved == (edited /\ ~queued) => screen = saved
====
