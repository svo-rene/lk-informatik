# Ein Bild aus Nullen und Einsen

Ein Schwarz-Weiß-Bild lässt sich mit Bits speichern: **1** heißt schwarz, **0** heißt weiß.

```app zahlen Leeres Bild
{"offen":"bild","bild":{"b":8,"h":8,"tiefe":1,"pixel":"0000000000000000000000000000000000000000000000000000000000000000"}}
```

## 1. Bild nach Bits

Male das Bild. Jede Zeile hier ist eine Zeile im Bild:

```
01100110
11111111
11111111
11111111
01111110
00111100
00011000
00000000
```

```pruefen zahlen
bereich: bild
breite: 8
hoehe: 8
pixel: 01100110/11111111/11111111/11111111/01111110/00111100/00011000/00000000
```

## 2. Mehr Farben

Mit 1 Bit je Pixel (Farbtiefe 1 Bit) gibt es zwei Farben. Wie viele Bit brauchst du für vier Farben, wie viele für sechzehn? Wie viele Bit hat dann dein Bild insgesamt?

```antwort

```

## 3. Ein Foto

Ein Foto hat die Auflösung 640 × 480 Pixel (Breite mal Höhe) und eine Farbtiefe von 24 Bit je Pixel. Rechne aus, wie viele Byte das sind. Stell danach bei „Dateigröße“ alles ein und vergleiche.

```antwort

```

```pruefen zahlen
bereich: groesse
ergebnis: 921600
```
