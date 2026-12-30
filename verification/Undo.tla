---- MODULE Undo ----
\* Two distinct deadlines, an empty record, and one session-only undo slot.
VARIABLES saved, shown, previous, pending, retry
Init == /\ saved = "empty" /\ shown = "empty" /\ previous = "none"
        /\ pending = "idle" /\ retry = FALSE
Begin == /\ pending = "idle"
         /\ pending' \in {"a", "b", "empty", "undo"}
         /\ (pending' = "undo" => previous # "none")
         /\ (pending' = "empty" => saved # "empty")
         /\ retry' = FALSE
         /\ UNCHANGED <<saved, shown, previous>>
Confirm == /\ pending # "idle"
           /\ saved' = IF pending = "undo" THEN previous ELSE pending
           /\ shown' = saved'
           /\ previous' = IF pending = "undo" THEN "none" ELSE saved
           /\ pending' = "idle" /\ retry' = FALSE
Reject == /\ pending # "idle"
          /\ retry' = (pending = "undo")
          /\ previous' = previous
          /\ pending' = "idle"
          /\ UNCHANGED <<saved, shown>>
Restart == /\ pending = "idle"
           /\ previous' = "none" /\ retry' = FALSE
           /\ UNCHANGED <<saved, shown, pending>>
Next == Begin \/ Confirm \/ Reject \/ Restart
ConfirmedOnly == shown = saved
RetryUndo == retry => previous # "none"
====
