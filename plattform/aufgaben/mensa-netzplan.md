# Netzplan für die Mensa-App

Das Mensa-Team erweitert seine App um eine Prognose, wie viele Portionen gebraucht werden. Jonas hat die Arbeitspakete geplant, die Dauer steht in Wochen.

| Paket | Inhalt | Dauer | Vorgänger |
| --- | --- | --- | --- |
| P1 | Bestelldaten exportieren | 1 | |
| P2 | Daten bereinigen | 2 | P1 |
| P3 | Wetterdaten beschaffen | 1 | |
| P4 | Modell trainieren | 3 | P2, P3 |
| P5 | Anzeige für die Küche | 2 | P1 |
| P6 | Gesamttest | 1 | P4, P5 |

```app diagramme Leerer Netzplan
{"offen":0,"blaetter":[{"art":"netzplan","name":"Mensa-App","knoten":[],"kanten":[],"verdeckt":true}]}
```

## 1. Netzplan zeichnen

Lege die sechs Pakete an (als Text genügt P1 bis P6) und verbinde sie.

```pruefen diagramme
art: netzplan
paket: P1 1
paket: P2 2 nach P1
paket: P3 1
paket: P4 3 nach P2, P3
paket: P5 2 nach P1
paket: P6 1 nach P4, P5
```

## 2. Rechnen

Berechne FA, FE, SA, SE und GP auf Papier: erst vorwärts, dann rückwärts. Schalte danach „Zeiten“ ein und vergleiche.

Jonas schreibt: „Die Projektdauer beträgt 10 Wochen, das ist die Summe aller Dauern.“ und „P5 hat keinen Puffer.“ Widerlege beide Aussagen.

```antwort

```

## 3. Verspätung

Die Wetterdaten brauchen 5 statt 1 Woche. Ändere den Plan. Wie lang dauert das Projekt jetzt, und welcher Pfad ist kritisch?

```pruefen diagramme
art: netzplan
paket: P3 5
dauer: 9
kritisch: P3, P4, P6
```
