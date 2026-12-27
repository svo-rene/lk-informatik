# Ein Spiel: Äpfel fangen

Ein Apfel fällt vom Himmel, ein Korb fängt ihn auf. Beide Figuren sind schon da, aber noch bewegt sich nichts.

```app bloecke Korb und Apfel
{"welt":"spiel","variablen":["Punkte"],"spiel":{"grund":"wiese","offen":"korb","figuren":[{"id":"korb","name":"Korb","bild":"korb","x":0,"y":-130,"r":0,"g":100,"skripte":[{"art":"start","k":[]}]},{"id":"apfel","name":"Apfel","bild":"apfel","x":60,"y":150,"r":0,"g":100,"skripte":[{"art":"start","k":[]}]}]}}
```

## 1. Der Korb

Wähle den Korb aus. Er soll sich für immer nach rechts oder links bewegen, solange die passende Pfeiltaste gedrückt ist.

```tipp So fängst du an
Leg in „wiederhole für immer“ zwei „falls“-Blöcke. Einer fragt „Taste rechts gedrückt?“ und ändert x um 10, der andere fragt nach links und ändert x um -10.
```

```pruefen bloecke
welt: spiel
enthaelt: immer, falls, taste
```

## 2. Der Apfel

Der Apfel fällt immer weiter nach unten. Berührt er den Korb, gibt es einen Punkt, und der Apfel startet oben an einer zufälligen Stelle neu.

```pruefen bloecke
welt: spiel
enthaelt: immer, falls, taste, berührt, variable, zufall
```

## 3. Ausprobieren und verbessern

Lass jemand anderes dein Spiel spielen. Was war zu leicht, zu schwer oder unklar?

```antwort

```

Ideen: Der Apfel wird schneller. Es gibt drei Leben. Ein Stern zählt fünf Punkte.
