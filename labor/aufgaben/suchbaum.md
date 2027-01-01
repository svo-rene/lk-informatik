# Suchbaum aufbauen

Füge die Werte 15, 8, 20, 3, 11, 17, 25, 9 in dieser Reihenfolge in einen leeren binären Suchbaum ein.

```app diagramme Leerer Baum
{"offen":0,"blaetter":[{"art":"baum","name":"Suchbaum","knoten":[],"kanten":[]}]}
```

## 1. Von Hand

Zeichne den Baum Knoten für Knoten. Den ersten Wert setzt du aus der Leiste, weitere Kinder über die blauen Punkte.

```pruefen diagramme
art: baum
suchbaum: ja
ebenen: 15, 8, 20, 3, 11, 17, 25, 9
```

## 2. Durchläufe

Notiere Pre-Order, In-Order und Post-Order. Prüfe dich danach mit „Durchläufe“. Was fällt dir an der In-Order auf?

```antwort

```

## 3. Dieselben Werte, andere Form

Aus denselben Werten lässt sich ein anderer Suchbaum bauen, der genauso flach ist. Lege ein neues Blatt an („Neues Diagramm“, dann „Baum“) und zeichne ihn so, dass die 9 direkt unter der Wurzel 15 hängt. In welcher Reihenfolge müsstest du die Werte einfügen?

```pruefen diagramme
art: baum
suchbaum: ja
inordnung: 3, 8, 9, 11, 15, 17, 20, 25
hoehe: 4
kante: 15 -> 9
```

```antwort

```

## 4. So hoch wie möglich

In welcher Reihenfolge müsstest du die Werte einfügen, damit der Baum so hoch wie möglich wird (entarteter Baum)? Probiere es auf einem neuen Blatt mit „Einsortieren“ aus. Was bedeutet diese Form für das Suchen?

```antwort

```
