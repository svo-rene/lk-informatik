# Raumnummern im Schulhaus

Raumnummern sind so aufgebaut: Gebäude A, B oder C, ein Bindestrich, eine Etage von 0 bis 3 und zwei Ziffern, zum Beispiel `B-305`.

```app automaten Angefangene Grammatik
{"bereich":"grammatik","gwort":"B-305","grammatik":"Raum -> Gebaeude \"-\" Etage\nGebaeude -> \"A\" | \"B\"\nEtage -> \"0\" | \"1\" | \"2\" | \"3\"\n"}
```

## 1. Grammatik ergänzen

Die Grammatik erzeugt bisher nur Nummern wie A-3. Ergänze sie.

```pruefen automaten
bereich: grammatik
akzeptiert: B-305, C-099, A-100
abgelehnt: A-41, D-112, A-3, B305, C-412
```

## 2. Ableitung

Lass den Ableitungsbaum für `B-305` zeichnen und gib die Linksableitung an.

```antwort

```

## 3. Regulärer Ausdruck

Beschreibe dieselben Nummern im Bereich „Regulärer Ausdruck“.

```pruefen automaten
bereich: regex
akzeptiert: B-305, C-099, A-100
abgelehnt: A-41, D-112, A-3, B305, C-412
aequivalent: [A-C]-[0-3][0-9][0-9]
```

Wie viele Raumnummern gibt es?

```antwort

```
