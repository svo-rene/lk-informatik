# Fahrkartenautomat modellieren

Ein Fahrkartenautomat berechnet den Preis in Cent:

| Wer | Preis |
| --- | --- |
| Kinder unter 6 Jahren | 0 |
| 6 bis 17 Jahre | 200 |
| 18 bis 20 Jahre mit Schülerausweis | 200 |
| ab 65 Jahren | 300 |
| alle anderen | 450 |

Danach werden Münzen eingeworfen, bis der Preis erreicht ist.

```app diagramme Struktogramm und Ablaufplan
{"offen":0,"blaetter":[{"art":"struktogramm","name":"ticketpreis","titel":"ticketpreis(alter, ausweis)","block":[]},{"art":"pap","name":"Bezahlen","knoten":[{"id":"k1","form":"grenze","text":"Start","x":300,"y":60},{"id":"k2","form":"einaus","text":"Eingabe: preis","x":300,"y":150},{"id":"k3","form":"anweisung","text":"summe ← 0","x":300,"y":240}],"kanten":[{"id":"v1","von":"k1","nach":"k2","art":"fluss","text":""},{"id":"v2","von":"k2","nach":"k3","art":"fluss","text":""}]}]}
```

## 1. Struktogramm

Zeichne das Struktogramm für `ticketpreis(alter, ausweis)` mit verschachtelten Verzweigungen. `ausweis` ist wahr oder falsch. Das Ergebnis gibst du mit `Rückgabe: …` zurück.

```pruefen diagramme
art: struktogramm
aufruf: ticketpreis(5, False) = 0
aufruf: ticketpreis(17, False) = 200
aufruf: ticketpreis(18, False) = 450
aufruf: ticketpreis(19, True) = 200
aufruf: ticketpreis(21, True) = 450
aufruf: ticketpreis(65, False) = 300
```

## 2. Programmablaufplan

Vervollständige auf dem zweiten Blatt den Ablaufplan. Nach dem Preis wird eine Münze nach der anderen eingegeben, bis die Summe reicht. Am Ende wird das Wechselgeld ausgegeben, nur die Zahl.

```pruefen diagramme
art: pap
eingabe: 450, 200, 200, 100
ausgabe: 50
eingabe: 200, 200
ausgabe: 0
```

## 3. Kostenlose Fahrt

Bei einem Preis von 0 darf der Automat keine Münze verlangen. Muss die Schleife dafür kopf- oder fußgesteuert sein?

```pruefen diagramme
art: pap
eingabe: 0
ausgabe: 0
eingabe: 300, 100, 100, 100
ausgabe: 0
```

```antwort

```
