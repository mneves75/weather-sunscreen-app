---- MODULE Expiry ----
EXTENDS Naturals
\* Start with a cached reading. The OS can resume JS before React processes the foreground event.
VARIABLES age, pending, rendered, decision
Init == /\ age = 0 /\ pending = FALSE /\ rendered = "live" /\ decision = "none"
Suspend == /\ age = 0 /\ decision = "none"
           /\ age' \in {5, 60}
           /\ UNCHANGED <<pending, rendered, decision>>
Resume == /\ age > 0 /\ ~pending /\ decision = "none"
          /\ pending' = TRUE
          /\ rendered' = IF age < 60 THEN "stale" ELSE "offline"
          /\ UNCHANGED <<age, decision>>
Tap == /\ decision = "none"
       /\ decision' = IF rendered = "live" /\ age < 5 THEN "personal" ELSE "generic"
       /\ UNCHANGED <<age, pending, rendered>>
Next == Suspend \/ Resume \/ Tap \/ UNCHANGED <<age, pending, rendered, decision>>
FreshWhenApplied == decision = "personal" => age < 5
ExpiredHidden == pending => (rendered # "live" /\ (age < 60 \/ rendered = "offline"))
====
