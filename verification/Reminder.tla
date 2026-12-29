---- MODULE Reminder ----
EXTENDS Naturals
\* One notification id. The scheduler serializes a save, reapplication, clear and a denied permission.
VARIABLES issued, saved, running, done, alerts, other, allowed, clear, fired
Init == /\ issued = 0 /\ saved = 0 /\ running = 0 /\ done = 0
    /\ alerts = 0 /\ fired = FALSE /\ other = TRUE /\ allowed \in BOOLEAN /\ clear \in BOOLEAN
Apply == /\ issued < 2 /\ issued = saved
    /\ issued' = issued + 1
    /\ UNCHANGED <<saved, running, done, alerts, other, allowed, clear, fired>>
Persist == /\ saved < issued
    /\ saved' = issued
    /\ UNCHANGED <<issued, running, done, alerts, other, allowed, clear, fired>>
CancelOwn == /\ running = 0 /\ done < saved
    /\ running' = done + 1 /\ alerts' = 0
    /\ UNCHANGED <<issued, saved, done, other, allowed, clear, fired>>
Finish == /\ running # 0
    /\ alerts' = (IF allowed /\ ~(running = 2 /\ clear) THEN alerts + 1 ELSE 0)
    /\ done' = running /\ running' = 0
    /\ UNCHANGED <<issued, saved, other, allowed, clear, fired>>
Expire == /\ done = 2 /\ alerts = 1 /\ ~fired
    /\ fired' = TRUE /\ alerts' = 0
    /\ UNCHANGED <<issued, saved, running, done, other, allowed, clear>>
Next == Apply \/ Persist \/ CancelOwn \/ Finish \/ Expire \/ UNCHANGED <<issued, saved, running, done, alerts, other, allowed, clear, fired>>
OtherUnaffected == other
OneReminder == alerts <= 1
CompletionSchedules == (done = 2) => (alerts + (IF fired THEN 1 ELSE 0)) = (IF allowed /\ ~clear THEN 1 ELSE 0)
====
