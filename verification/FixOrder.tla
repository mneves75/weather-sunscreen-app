---- MODULE FixOrder ----
EXTENDS Naturals
VARIABLES newest, a, b, chosen
Init == newest = 0 /\ a = FALSE /\ b = FALSE /\ chosen = 0
WatchA == /\ newest = 0
    /\ newest' = 1
    /\ a' = TRUE
    /\ UNCHANGED <<b, chosen>>
WatchB == /\ newest = 1
    /\ newest' = 2
    /\ b' = TRUE
    /\ UNCHANGED <<a, chosen>>
GeocodedA == /\ a
    /\ a' = FALSE
    /\ chosen' = (IF newest = 1 THEN 1 ELSE chosen)
    /\ UNCHANGED <<newest, b>>
GeocodedB == /\ b
    /\ b' = FALSE
    /\ chosen' = 2
    /\ UNCHANGED <<newest, a>>
Next == WatchA \/ WatchB \/ GeocodedA \/ GeocodedB \/ UNCHANGED <<newest, a, b, chosen>>
LatestFixWins == (~a /\ ~b) => chosen = newest
====
