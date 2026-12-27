# Obst erkennen lernen

In der Tabelle stehen Gewicht und Länge von Früchten. Das Verfahren „Nächste Nachbarn“ ordnet eine neue Frucht so ein wie die Früchte, die ihr am ähnlichsten sind.

```app ki Früchte
{"offen":"knn","spalten":["Gewicht in g","Länge in cm","Obst"],"zeilen":[["165","7,3","Apfel"],["125","8,9","Zitrone"],["44","4,9","Pflaume"],["143","6,7","Apfel"],["93","8,6","Zitrone"],["48","4,8","Pflaume"],["119","7,4","Apfel"],["112","8,9","Zitrone"],["34","5,1","Pflaume"],["167","7,4","Apfel"],["92","9,3","Zitrone"],["52","4,5","Pflaume"],["149","8,2","Apfel"],["114","9","Zitrone"],["49","5,4","Pflaume"],["142","7,1","Apfel"],["125","8,7","Zitrone"],["54","4,6","Pflaume"],["137","7,6","Apfel"],["118","8,7","Zitrone"],["46","5","Pflaume"],["142","7,4","Apfel"],["103","8,5","Zitrone"],["52","4,4","Pflaume"],["141","7,3","Apfel"],["124","9,1","Zitrone"],["38","4,5","Pflaume"],["138","6,6","Apfel"],["112","9,3","Zitrone"],["46","5,2","Pflaume"],["150","7,5","Apfel"],["129","9,5","Zitrone"],["38","4,6","Pflaume"],["189","8,1","Apfel"],["115","9,2","Zitrone"],["54","4,6","Pflaume"],["123","8,3","Apfel"],["113","7,7","Zitrone"],["45","5,2","Pflaume"],["146","7,3","Apfel"],["107","8,2","Zitrone"],["52","4,1","Pflaume"]],"ziel":2,"merkmale":[0,1],"x":0,"y":1,"neu":{},"test":0,"saat":1,"knn":{"k":1,"gleich":false},"baum":{"tiefe":3,"mass":"fehler"},"netz":{"schichten":[4],"rate":0.03,"aktiv":"relu","saat":1,"gelernt":0},"regression":{"m":1,"b":0,"x":""},"kmeans":{"k":2,"schritt":0,"start":null,"saat":1},"bilder":{"klassen":[{"name":"Klasse 1","bilder":[]},{"name":"Klasse 2","bilder":[]}],"probe":"","art":"netz"}}
```

## 1. Eine neue Frucht

Eine Frucht wiegt 50 g und ist 5 cm lang. Gib sie als neuen Fall ein.

```pruefen ki
verfahren: knn
neu: 50; 5
```

Was sagt das Modell? Überzeugt dich das, wenn du die Zeichnung ansiehst?

```antwort

```

## 2. Ehrlich testen

Mit denselben Daten zu lernen und zu testen ist wie eine Klassenarbeit, deren Lösungen man schon kennt. Halte 30 % der Daten als Testdaten zurück. Stell k so ein, dass mindestens 90 % der Testdaten richtig erkannt werden.

```tipp Gewicht und Länge
Das Gewicht hat viel größere Zahlen als die Länge und zählt dadurch stärker. Schalte ein, dass alle Merkmale gleich stark zählen.
```

```pruefen ki
verfahren: knn
testdaten: 30
genauigkeit: 90
```

## 3. Grenzen

Was sagt dein Modell zu einer Melone? Warum kann die Antwort gar nicht stimmen?

```antwort

```
