---- MODULE Presentation ----
EXTENDS Naturals
VARIABLES loaded, shown, forecast, animationDone
Init == loaded = FALSE /\ shown = FALSE /\ forecast = FALSE /\ animationDone = FALSE
WeatherAndUv == /\ ~loaded
    /\ loaded' = TRUE
    /\ UNCHANGED <<shown, forecast, animationDone>>
Enter == /\ loaded /\ ~animationDone
    /\ shown' = TRUE
    /\ animationDone' = TRUE
    /\ UNCHANGED <<loaded, forecast>>
ForecastOnly == /\ loaded /\ ~forecast
    /\ forecast' = TRUE
    /\ UNCHANGED <<shown>>
    /\ UNCHANGED <<loaded, animationDone>>
Next == WeatherAndUv \/ Enter \/ ForecastOnly \/ UNCHANGED <<loaded, shown, forecast, animationDone>>
VisibleAfterEntrance == (loaded /\ animationDone) => shown
====
