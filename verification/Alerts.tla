---- MODULE Alerts ----
EXTENDS Naturals
VARIABLES available, forecast, reported, ran, ruleUv, ruleRain
Init == available = FALSE /\ forecast = 0 /\ reported = 0 /\ ran = FALSE /\ ruleUv = 0 /\ ruleRain = 0
ReceiveForecast == /\ forecast = 0
    /\ forecast' = 80
    /\ UNCHANGED <<available, reported, ran, ruleUv, ruleRain>>
ReceiveWeather == /\ ~available
    /\ available' = TRUE
    /\ reported' = 11
    /\ UNCHANGED <<forecast, ran, ruleUv, ruleRain>>
EvaluateWeather == /\ available /\ ~ran /\ forecast = 80
    /\ ran' = TRUE
    /\ ruleUv' = reported
    /\ ruleRain' = forecast
    /\ UNCHANGED <<available, forecast, reported>>
Next == ReceiveForecast \/ ReceiveWeather \/ EvaluateWeather \/ UNCHANGED <<available, forecast, reported, ran, ruleUv, ruleRain>>
UvAvailableToRules == (ran /\ reported >= 8) => ruleUv = reported
RainAvailableToRules == (ran /\ forecast >= 70) => ruleRain = forecast
====
