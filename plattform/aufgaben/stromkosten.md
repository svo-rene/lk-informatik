# Stromkostenrechner

Familie Kühn liest einmal im Monat ihren Stromzähler ab. Das Programm soll nacheinander den alten und den neuen Zählerstand (kWh), den Arbeitspreis (Cent pro kWh) und die Grundgebühr (Euro) einlesen und Verbrauch und Kosten ausgeben.

```app python Angefangenes Programm
{"dateien":{"main.py":"alt = input(\"Alter Zählerstand: \")\nneu = input(\"Neuer Zählerstand: \")\n\nverbrauch = neu - alt\nprint(\"Verbrauch:\", verbrauch, \"kWh\")\n"},"offen":"main.py"}
```

## 1. Fehler verstehen

Starte das Programm. Warum bricht es ab?

```antwort

```

## 2. Fertigstellen

Die Ausgabe soll genau so aussehen: `Verbrauch: 350 kWh, Kosten: 124.5 €`. Runde auf zwei Nachkommastellen. Ist der neue Stand kleiner als der alte, erscheint `Fehler: neuer Zählerstand kleiner als alter`.

```pruefen python
eingabe: 12500, 12850, 32, 12.50
ausgabe: Verbrauch: 350 kWh, Kosten: 124.5 €
eingabe: 12500, 12500, 32, 12.50
ausgabe: Verbrauch: 0 kWh, Kosten: 12.5 €
eingabe: 12850, 12500, 32, 12.50
ausgabe: Fehler: neuer Zählerstand kleiner als alter
```

## 3. Mit Komma

Was passiert bei der Eingabe `12,50`? Mache das Programm robust: `text.replace(",", ".")` ersetzt ein Komma durch einen Punkt.

```antwort

```
