# Vom Einzelnetz zu zwei Netzen

```app netz ip-adressen.fls
{"plan":{"knoten":[{"id":"g0","art":"notebook","name":"192.168.0.10","ipName":true,"x":515,"y":459,"nics":[{"ip":"192.168.0.10","maske":"255.255.255.0","mac":"7C:5A:20:51:C5:55"}],"gateway":"","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"g1","art":"notebook","name":"192.168.0.11","ipName":true,"x":955,"y":467,"nics":[{"ip":"192.168.0.11","maske":"255.255.255.0","mac":"9D:30:FC:36:9D:CA"}],"gateway":"","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}}],"kabel":[{"a":["g0",0],"b":["g1",0]}]}}
```

## 1. Zwei verschiedene Netze

Ändere die Adresse des zweiten Notebooks auf `192.168.1.20` und teste `ping 192.168.1.20` vom ersten aus. Erkläre das Ergebnis mit der UND-Verknüpfung von IP-Adresse und Subnetzmaske.

```antwort

```

## 2. Router

Baue das Netz um: Jedes Notebook hängt an einem eigenen Switch. Beide Switches sind mit einem Router verbunden, der die Schnittstellen `192.168.0.1` und `192.168.1.1` hat. Trage bei den Notebooks das passende Standard-Gateway ein.

```pruefen netz
geraete: switch 2; router 1
ping: 192.168.0.10 -> 192.168.1.20; 192.168.1.20 -> 192.168.0.10
```

## 3. Falsches Standard-Gateway

Trage beim ersten Notebook testweise das Standard-Gateway `192.168.1.1` ein. Was passiert, und warum?

```antwort

```
