---- MODULE Watch ----
EXTENDS Naturals
\* Each new acquisition invalidates its predecessor, even while a native start is pending.
VARIABLES mounted, accepting, pending, latest, live
vars == <<mounted, accepting, pending, latest, live>>
Init == /\ mounted = TRUE /\ accepting = FALSE /\ pending = {}
        /\ latest = 0 /\ live = 0
BeginWatch == /\ mounted /\ latest < 2
              /\ latest' = latest + 1 /\ pending' = pending \cup {latest + 1}
              /\ accepting' = TRUE /\ live' = 0
              /\ UNCHANGED mounted
Pause == /\ mounted /\ accepting
         /\ accepting' = FALSE /\ live' = 0
         /\ UNCHANGED <<mounted, pending, latest>>
Unmount == /\ mounted /\ mounted' = FALSE /\ accepting' = FALSE /\ live' = 0
           /\ UNCHANGED <<pending, latest>>
ResolveWatch(id) == /\ id \in pending
                    /\ pending' = pending \ {id}
                    /\ live' = IF accepting /\ id = latest THEN live + 1 ELSE live
                    /\ UNCHANGED <<mounted, accepting, latest>>
RejectWatch(id) == /\ id \in pending /\ pending' = pending \ {id}
                   /\ UNCHANGED <<mounted, accepting, latest, live>>
Next == BeginWatch \/ Pause \/ Unmount
        \/ (\E id \in pending : ResolveWatch(id) \/ RejectWatch(id))
        \/ UNCHANGED vars
NoOrphan == (~mounted \/ ~accepting) => live = 0
NoOverlap == live <= 1
====
