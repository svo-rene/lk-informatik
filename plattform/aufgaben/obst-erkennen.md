# Obst erkennen lernen

In der Tabelle stehen Gewicht und Länge von Früchten. Das Verfahren „Nächste Nachbarn“ ordnet eine neue Frucht so ein wie die Früchte, die ihr am ähnlichsten sind.

```app ki Früchte
{"offen":"knn","spalten":["Gewicht in g","Länge in cm","Obst"],"zeilen":[["165","7,3","Apfel"],["134","9,2","Zitrone"],["44","4,9","Pflaume"],["143","6,7","Apfel"],["180","8,9","Zitrone"],["48","4,8","Pflaume"],["119","7,4","Apfel"],["122","9,2","Zitrone"],["34","5,1","Pflaume"],["167","7,4","Apfel"],["162","9,6","Zitrone"],["52","4,5","Pflaume"],["149","7,8","Apfel"],["140","9,3","Zitrone"],["49","5,4","Pflaume"],["142","7,1","Apfel"],["186","9","Zitrone"],["54","4,6","Pflaume"],["137","7,6","Apfel"],["147","9","Zitrone"],["46","5","Pflaume"],["142","7,4","Apfel"],["126","8,8","Zitrone"],["52","4,4","Pflaume"],["141","7,3","Apfel"],["170","9,4","Zitrone"],["38","4,5","Pflaume"],["138","6,6","Apfel"],["139","9,6","Zitrone"],["46","5,2","Pflaume"],["150","7,5","Apfel"],["153","9,8","Zitrone"],["38","4,6","Pflaume"],["189","7,9","Apfel"],["120","9,5","Zitrone"],["54","4,6","Pflaume"],["123","8","Apfel"],["166","9,1","Zitrone"],["45","5,2","Pflaume"],["146","7,3","Apfel"],["144","9,4","Zitrone"],["52","4,1","Pflaume"]],"ziel":2,"merkmale":[0,1],"x":0,"y":1,"neu":{},"test":0,"saat":1,"knn":{"k":1,"gleich":false},"baum":{"tiefe":3,"mass":"fehler"},"netz":{"schichten":[4],"rate":0.03,"aktiv":"relu","saat":1,"gelernt":0},"regression":{"m":1,"b":0,"x":""},"kmeans":{"k":2,"schritt":0,"start":null,"saat":1},"bilder":{"klassen":[{"name":"Klasse 1","bilder":[]},{"name":"Klasse 2","bilder":[]}],"probe":"","art":"netz"}}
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

Mit denselben Daten zu lernen und zu testen ist wie eine Klassenarbeit, deren Lösungen man schon kennt. Halte 30 % der Daten als Testdaten zurück. Stell das Verfahren so ein, dass mindestens 90 % der Testdaten richtig erkannt werden. Probiere zuerst verschiedene Werte für k.

```tipp Gewicht und Länge
Das Gewicht hat viel größere Zahlen als die Länge und zählt dadurch beim Abstand viel stärker. Setz den Haken bei „Merkmale skalieren (0 bis 1)“.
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
