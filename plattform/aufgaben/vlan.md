# Zwei Abteilungen an einem Switch

Vertrieb und Entwicklung hängen am selben Switch, sollen aber getrennte Netze sein. Nach Beispiel 4 aus Thema 7.6 im Kurs.

```app netz Firma ohne VLANs
{"plan":{"knoten":[{"id":"r1","art":"rechner","name":"Vertrieb 1","x":120,"y":90,"nics":[{"ip":"172.16.0.10","maske":"255.255.255.192","mac":"02:00:5E:10:00:01"}],"gateway":"172.16.0.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"r2","art":"rechner","name":"Vertrieb 2","x":120,"y":330,"nics":[{"ip":"172.16.0.11","maske":"255.255.255.192","mac":"02:00:5E:10:00:02"}],"gateway":"172.16.0.1","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"r3","art":"rechner","name":"Entwicklung 1","x":560,"y":90,"nics":[{"ip":"172.16.0.70","maske":"255.255.255.224","mac":"02:00:5E:10:00:03"}],"gateway":"172.16.0.65","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"r4","art":"rechner","name":"Entwicklung 2","x":560,"y":330,"nics":[{"ip":"172.16.0.71","maske":"255.255.255.224","mac":"02:00:5E:10:00:04"}],"gateway":"172.16.0.65","dns":"","dhcp":false,"apps":{"terminal":{}},"dateien":{}},{"id":"s1","art":"switch","name":"Switch","x":340,"y":230,"ports":8},{"id":"r5","art":"router","name":"Router","x":340,"y":60,"nics":[{"ip":"192.168.0.1","maske":"255.255.255.0","mac":"02:00:5E:20:00:07"}],"gateway":"","auto":true,"routen":[]}],"kabel":[{"a":["r1",0],"b":["s1",0]},{"a":["r2",0],"b":["s1",1]},{"a":["r3",0],"b":["s1",2]},{"a":["r4",0],"b":["s1",3]},{"a":["r5",0],"b":["s1",4]}]}}
```

## 1. Abteilungen trennen

Schalte am Switch die VLANs ein. Der Vertrieb bekommt **VLAN 10**, die Entwicklung **VLAN 20**.

```pruefen netz
vlan: Vertrieb 1 = 10; Vertrieb 2 = 10; Entwicklung 1 = 20; Entwicklung 2 = 20
ping: Vertrieb 1 -> Vertrieb 2; Entwicklung 1 -> Entwicklung 2
keinping: Vertrieb 1 -> Entwicklung 1
```

Auch ohne VLANs konnten die Abteilungen sich nicht anpingen, denn sie haben verschiedene Netzadressen. Was bringt das VLAN trotzdem? Denk an ARP-Anfragen.

```antwort

```

## 2. Der Router verbindet

Jetzt sollen sich die Abteilungen über den Router erreichen. Der Anschluss zum Router wird ein **Trunk**. Der Router bekommt zwei VLAN-Schnittstellen: 172.16.0.1 mit Maske 255.255.255.192 in VLAN 10 und 172.16.0.65 mit Maske 255.255.255.224 in VLAN 20.

```tipp Was wird aus der alten Adresse?
Die Adresse der Schnittstelle 1 selbst darf stehen bleiben. Wichtig sind nur die beiden VLAN-Schnittstellen.
```

```pruefen netz
vlan: Router = trunk
ping: Vertrieb 1 -> Entwicklung 1; Entwicklung 2 -> Vertrieb 2
```

## 3. Beobachten

Schick einen Ping vom Vertrieb zur Entwicklung und sieh dir den Datenaustausch am Router an. Wie oft läuft das Paket über den Trunk, und mit welchen VLAN-Nummern?

```antwort

```
