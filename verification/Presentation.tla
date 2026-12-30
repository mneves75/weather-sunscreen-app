---- MODULE Presentation ----
EXTENDS Naturals
\* Content appears when settings are restored. Forecast changes never reset card visibility.
VARIABLES settingsReady, snapshot, forecast, visible
vars == <<settingsReady, snapshot, forecast, visible>>
Init == /\ settingsReady = FALSE /\ snapshot = "loading"
        /\ forecast = FALSE /\ visible = FALSE
Restore == /\ ~settingsReady /\ settingsReady' = TRUE
           /\ visible' = (snapshot = "weather")
           /\ UNCHANGED <<snapshot, forecast>>
Receive == /\ snapshot = "loading" /\ snapshot' \in {"offline", "weather"}
           /\ visible' = (settingsReady /\ snapshot' = "weather")
           /\ UNCHANGED <<settingsReady, forecast>>
ForecastOnly == /\ snapshot = "weather" /\ ~forecast /\ forecast' = TRUE
                /\ UNCHANGED <<settingsReady, snapshot, visible>>
Next == Restore \/ Receive \/ ForecastOnly \/ UNCHANGED vars
VisibleAfterEntrance == visible = (settingsReady /\ snapshot = "weather")
====
