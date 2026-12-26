# Routingtabellen von Hand

```app netz gateway.fls
{"plan":{"knoten":[{"id":"g0","art":"notebook","name":"192.168.0.10","x":116,"y":183,"nics":[{"ip":"192.168.0.10","maske":"255.255.255.0","mac":"04:7E:8A:7D:50:99"}],"gateway":"192.168.0.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"g1","art":"notebook","name":"192.168.1.20","x":957,"y":187,"nics":[{"ip":"192.168.1.20","maske":"255.255.255.0","mac":"63:CE:AE:C7:2B:7C"}],"gateway":"192.168.1.1","dns":"","dhcp":false,"apps":{},"dateien":{}},{"id":"g2","art":"switch","name":"Switch","x":271,"y":208,"ports":8},{"id":"g3","art":"switch","name":"Switch","x":821,"y":217,"ports":8},{"id":"g4","art":"router","name":"Vermittlungsrechner","x":539,"y":202,"nics":[{"ip":"192.168.0.1","maske":"255.255.255.0","mac":"A9:E4:EB:7D:CF:AB"},{"ip":"192.168.1.1","maske":"255.255.255.0","mac":"38:ED:75:0F:86:61"}],"gateway":"","auto":false,"routen":[]}],"kabel":[{"a":["g0",0],"b":["g2",0]},{"a":["g3",0],"b":["g1",0]},{"a":["g2",1],"b":["g4",0]},{"a":["g4",1],"b":["g3",1]}]}}
```

Erweitere das Netz:

- **R1** (der vorhandene Vermittlungsrechner) erhält eine dritte Schnittstelle `10.0.0.1` mit der Maske `255.255.255.252`.
- **R2** ist ein neuer Vermittlungsrechner mit `10.0.0.2` (Maske `255.255.255.252`, direkt mit R1 verbunden) und `192.168.2.1` (Maske `255.255.255.0`).
- Am neuen Netz hängt hinter einem Switch ein Notebook `192.168.2.20` mit Gateway `192.168.2.1`.

Schalte bei **beiden** Vermittlungsrechnern das automatische Routing aus und trage die fehlenden Wege in die Tabellen ein.

```tipp Welche Zeilen fehlen?
R1 kennt 192.168.2.0 nicht, R2 kennt 192.168.0.0 und 192.168.1.0 nicht. Das nächste Gateway ist jeweils die Adresse des anderen Vermittlungsrechners im Transfernetz.
```

```pruefen netz
geraete: router 2; rechner 3
ping: 192.168.0.10 -> 192.168.2.20; 192.168.2.20 -> 192.168.1.20; 192.168.1.20 -> 192.168.0.10
```

Warum hat das Transfernetz die Maske 255.255.255.252?

```antwort

```
