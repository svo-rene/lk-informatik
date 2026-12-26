# Klassendiagramm Tablet-Ausleihe

„Die Schule verleiht Tablets. Jedes Tablet hat eine Inventarnummer und steckt in genau einem Koffer. Ein Koffer hat eine Bezeichnung, fasst höchstens 16 Tablets und kann auch leer sein. Wird ein Koffer ausgemustert, kommen seine Tablets in einen anderen Koffer. Ein Schüler (Name) darf höchstens ein Tablet gleichzeitig ausleihen, und ein Tablet ist zu jedem Zeitpunkt an höchstens eine Person verliehen.“

```app diagramme Leeres Klassendiagramm
{"offen":0,"blaetter":[{"art":"klassen","name":"Tablet-Ausleihe","knoten":[],"kanten":[]}]}
```

## 1. Klassen

Zeichne die Klassen `Koffer`, `Tablet` und `Schueler` mit ihren Attributen. Ein Tablet lässt sich `ausleihen` und `zurueckgeben`.

```pruefen diagramme
art: klassen
klasse: Koffer(bezeichnung|name)
klasse: Tablet(inventarnummer|nummer; ausleihen, zurueckgeben)
klasse: Schueler(name)
```

## 2. Beziehungen

Verbinde die Klassen und trage an beiden Enden die Multiplizitäten ein. Überlege bei Koffer und Tablet: Aggregation oder Komposition? Was passiert mit den Tablets, wenn der Koffer verschwindet?

```tipp Wo sitzt die Raute?
Die Raute sitzt immer am Ganzen. Zeigt die Linie falsch herum, drehst du sie in der Leiste um.
```

```pruefen diagramme
art: klassen
verbindung: Koffer 1 aggregation 0..16 Tablet
verbindung: Schueler 0..1 assoziation 0..1 Tablet
```

## 3. Weiter in Python

Klicke auf „Python-Code“ und öffne das Gerüst in der Python-App. Welche Grenzen aus dem Text stehen noch nicht im Code? Setze sie um.

```antwort

```
