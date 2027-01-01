# Cäsar knacken

Ein Text wurde mit Cäsar verschlüsselt, der Schlüssel ist unbekannt. Nach Aufgabe 8.3.1 aus dem Kurs.

```app krypto Knacken
{"offen":"knacken","knacken":{"text":"","art":"caesar","schluessel":""}}
```

## 1. Häufigkeitsanalyse

Füge den Geheimtext ein und sieh dir die Häufigkeiten an:

`XDRRJYWNXHMJ AJWXHMQZJXXJQZSL NXY JNS GJQNJGYJX RNYYJQ EZR XNHMJWJS IFYJSYWFSXKJW`

Welcher Buchstabe kommt am häufigsten vor? Für welchen Klartextbuchstaben steht er vermutlich?

```antwort

```

## 2. Schlüssel finden

Stell den Schlüssel so ein, dass ein lesbarer Text entsteht.

```tipp Häufigster Buchstabe
In deutschen Texten ist das E am häufigsten. Der Abstand zwischen E und dem häufigsten Buchstaben im Geheimtext ist der Schlüssel.
```

```pruefen krypto
verfahren: knacken
ergebnis: Symmetrische Verschluesselung ist ein beliebtes Mittel zum sicheren Datentransfer
```

## 3. Grenzen

Der Geheimtext lautet nur „YB“. Warum hilft die Häufigkeit hier nicht? Wie viele Schlüssel müsstest du bei einem Brute-Force-Angriff (alle durchprobieren) höchstens testen?

```antwort

```
