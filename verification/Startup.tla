---- MODULE Startup ----
EXTENDS Naturals
VARIABLES stage, coreReady, dataStarted
Init == stage = 0 /\ coreReady = FALSE /\ dataStarted = FALSE
BeginInit == /\ stage = 0
    /\ stage' = 1
    /\ UNCHANGED <<coreReady, dataStarted>>
CriticalFailed == /\ stage = 1
    /\ stage' = 4
    /\ UNCHANGED <<coreReady, dataStarted>>
CriticalReady == /\ stage = 1
    /\ stage' = 2
    /\ coreReady' = TRUE
    /\ UNCHANGED <<dataStarted>>
StartLoading == /\ stage = 2
    /\ stage' = 3
    /\ dataStarted' = TRUE
    /\ UNCHANGED <<coreReady>>
FinishLoading == /\ stage = 3
    /\ stage' = 5
    /\ UNCHANGED <<coreReady, dataStarted>>
Next == BeginInit \/ CriticalFailed \/ CriticalReady \/ StartLoading \/ FinishLoading \/ UNCHANGED <<stage, coreReady, dataStarted>>
CoreBeforeData == dataStarted => coreReady
FailureNotReady == stage = 4 => ~dataStarted
====
