# Muster aus Quadraten

Die Schildkröte zeichnet beim Laufen eine Linie. Nach „drehe rechts um 90°“ schaut sie zur Seite.

```app bloecke Schildkröte
{"welt":"schildkroete","schildkroete":{"skripte":[{"art":"start","k":[{"a":"tvor","w":{"n":"100"}},{"a":"trechts","w":{"n":"90"}},{"a":"tvor","w":{"n":"100"}}]}]}}
```

## 1. Ein Quadrat

Zeichne ein Quadrat mit der Seitenlänge 100. Benutze „wiederhole“, damit du nicht alles viermal hinlegen musst.

```pruefen bloecke
welt: schildkroete
enthaelt: wiederhole
figur: wdh 4 [vor 100 rechts 90]
```

## 2. Eine Blume

Zeichne sechs Quadrate mit der Seitenlänge 80. Vor jedem neuen Quadrat dreht sich die Schildkröte um 60°. Schaffst du es mit höchstens fünf Blöcken?

```tipp Eine Schleife in der Schleife
Das ganze Quadrat ist selbst eine Schleife. Diese Schleife liegt, zusammen mit der Drehung um 60°, in einer zweiten Schleife. Das nennt man verschachtelte Schleifen.
```

```pruefen bloecke
welt: schildkroete
figur: wdh 6 [wdh 4 [vor 80 rechts 90] rechts 60]
hoechstens: 5
```

## 3. Weiterdenken

Warum sind es gerade 60°? Welchen Winkel brauchst du für acht Quadrate?

```antwort

```

## 4. Dein eigenes Muster

Erfinde ein Muster mit mindestens drei Farben.

```pruefen bloecke
welt: schildkroete
enthaelt: wiederhole
farben: 3
```
