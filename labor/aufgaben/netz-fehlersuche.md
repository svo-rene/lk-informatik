# Der Drucker antwortet nicht

Im Computerraum kann niemand drucken. Im Netz stecken **drei Fehler**. Finde sie, ohne alles neu aufzubauen.

Die Diagnose „Wo bleibt das Paket?“ und die Hinweise im Netzplan sind hier abgeschaltet: Die Fehler suchst du selbst.

```app netz Computerraum
{"plan":{"ohneHilfe":true,"knoten":[{"id":"r1","art":"rechner","name":"Lehrkraft","x":120,"y":100,"nics":[{"ip":"192.168.1.10","maske":"255.255.255.0","mac":"02:00:5E:10:00:01"}],"gateway":"192.168.1.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"r2","art":"rechner","name":"Platz 1","x":120,"y":300,"nics":[{"ip":"192.168.10.11","maske":"255.255.255.0","mac":"02:00:5E:10:00:02"}],"gateway":"192.168.1.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"r3","art":"rechner","name":"Platz 2","x":280,"y":380,"nics":[{"ip":"192.168.1.12","maske":"255.255.255.0","mac":"02:00:5E:10:00:03"}],"gateway":"192.168.1.2","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"s1","art":"switch","name":"Switch","x":280,"y":200,"ports":8},{"id":"r4","art":"router","name":"Router","x":440,"y":200,"nics":[{"ip":"192.168.1.1","maske":"255.255.255.0","mac":"02:00:5E:20:00:06"},{"ip":"10.0.0.1","maske":"255.255.255.0","mac":"02:00:5E:20:00:07"}],"gateway":"","auto":true,"routen":[]},{"id":"s2","art":"switch","name":"Switch Keller","x":580,"y":200,"ports":8},{"id":"r5","art":"rechner","name":"Drucker","x":720,"y":200,"nics":[{"ip":"10.0.0.20","maske":"255.255.255.0","mac":"02:00:5E:10:00:08"}],"gateway":"10.0.0.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}}],"kabel":[{"a":["r1",0],"b":["s1",0]},{"a":["r2",0],"b":["s1",1]},{"a":["r3",0],"b":["s1",2]},{"a":["s1",3],"b":["r4",0]},{"a":["r4",1],"b":["s2",0]}]}}
```

## 1. Untersuchen

Teste mit `ping`, wer wen erreicht. Notiere zu jedem Fehler das Gerät und die Ursache.

| Fehler | Gerät | Ursache |
| --- | --- | --- |
| 1 | | |
| 2 | | |
| 3 | | |

```antwort

```

```tipp Wo anfangen?
Arbeite dich vom Kabel nach oben: Steckt es? Passt die IP-Adresse zum Netz? Stimmt das Standard-Gateway?
```

## 2. Reparieren

Behebe die Fehler. Der Router und der Rechner der Lehrkraft sind richtig eingestellt.

```pruefen netz
ping: Lehrkraft -> Drucker; Platz 1 -> Drucker; Platz 2 -> Drucker; Platz 1 -> Platz 2
```
