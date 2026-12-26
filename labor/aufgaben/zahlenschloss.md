# Das Zahlenschloss

Ein Zahlenschloss hat nur die Tasten 1, 2 und 3. Es geht auf, sobald die **letzten drei** Tasten `1 2 3` waren. Davor darf man beliebig oft falsch drücken.

Ein **endlicher Automat** beschreibt so ein Gerät: Die Kreise sind Zustände, die Pfeile zeigen, welche Taste wohin führt. Ein doppelter Kreis bedeutet „offen“.

```app automaten Angefangenes Schloss
{"bereich":"automat","automat":{"typ":"DEA","boden":"#","akz":"end","wort":"2123","zustaende":[{"id":"a","name":"zu","x":130,"y":180,"start":true,"end":false,"aus":""},{"id":"b","name":"1","x":290,"y":180,"start":false,"end":false,"aus":""},{"id":"c","name":"12","x":450,"y":180,"start":false,"end":false,"aus":""},{"id":"d","name":"offen","x":610,"y":180,"start":false,"end":true,"aus":""}],"kanten":[{"von":"a","nach":"b","text":"1"},{"von":"b","nach":"c","text":"2"},{"von":"c","nach":"d","text":"3"}]}}
```

## 1. Verstehen

Was merkt sich das Schloss im Zustand „12“?

```antwort

```

## 2. Ergänzen

Aus jedem Zustand muss für **jede** Taste genau ein Pfeil weggehen. Ergänze die fehlenden Pfeile. Teste unten mit dem Wort `2123`.

```tipp Aufpassen bei der 1
Wer im Zustand „12“ eine 1 drückt, fängt nicht ganz von vorn an: Die 1 könnte schon der Anfang der richtigen Folge sein.
```

```pruefen automaten
typ: DEA
vollstaendig: ja
akzeptiert: 123, 2123, 11123, 123123, 12123
abgelehnt: 12, 1232, 321, 1213, 1231
```

## 3. Dein eigener Code

Baue ein Schloss, das bei `1 1 2` aufgeht. Was ist hier schwieriger?

```antwort

```
