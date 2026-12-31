# Entscheidungsbaum für die Mensa

Die Mensa möchte vorhersagen, wer zum Essen kommt. In der Tabelle stehen zehn Beobachtungen.

```app ki Beobachtungen
{"offen":"daten","spalten":["Nr.","Nachmittagsunterricht","Wetter","Stufe","Mensa"],"zeilen":[["1","ja","sonnig","Sek I","ja"],["2","ja","Regen","Sek I","ja"],["3","ja","sonnig","Sek I","ja"],["4","ja","sonnig","Sek I","ja"],["5","ja","sonnig","Sek II","nein"],["6","nein","Regen","Sek II","ja"],["7","nein","sonnig","Sek I","nein"],["8","nein","sonnig","Sek II","nein"],["9","nein","sonnig","Sek II","nein"],["10","nein","sonnig","Sek I","nein"]],"ziel":4,"merkmale":[1,2,3],"x":0,"y":0,"neu":{},"test":0,"saat":1,"knn":{"k":3,"gleich":false},"baum":{"tiefe":1,"mass":"fehler"},"netz":{"schichten":[4],"rate":0.03,"aktiv":"relu","saat":1,"gelernt":0},"regression":{"m":1,"b":0,"x":""},"kmeans":{"k":2,"schritt":0,"start":null,"saat":1},"bilder":{"klassen":[{"name":"Klasse 1","bilder":[]},{"name":"Klasse 2","bilder":[]}],"probe":"","art":"netz"}}
```

## 1. Erste Frage

Welche Frage teilt die Daten am besten in „kommt“ und „kommt nicht“? Zähle die Fehler für jedes Merkmal.

```antwort

```

## 2. Baum wachsen lassen

Öffne „Entscheidungsbaum“ und stell die Tiefe so ein, dass alle zehn Beobachtungen richtig eingeordnet werden. Die Spalte „Nr.“ darf nicht benutzt werden.

```pruefen ki
verfahren: baum
ziel: Mensa
ohne: Nr.
training: 100
fall: nein; Regen; Sek II -> ja
```

## 3. Überanpassung

Warum wäre die Spalte „Nr.“ ein schlechtes Merkmal, obwohl der Baum damit fehlerfrei wird?

```antwort

```
