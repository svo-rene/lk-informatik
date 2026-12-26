# Das Teilwort 11 vermeiden

Konstruiere einen **minimalen** vollständigen DEA über Σ = {0, 1}, der genau die Wörter akzeptiert, in denen das Teilwort 11 nicht vorkommt.

```app automaten Leerer DEA
{"bereich":"automat","automat":{"typ":"DEA","boden":"#","akz":"end","wort":"","zustaende":[],"kanten":[]}}
```

```tipp Was muss sich der Automat merken?
Nur, ob das letzte Zeichen eine 1 war und ob 11 schon vorgekommen ist.
```

```pruefen automaten
typ: DEA
vollstaendig: ja
zustaende: 3
aequivalent: (0|10)*(1|ε)
```

## Begründen

Warum kommt kein DEA mit zwei Zuständen aus?

```antwort

```
