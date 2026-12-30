---- MODULE Startup ----
EXTENDS Naturals
\* Readiness concerns alert evaluation. Weather may finish before settings or the inbox.
VARIABLES settings, inbox, liveWeather, queued, evaluated
vars == <<settings, inbox, liveWeather, queued, evaluated>>
Init == /\ settings = "loading" /\ inbox = "reading"
        /\ liveWeather = FALSE /\ queued = FALSE /\ evaluated = FALSE
RestoreSettings == /\ settings = "loading" /\ settings' \in {"allow", "off"}
                   /\ UNCHANGED <<inbox, liveWeather, queued, evaluated>>
WeatherArrives == /\ ~liveWeather /\ liveWeather' = TRUE
                  /\ UNCHANGED <<settings, inbox, queued, evaluated>>
ReadInbox == /\ inbox = "reading" /\ inbox' \in {"ready", "failed"}
             /\ UNCHANGED <<settings, liveWeather, queued, evaluated>>
QueueEvaluation == /\ settings = "allow" /\ liveWeather /\ ~queued
                   /\ queued' = TRUE
                   /\ UNCHANGED <<settings, inbox, liveWeather, evaluated>>
RetryOnQueuedEdit == /\ queued /\ inbox = "failed" /\ inbox' = "reading"
                     /\ UNCHANGED <<settings, liveWeather, queued, evaluated>>
Evaluate == /\ queued /\ inbox = "ready" /\ ~evaluated
            /\ evaluated' = TRUE
            /\ UNCHANGED <<settings, inbox, liveWeather, queued>>
Next == RestoreSettings \/ WeatherArrives \/ ReadInbox \/ QueueEvaluation
        \/ RetryOnQueuedEdit \/ Evaluate \/ UNCHANGED vars
CoreBeforeData == evaluated => (settings = "allow" /\ liveWeather /\ inbox = "ready")
FailureNotReady == (inbox = "failed" \/ settings = "off") => ~evaluated
====
