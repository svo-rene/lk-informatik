# Kanban-Board mit WIP-Limit

So sieht das Kanban-Board des Mensa-Teams am Montagmorgen aus. Öffne es in der App.

```app diagramme Board am Montag
{"offen":0,"blaetter":[{"art":"kanban","name":"Mensa-App","spalten":[{"id":"s1","titel":"To Do"},{"id":"s2","titel":"In Bearbeitung","limit":3},{"id":"s3","titel":"Test","limit":2},{"id":"s4","titel":"Erledigt"}],"karten":[{"id":"k1","spalte":"s1","text":"Stornieren"},{"id":"k2","spalte":"s1","text":"Allergene anzeigen"},{"id":"k3","spalte":"s1","text":"Wochenansicht Speiseplan"},{"id":"k4","spalte":"s2","text":"Login","wer":"Mia"},{"id":"k5","spalte":"s2","text":"Statistik für die Küche","wer":"Jonas"},{"id":"k6","spalte":"s2","text":"Bestellbestätigung","wer":"Emir"},{"id":"k7","spalte":"s2","text":"Passwort zurücksetzen","wer":"Emir"},{"id":"k8","spalte":"s2","text":"Dunkles Design","wer":"Lena"},{"id":"k9","spalte":"s3","text":"Speiseplan anzeigen\nwartet seit 4 Tagen","farbe":"gelb"},{"id":"k10","spalte":"s3","text":"Vorbestellen\nwartet seit 3 Tagen","farbe":"gelb"},{"id":"k11","spalte":"s4","text":"Datenbank anlegen"}]}]}
```

Emir sagt: „Mir ist langweilig, ich ziehe mir noch ‚Stornieren‘ rüber.“

## 1. Was ist hier los?

Gegen welche Regel verstößt das Board, und welche Folgen hat das für den Arbeitsfluss? Achte auf die Spalte „Test“. Was sollte Emir stattdessen tun?

```antwort

```

## 2. Das Board am Dienstag

Verschiebe die Karten so, dass alle WIP-Limits eingehalten sind. Die Limits selbst bleiben. „Datenbank anlegen“ bleibt erledigt, und keine Karte verschwindet.

```pruefen diagramme
art: kanban
limit: In Bearbeitung 3
limit: Test 2
karten: 11
karte: Datenbank anlegen -> Erledigt
eingehalten: ja
```

Begründe deine Änderungen.

```antwort

```

## 3. Euer eigenes Board

Lege ein neues Board für euer Projekt an: mindestens sechs Aufgaben in den Spalten „To Do“, „In Bearbeitung“ und „Erledigt“, dazu ein WIP-Limit für „In Bearbeitung“.

Wer an einer Aufgabe arbeitet, steht auf der Karte. Mindestens drei Karten haben einen Endtermin, und mindestens zwei verschiedene Tags zeigen, worum es geht, zum Beispiel „Oberfläche“ oder „Datenbank“. Tippe dafür eine Karte an.

```pruefen diagramme
art: kanban
spalte: To Do
spalte: In Bearbeitung
spalte: Erledigt
limit: In Bearbeitung
karten: 6
zugewiesen: In Bearbeitung
termine: 3
tags: 2
verteilt: ja
eingehalten: ja
```
