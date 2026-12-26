# Muster mit der Schildkröte

Die Schildkröte zeichnet beim Laufen eine Linie. `forward(100)` läuft 100 Schritte, `right(90)` dreht sie um 90 Grad nach rechts.

```app python Ein Quadrat
{"dateien":{"main.py":"from turtle import *\n\nforward(100)\nright(90)\nforward(100)\nright(90)\nforward(100)\nright(90)\nforward(100)\nright(90)\n"},"offen":"main.py"}
```

## 1. Kürzer schreiben

Das Programm wiederholt sich viermal. Schreibe es mit einer Schleife `for i in range(4):`.

```pruefen python
enthaelt: for, range
fehlerfrei: ja
```

## 2. Eine eigene Funktion

Schreibe eine Funktion `vieleck(ecken, laenge)`, die ein regelmäßiges Vieleck zeichnet. `vieleck(6, 50)` soll ein Sechseck ergeben.

```tipp Um wie viel Grad dreht sich die Schildkröte?
Auf dem ganzen Weg dreht sie sich einmal um sich selbst, also um 360 Grad. Diese Drehung verteilt sich gleichmäßig auf die Ecken.
```

```pruefen python
enthaelt: def vieleck, for, vieleck(6, 50)
ohne: right(90)
fehlerfrei: ja
```

## 3. Rosette

Zeichne zwölf Vielecke, die jeweils um 30 Grad gedreht sind. Mit `color("red")` änderst du die Farbe. Welche Ecken- und Farbenzahl gefällt dir am besten?

```antwort

```
