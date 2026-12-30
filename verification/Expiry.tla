---- MODULE Expiry ----
EXTENDS Naturals
\* Start with a cached reading. The OS can resume JS before React processes the foreground event.
VARIABLES age, pending, rendered, decision, reading
Init == /\ age = 0 /\ pending = FALSE /\ rendered = "live" /\ decision = "none"
        /\ reading \in {"missing", "zero", "high"}
Suspend == /\ age = 0 /\ decision = "none"
           /\ age' \in {5, 60}
           /\ UNCHANGED <<pending, rendered, decision, reading>>
Resume == /\ age > 0 /\ ~pending /\ decision = "none"
          /\ pending' = TRUE
          /\ rendered' = IF age < 60 THEN "stale" ELSE "offline"
          /\ UNCHANGED <<age, decision, reading>>
Tap == /\ decision = "none"
       /\ decision' = IF rendered = "live" /\ age < 5 /\ reading # "missing" THEN "apply" ELSE "blocked"
       /\ UNCHANGED <<age, pending, rendered, reading>>
Next == Suspend \/ Resume \/ Tap \/ UNCHANGED <<age, pending, rendered, decision, reading>>
FreshWhenApplied == decision = "apply" => age < 5
MissingBlocked == reading = "missing" => decision # "apply"
ZeroAllowed == (reading = "zero" /\ age < 5) => decision # "blocked"
ExpiredHidden == pending => (rendered # "live" /\ (age < 60 \/ rendered = "offline"))
====
