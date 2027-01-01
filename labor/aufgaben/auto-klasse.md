# Klasse Auto mit Tankanzeige

Erstelle eine Klasse `Auto` mit den Attributen `marke` und `tankinhalt` und den Methoden

- `tanken(menge)` erhöht den Tankinhalt,
- `zeige_tankinhalt()` gibt den Stand aus,
- `fahren(weite)` verbraucht vereinfacht einen Liter pro Kilometer.

```app python Gerüst
{"dateien":{"main.py":"class Auto:\n    def __init__(self, marke, tankinhalt):\n        self.marke = marke\n\n\nauto = Auto(\"VW\", 45.0)\n"},"offen":"main.py"}
```

```pruefen python
aufruf: Auto("VW", 45.0).tankinhalt = 45.0
aufruf: a = Auto("VW", 40.0); a.tanken(5); a.tankinhalt = 45.0
aufruf: a = Auto("VW", 40.0); a.fahren(10); a.tankinhalt = 30.0
```

## An alles gedacht?

Was passiert, wenn jemand weiter fährt, als der Tank reicht, oder eine negative Menge tankt? Der Tankinhalt darf nie unter 0 fallen.

```pruefen python
aufruf: a = Auto("VW", 5.0); a.fahren(100); a.tankinhalt >= 0 = True
aufruf: a = Auto("VW", 5.0); a.tanken(-3); a.tankinhalt = 5.0
```

Sieh dir unter „Klassen“ das Klassendiagramm deines Programms an. Welche Methoden sind verändernd (ändern den Zustand des Objekts), welche sondierend (lesen ihn nur)?

```antwort

```
