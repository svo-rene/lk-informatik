# Beeren einsammeln mit Blöcken

Der Käfer steht auf einem Weg zwischen Bäumen. Er soll alle Beeren einsammeln und vor dem letzten Baum anhalten.

```app bloecke Käfer auf dem Weg
{"welt":"kaefer","kaefer":{"karte":["############","#@ . .. .  #","############"],"skripte":[{"art":"start","k":[{"a":"vor"},{"a":"vor"},{"a":"aufheben"}]}]}}
```

## 1. Erst schauen

Drück auf „Start“. Was macht der Käfer schon, was fehlt noch?

```antwort

```

## 2. Bis zum Baum

Der Käfer soll so lange weitergehen, bis vor ihm ein Baum steht. Dafür brauchst du eine Schleife. Auf jedem Feld schaut er nach, ob er auf einer Beere steht. Nur dann hebt er sie auf.

```tipp Welche Schleife passt?
Nimm „wiederhole, solange …“. In die Lücke gehört „nicht“ und dort hinein „Baum vorn?“.
```

```tipp Fehler beim Aufheben?
Der Käfer darf nur aufheben, wo eine Beere liegt. Leg „hebe die Beere auf“ in einen „falls“-Block mit der Bedingung „auf einer Beere?“.
```

Dein Programm muss auch dann klappen, wenn die Beeren woanders liegen. Die Prüfung probiert das aus.

```pruefen bloecke
welt: kaefer
enthaelt: schleife, falls
beeren: 0
welten: ############/#@.  ...  .#/############
welten: ########/#@    #/########
```

## 3. Für Schnelle

Bau eine eigene Welt mit einer Ecke, um die der Käfer laufen muss. Welche Blöcke brauchst du dazu?

```antwort

```
