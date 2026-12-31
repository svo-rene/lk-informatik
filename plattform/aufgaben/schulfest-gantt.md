# Gantt-Diagramm für das Schulfest

Eure Klasse plant das Schulfest. Diese Vorgänge stehen fest, die Dauer steht in Tagen.

| Vorgang | Dauer | Vorgänger (beginnt erst nach) |
| --- | --- | --- |
| Planung | 3 | |
| Technik | 5 | Planung |
| Plakate | 2 | Planung |
| Werbung | 4 | Plakate |
| Aufbau | 1 | Technik, Werbung |

```app diagramme Angefangenes Gantt-Diagramm
{"offen":0,"blaetter":[{"art":"gantt","name":"Schulfest","einheit":"Tag","vorgaenge":[{"id":"v1","text":"Planung","start":1,"dauer":3,"nach":[]},{"id":"v2","text":"Technik","start":2,"dauer":5,"nach":["v1"]}]}]}
```

## 1. Plan ergänzen

Ergänze die fehlenden Vorgänge und ihre Abhängigkeiten. Jeder Vorgang beginnt so früh wie möglich, aber keiner zu früh. Einer steht schon falsch.

```tipp Abhängigkeit zeichnen
Tippe einen Balken an und zieh vom blauen Punkt zu dem Vorgang, der danach kommt. Rote Pfeile zeigen, dass ein Vorgang zu früh beginnt.
```

```pruefen diagramme
art: gantt
vorgang: Planung 3 ab 1
vorgang: Technik 5 ab 4 nach Planung
vorgang: Plakate 2 ab 4 nach Planung
vorgang: Werbung 4 ab 6 nach Plakate
vorgang: Aufbau 1 ab 10 nach Technik, Werbung
konfliktfrei: ja
```

## 2. Lesen

Welche Vorgänge laufen gleichzeitig? Wie groß ist der Puffer der Technik, also um wie viele Tage darf sie sich verspäten, ohne dass das Fest später stattfindet?

```antwort

```

## 3. Eigenes Projekt

Lege ein neues Gantt-Diagramm für ein Projekt deiner Wahl an: mindestens sechs Vorgänge, davon zwei gleichzeitig, und mindestens zwei Abhängigkeiten. Setze einen Meilenstein.

```pruefen diagramme
art: gantt
mindestens: 6
parallel: 2
abhaengig: 2
konfliktfrei: ja
```
