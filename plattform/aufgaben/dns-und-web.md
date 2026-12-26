# Was beim Aufruf einer Webseite passiert

```app netz dns_web.fls
{"plan":{"knoten":[{"id":"g0","art":"rechner","name":"DHCP 1","x":159,"y":213,"nics":[{"ip":"192.168.0.2","maske":"255.255.255.0","mac":"83:8E:03:5E:6B:8B"}],"gateway":"192.168.0.1","dns":"192.168.2.2","dhcp":false,"apps":{},"dateien":{},"dhcpServer":{"aktiv":true,"von":"192.168.0.3","bis":"192.168.0.10","gateway":"192.168.0.1","dns":"192.168.2.2","fest":[]}},{"id":"g1","art":"rechner","name":"DHCP 2","x":722,"y":228,"nics":[{"ip":"192.168.1.2","maske":"255.255.255.0","mac":"E7:5E:3E:31:3C:B2"}],"gateway":"192.168.1.1","dns":"192.168.2.2","dhcp":false,"apps":{},"dateien":{},"dhcpServer":{"aktiv":true,"von":"192.168.1.3","bis":"192.168.1.10","gateway":"192.168.1.1","dns":"192.168.2.2","fest":[]}},{"id":"g2","art":"notebook","name":"192.168.0.4","x":58,"y":384,"nics":[{"ip":"192.168.0.4","maske":"255.255.255.0","mac":"34:06:BF:B8:98:1D"}],"gateway":"192.168.0.1","dns":"192.168.2.2","dhcp":true,"apps":{},"dateien":{}},{"id":"g3","art":"notebook","name":"192.168.0.3","x":178,"y":392,"nics":[{"ip":"192.168.0.3","maske":"255.255.255.0","mac":"7A:01:99:F2:12:A9"}],"gateway":"192.168.0.1","dns":"192.168.2.2","dhcp":true,"apps":{},"dateien":{}},{"id":"g4","art":"notebook","name":"192.168.1.3","x":654,"y":408,"nics":[{"ip":"192.168.1.3","maske":"255.255.255.0","mac":"24:69:D3:CC:41:30"}],"gateway":"192.168.1.1","dns":"192.168.2.2","dhcp":true,"apps":{},"dateien":{}},{"id":"g5","art":"notebook","name":"192.168.1.4","x":822,"y":403,"nics":[{"ip":"192.168.1.4","maske":"255.255.255.0","mac":"C5:1C:67:C3:E7:EC"}],"gateway":"192.168.1.1","dns":"192.168.2.2","dhcp":true,"apps":{"terminal":{},"browser":{}},"dateien":{}},{"id":"g6","art":"switch","name":"Switch","x":740,"y":360,"ports":8},{"id":"g7","art":"switch","name":"Switch","x":129,"y":336,"ports":8},{"id":"g8","art":"router","name":"Vermittlungsrechner","x":439,"y":308,"nics":[{"ip":"192.168.0.1","maske":"255.255.255.0","mac":"85:97:0B:A0:9B:F0"},{"ip":"192.168.1.1","maske":"255.255.255.0","mac":"BB:A9:D4:50:08:BE"},{"ip":"192.168.2.1","maske":"255.255.255.0","mac":"9E:38:1A:9B:7C:F2"},{"ip":"192.168.3.1","maske":"255.255.255.0","mac":"2F:9D:74:68:0F:B5"}],"gateway":"","auto":false,"routen":[]},{"id":"g9","art":"rechner","name":"DNS","x":344,"y":537,"nics":[{"ip":"192.168.2.2","maske":"255.255.255.0","mac":"EE:2B:2B:4E:AF:EE"}],"gateway":"192.168.2.1","dns":"","dhcp":false,"apps":{"dns":{"aktiv":true}},"dateien":{},"eintraege":[{"name":"gdp.de","typ":"A","wert":"192.168.3.2"}]},{"id":"g10","art":"rechner","name":"Web Server","x":510,"y":539,"nics":[{"ip":"192.168.3.2","maske":"255.255.255.0","mac":"0F:BB:3C:0D:5C:5B"}],"gateway":"192.168.3.1","dns":"","dhcp":false,"apps":{"webserver":{"aktiv":true}},"dateien":{"index.html":"<html>\n  <head>\n    <title>Standardseite</title>\n  </head>\n  <body bgcolor=\"#ccddff\" style=\"font-family:Verdana; text-align:center;\">\n    <h2> FILIUS - Webserver </h2>\n\n    <p>Herzlich Willkommen auf dem Webserver der Anwendung FILIUS!</p>\n\n    <p> Diese Seite wurde automatisch mit der Installation des \n      Webservers eingerichtet, es lassen sich jedoch auch \n      eigene Seiten hier unterbringen. </p>\n\n    <p align=\"center\"> <img src=\"splashscreen-mini.png\"> </p>\n\n    <p> https://www.lernsoftware-filius.de </p>\n  </body>\n</html>\n"}}],"kabel":[{"a":["g0",0],"b":["g7",0]},{"a":["g7",1],"b":["g2",0]},{"a":["g7",2],"b":["g3",0]},{"a":["g1",0],"b":["g6",0]},{"a":["g6",1],"b":["g4",0]},{"a":["g6",2],"b":["g5",0]},{"a":["g7",3],"b":["g8",0]},{"a":["g8",1],"b":["g6",3]},{"a":["g8",2],"b":["g9",0]},{"a":["g8",3],"b":["g10",0]}]}}
```

## 1. Beobachten

Starte den Aktionsmodus, öffne auf einem Notebook den Browser und rufe `gdp.de` auf. Sieh dir danach den Datenaustausch an.

Beschreibe in der richtigen Reihenfolge, mit welchen Rechnern das Notebook spricht und welche Protokolle und Ports es dabei benutzt.

```antwort

```

## 2. Eigener Name

Lege auf dem DNS-Server einen zusätzlichen A-Eintrag für `schule.local` an, der ebenfalls auf den Webserver zeigt.

## 3. Eigene Seite

Ändere auf dem Webserver die Startseite: Sie soll die Überschrift `Schule` und eine andere Hintergrundfarbe haben.

```pruefen netz
dns: 192.168.1.4 -> schule.local = 192.168.3.2
http: 192.168.1.4 -> schule.local = Schule; 192.168.1.4 -> gdp.de = Schule
```
