# Einen DEA nachbauen und testen

Der Automat DEA 1 arbeitet über Σ = {0, 1}. q0 ist Start- und Endzustand.

| δ | 0 | 1 |
| --- | --- | --- |
| → q0 (Endzustand) | q1 | q2 |
| q1 | q1 | q2 |
| q2 | q1 | q0 |

```app automaten Nur die Zustände
{"bereich":"automat","automat":{"typ":"DEA","boden":"#","akz":"end","wort":"01011","zustaende":[{"id":"a","name":"q0","x":170,"y":110,"start":true,"end":false,"aus":""},{"id":"b","name":"q1","x":470,"y":310,"start":false,"end":false,"aus":""},{"id":"c","name":"q2","x":170,"y":310,"start":false,"end":false,"aus":""}],"kanten":[]}}
```

## 1. Nachbauen

Ergänze die Übergänge und markiere den Endzustand.

## 2. Zustandsfolge

Gib für `100111` und `01011` die Zustandsfolge an und entscheide, ob das Wort akzeptiert wird. Prüfe danach mit „Schritt vor“.

```antwort

```

```pruefen automaten
typ: DEA
vollstaendig: ja
zustaende: 3
akzeptiert: ε, 11, 01011
abgelehnt: 0, 1, 100111
aequivalent: (11|(0|10)(0|10)*11)*
```

## 3. Formale Definition

Gib DEA 1 als 5-Tupel an.

```antwort

```
