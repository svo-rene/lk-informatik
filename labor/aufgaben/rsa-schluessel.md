# RSA mit kleinen Zahlen

Nach den Aufgaben 8.9.3 und 8.9.4 aus dem Kurs.

```app krypto RSA
{"offen":"rsa","rsa":{"p":"3","q":"11","e":"3","ent":false,"text":"","code":"abc"},"knacken":{"art":"rsa","text":"","n":"","e":""}}
```

## 1. Schlüssel erzeugen

Berechne für p = 13, q = 17 und e = 5 die Zahlen n, φ(n) und d.

```antwort

```

Stell danach alles ein und verschlüssle m = 5.

```pruefen krypto
verfahren: rsa
p: 13
q: 17
e: 5
richtung: verschlüsseln
eingabe: 5
ergebnis: 31
```

## 2. Ohne privaten Schlüssel

Der öffentliche Schlüssel von Alice ist (e, n) = (13, 253). Du fängst den Geheimtext **99** ab. Öffne „Knacken“, wähle RSA und finde die Nachricht.

```pruefen krypto
verfahren: knacken
ergebnis: 88
```

88 ist der ASCII-Code von X. Warum klappt dieser Angriff bei echten Schlüsseln nicht?

```antwort

```
