# Einen Schlüssel geheim vereinbaren

Anna und Ben wollen verschlüsselt schreiben und brauchen dafür denselben Schlüssel (symmetrische Verschlüsselung). Sie kennen sich nur über das Internet, und dort kann jemand mitlesen. Das Verfahren von Diffie und Hellman löst dieses Problem.

```app krypto Diffie-Hellman
{"offen":"dh","dh":{"p":"11","g":"2","a":"3","b":"4"}}
```

## 1. Rechnen lassen

Öffentlich vereinbart sind **p = 23** und **g = 5**. Annas Geheimnis ist **a = 6**, Bens Geheimnis ist **b = 15**.

```pruefen krypto
verfahren: dh
p: 23
g: 5
a: 6
b: 15
zahlk: 2
```

## 2. Wer weiß was?

Welche Zahlen kann ein Lauscher mitlesen? Welche Zahlen kennt nur Anna, welche nur Ben?

```antwort

```

## 3. Asymmetrisch: zwei Schlüssel statt einem

Öffne „RSA“. Dort hat jede Person zwei Schlüssel: einen öffentlichen zum Verschlüsseln und einen privaten zum Entschlüsseln.

Warum ist es kein Problem, wenn alle den öffentlichen Schlüssel kennen?

```antwort

```
