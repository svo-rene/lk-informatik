# Zwei Rechner sprechen miteinander

Du baust dein erstes Netzwerk. Mit `ping` fragt ein Rechner einen anderen: „Bist du da?“

```app netz Leere Werkbank
{"plan":{"knoten":[],"kabel":[]}}
```

## 1. Aufbauen

1. Ziehe drei Rechner und einen Switch auf die Fläche.
2. Verbinde jeden Rechner über ein Kabel mit dem Switch.
3. Klicke die Rechner nacheinander an. Jeder hat schon eine IP-Adresse bekommen: Prüfe, ob sie `192.168.0.10`, `192.168.0.11` und `192.168.0.12` lauten (sonst ändere sie), und lies die Subnetzmaske ab.

```pruefen netz
geraete: rechner 3; switch 1
ping: 192.168.0.10 -> 192.168.0.11; 192.168.0.11 -> 192.168.0.12
```

## 2. Ausprobieren

Wechsle in den Aktionsmodus und öffne bei einem Rechner die Befehlszeile. Gib `ping 192.168.0.11` ein und beobachte die Pakete auf den Kabeln.

- [ ] Ich habe eine Antwort bekommen.
- [ ] Ich habe gesehen, wie der Switch das erste Paket an alle weitergibt.

Was passiert, wenn du eine Adresse anpingst, die es nicht gibt?

```antwort

```

## 3. Adresse aus einem anderen Netz

Ändere einen Rechner auf `192.168.5.12`. Kann er die anderen noch erreichen? Beschreibe, welcher Teil der IP-Adresse, der Netzanteil, bei allen gleich sein muss.

```antwort

```
