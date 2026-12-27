# Passwortprüfung in Teilfunktionen

Die Schulcloud verlangt mindestens 10 Zeichen, einen Großbuchstaben, einen Kleinbuchstaben und eine Ziffer.

```app python Gerüst
{"dateien":{"main.py":"def hat_ziffer(pw):\n    return False\n\n\ndef hat_grossbuchstabe(pw):\n    return False\n\n\ndef hat_kleinbuchstabe(pw):\n    return False\n\n\ndef ist_sicher(pw):\n    return False\n\n\nprint(ist_sicher(\"Abcdefghi1\"))\n"},"offen":"main.py"}
```

## 1. Teilfunktionen

Für ein einzelnes Zeichen `z` gibt es `z.isdigit()`, `z.isupper()` und `z.islower()`.

```pruefen python
aufruf: hat_ziffer("abc1") = True
aufruf: hat_ziffer("abc") = False
aufruf: hat_grossbuchstabe("abC") = True
aufruf: hat_grossbuchstabe("abc1") = False
aufruf: hat_kleinbuchstabe("ABc") = True
aufruf: hat_kleinbuchstabe("ABC1") = False
```

## 2. Zusammensetzen

`ist_sicher` verwendet nur diese Funktionen, `len` und `isinstance`. Ist `pw` kein Text (`isinstance(pw, str)` ist dann `False`), gibt sie `False` zurück.

```pruefen python
aufruf: ist_sicher("Abcdefghi1") = True
aufruf: ist_sicher("abcdefghi1") = False
aufruf: ist_sicher("ABCDEFGHI1") = False
aufruf: ist_sicher("Abcdefghij") = False
aufruf: ist_sicher("Abc1") = False
aufruf: ist_sicher("") = False
aufruf: ist_sicher(1234567890) = False
```

Gib zu jeder Zeile dieser Prüfung an, welchen Teil des Programms sie testet.

```antwort

```
