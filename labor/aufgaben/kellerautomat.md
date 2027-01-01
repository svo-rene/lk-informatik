# Kellerautomat für aⁿbⁿ

Entwirf einen Kellerautomaten für die Sprache L = {aⁿbⁿ | n ≥ 1}.

```app automaten Leerer Kellerautomat
{"bereich":"automat","automat":{"typ":"DKA","boden":"#","akz":"end","wort":"","zustaende":[],"kanten":[]}}
```

Ein Übergang hat die Form `Eingabe,oberstes Kellersymbol:neuer Kellerinhalt`. Mit `a,#:A#` liest der Automat ein a, findet das Kellerstartsymbol # und legt ein A darauf. `b,A:ε` nimmt ein A weg.

```tipp Idee
Für jedes a ein Zeichen auf den Keller legen, für jedes b eines wegnehmen. Am Ende liegt nur noch das Kellerstartsymbol # auf dem Keller, und der Automat geht in einen Endzustand.
```

```pruefen automaten
typ: DKA|NKA
akzeptiert: ab, aabb, aaabbb, aaaaabbbbb
abgelehnt: ε, a, b, aab, abb, ba, abab
```

## Erklären

Warum schafft das kein endlicher Automat?

```antwort

```
