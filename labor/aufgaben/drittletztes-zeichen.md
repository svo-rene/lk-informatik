# Nichtdeterminismus nutzen

Gesucht sind alle Wörter über {0, 1}, deren **drittletztes** Zeichen eine 1 ist, zum Beispiel 0100 oder 111.

```app automaten Leerer NEA
{"bereich":"automat","automat":{"typ":"NEA","boden":"#","akz":"end","wort":"","zustaende":[],"kanten":[]}}
```

## 1. NEA entwerfen

Vier Zustände genügen.

```pruefen automaten
typ: NEA
zustaende: 4
aequivalent: (0|1)*1(0|1)(0|1)
```

## 2. In einen DEA umwandeln

Lass den NEA unter „Umwandeln“ in einen DEA überführen und minimieren. Wie viele Zustände entstehen? Begründe, warum es nicht weniger sein können.

```antwort

```

```pruefen automaten
typ: DEA
vollstaendig: ja
zustaende: 8
aequivalent: (0|1)*1(0|1)(0|1)
```
