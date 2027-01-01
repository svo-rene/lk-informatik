# Was kostet der Eintritt?

Ein Freibad rechnet so ab: Kinder unter 6 Jahren zahlen **0 Euro**, wer jünger als 18 ist, zahlt **2 Euro**, alle anderen zahlen **4 Euro**.

```app bloecke Kasse im Freibad
{"welt":"kaefer","variablen":["Alter"],"kaefer":{"karte":["        ","  @     ","        "],"skripte":[{"art":"start","k":[{"a":"frage","w":{"t":"Wie alt bist du?","v":"Alter","x":"ganze Zahl"}},{"a":"sage","w":{"t":"4 Euro"}}]}]}}
```

## 1. Kinder unter 6

Zuerst gibt es nur zwei Preise: unter 6 Jahren „0 Euro“, sonst „4 Euro“. Dafür brauchst du eine Verzweigung: den Block „falls … dann … sonst“.

```tipp Wie vergleicht man?
Unter „Rechnen“ liegt ein Block mit dem Zeichen <. Links kommt die Variable „Alter“ hinein, rechts die 6.
```

```pruefen bloecke
enthaelt: sonst
eingabe: 4
eingabe: 5
eingabe: 6
eingabe: 40
ausgabe: 0 Euro
ausgabe: 0 Euro
ausgabe: 4 Euro
ausgabe: 4 Euro
```

## 2. Drei Preise: verschachtelte Verzweigung

Jetzt kommt der Preis für Jugendliche dazu. Dafür steckst du eine Verzweigung in eine andere.

```pruefen bloecke
enthaelt: sonst
eingabe: 5
eingabe: 6
eingabe: 17
eingabe: 18
ausgabe: 0 Euro
ausgabe: 2 Euro
ausgabe: 2 Euro
ausgabe: 4 Euro
```

## 3. Testen

Die Prüfung testet mit 5, 6, 17 und 18. Warum gerade mit diesen Zahlen? Benutze in deiner Antwort das Wort „Grenzwert“.

```antwort

```
