---- MODULE Units ----
EXTENDS Naturals
VARIABLES fahrenheit, label
Init == fahrenheit = FALSE /\ label = 20
ChooseFahrenheit == /\ ~fahrenheit
    /\ fahrenheit' = TRUE
    /\ label' = ((20 * 9) \div 5) + 32
ChooseCelsius == /\ fahrenheit
    /\ fahrenheit' = FALSE
    /\ label' = 20
Next == ChooseFahrenheit \/ ChooseCelsius \/ UNCHANGED <<fahrenheit, label>>
ConvertedLabel == fahrenheit => label = 68
====
