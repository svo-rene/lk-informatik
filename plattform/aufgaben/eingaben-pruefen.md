# Gültige Eingaben beschreiben

Ein Formular soll nur sinnvolle Eingaben annehmen. Mit einem **regulären Ausdruck** beschreibst du, wie sie aussehen müssen.

```app automaten Erster Ausdruck
{"bereich":"regex","regex":"[0-9][0-9]"}
```

## 1. Postleitzahl

Eine Postleitzahl besteht aus genau fünf Ziffern.

```tipp Ziffern und Buchstaben
`[0-9]` steht für eine beliebige Ziffer, `[A-Z]` für einen Großbuchstaben. Mit `|` trennst du Möglichkeiten, `*` heißt „beliebig oft, auch gar nicht“.
```

```pruefen automaten
bereich: regex
akzeptiert: 09111, 01067, 99999
abgelehnt: 0911, 091111, 0911a, ε
```

## 2. Uhrzeit

Eine Uhrzeit wie `07:45` hat zwei Ziffern, einen Doppelpunkt und wieder zwei Ziffern. `24:00` und `12:60` sind nicht erlaubt.

```tipp Stunden aufteilen
Beginnt die Stunde mit 0 oder 1, darf jede Ziffer folgen. Beginnt sie mit 2, sind nur 0 bis 3 erlaubt.
```

```pruefen automaten
bereich: regex
akzeptiert: 07:45, 00:00, 19:59, 23:59
abgelehnt: 24:00, 12:60, 7:45, 29:10, 0745
```

## 3. Grenzen

Kann ein regulärer Ausdruck prüfen, ob es eine Postleitzahl wirklich gibt? Begründe.

```antwort

```
