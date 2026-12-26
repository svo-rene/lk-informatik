# Kellerautomat für aⁿbⁿ

Entwirf einen Kellerautomaten für die Sprache L = {aⁿbⁿ | n ≥ 1}.

```app automaten Leerer Kellerautomat
{"bereich":"automat","automat":{"typ":"DKA","boden":"#","akz":"end","wort":"","zustaende":[],"kanten":[]}}
```

Ein Übergang hat die Form `Eingabe,Kellerspitze:neuer Kellerinhalt`. Mit `a,#:A#` liest der Automat ein a, findet das Bodenzeichen # und legt ein A darauf. `b,A:ε` nimmt ein A weg.

```tipp Idee
Für jedes a ein Zeichen auf den Keller legen, für jedes b eines wegnehmen. Am Ende darf nur noch das Bodenzeichen da sein.
```

```pruefen automaten
akzeptiert: ab, aabb, aaabbb, aaaaabbbbb
abgelehnt: ε, a, b, aab, abb, ba, abab
```

## Erklären

Warum schafft das kein endlicher Automat?

```antwort

```
