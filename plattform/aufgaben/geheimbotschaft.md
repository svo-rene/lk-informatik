# Geheime Botschaften

Schon in der Antike haben Menschen Nachrichten verschlüsselt. Hier probierst du drei alte Verfahren aus.

```app krypto Verschlüsseln
{"offen":"caesar","caesar":{"ent":false,"text":"","schluessel":"3"}}
```

## 1. Cäsar

Beim Cäsar-Verfahren wird jeder Buchstabe im Alphabet verschoben. Buchstaben werden also durch andere ersetzt, das heißt **Substitution**. Diese Nachricht wurde um **7** Stellen verschoben:

`AYLMMLU BT KYLP HT HSALU ABYT`

Entschlüssle sie.

```pruefen krypto
verfahren: caesar
richtung: entschlüsseln
eingabe: AYLMMLU BT KYLP HT HSALU ABYT
schluessel: 7
```

## 2. Gartenzaun

Hier bleiben die Buchstaben gleich, nur die Reihenfolge ändert sich. Das heißt **Transposition**. Der Text wurde im Zickzack auf **3** Zeilen geschrieben:

`DCZGTECESHTLETNEDRIHRAIUREE`

```pruefen krypto
verfahren: zaun
richtung: entschlüsseln
eingabe: DCZGTECESHTLETNEDRIHRAIUREE
schluessel: 3
```

## 3. Vigenère

Verschlüssle eine eigene Nachricht mit mindestens 20 Buchstaben. Das Schlüsselwort ist **SONNE**.

```pruefen krypto
verfahren: vigenere
richtung: verschlüsseln
schluessel: SONNE
mindestlaenge: 20
```

## 4. Vergleichen

Welches der drei Verfahren ist am schwersten zu knacken? Begründe.

```antwort

```
