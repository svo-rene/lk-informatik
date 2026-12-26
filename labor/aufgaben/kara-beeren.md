# Der Marienkäfer räumt auf

Kara, der Marienkäfer, soll alle Beeren auf seinem Weg einsammeln. Du steuerst ihn mit diesen Befehlen:

| Befehl | Wirkung |
| --- | --- |
| `move()` | ein Feld vorwärts |
| `turnLeft()`, `turnRight()` | drehen |
| `removeBerry()` | Beere aufheben |
| `onBerry()` | Liegt hier eine Beere? |
| `treeFront()` | Steht vorn ein Baum? |

```app python Kara auf dem Weg
{"dateien":{"main.py":"world(\"\"\"\n############\n#@.. . .. .#\n############\n\"\"\")\n\nmove()\nremoveBerry()\n"},"offen":"main.py"}
```

## 1. Erst schauen

Öffne das Programm und starte es. Welche Beeren bleiben liegen, und warum?

```antwort

```

## 2. Alle Beeren

Ändere das Programm so, dass Kara bis zum Baum läuft und **jede** Beere aufhebt. Benutze eine Schleife. Dein Programm soll auch dann noch funktionieren, wenn die Beeren woanders liegen.

```tipp Wie weiß Kara, wann Schluss ist?
`while not treeFront():` wiederholt die eingerückten Befehle, solange vorn kein Baum steht.
```

```tipp Fehlermeldung beim Aufheben?
Kara darf nur aufheben, wo eine Beere liegt. Frage vorher mit `if onBerry():` nach.
```

```pruefen python
beeren: 0
enthaelt: while, if
```

## 3. Für Schnelle

Ändere die Welt: Baue eine Ecke ein, um die Kara laufen muss. `#` ist ein Baum, `.` eine Beere und `@` ist Kara.
