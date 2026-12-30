---- MODULE Fetch ----
EXTENDS Naturals
VARIABLES cold, currentPending, uvPending, cached, requests
Init == cold = TRUE /\ currentPending = FALSE /\ uvPending = 0 /\ cached = FALSE /\ requests = 0
RefreshAll == /\ cold
    /\ cold' = FALSE
    /\ currentPending' = TRUE
    /\ uvPending' = 1
    /\ requests' = 1
    /\ UNCHANGED <<cached>>
Join == /\ currentPending /\ UNCHANGED <<cold, currentPending, uvPending, cached, requests>>
Complete == /\ currentPending /\ uvPending = 1
    /\ currentPending' = FALSE /\ uvPending' = 0 /\ cached' = TRUE
    /\ UNCHANGED <<cold, requests>>
Next == RefreshAll \/ Join \/ Complete \/ UNCHANGED <<cold, currentPending, uvPending, cached, requests>>
SingleUvFlight == uvPending <= 1 /\ requests <= 1
SuccessfulEventuallyCached == (~cold /\ uvPending = 0) => cached
====
