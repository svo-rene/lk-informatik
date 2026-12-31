# Datenbank für die Tanzschule

Eine Tanzschule bietet Kurse an. Zu jedem **Kurs** werden Kursnummer, Tanzstil, Wochentag und Uhrzeit gespeichert. Jeder Kurs wird von genau einer **Lehrkraft** geleitet (Personalnummer, Name, Telefon), eine Lehrkraft leitet mehrere Kurse. Jeder Kurs findet in genau einem **Saal** statt (Saalnummer, Fläche), in einem Saal finden mehrere Kurse statt.

**Kunden** (Kundennummer, Name, Geburtsdatum) melden sich zu Kursen an. Ein Kunde kann mehrere Kurse belegen, ein Kurs hat mehrere Teilnehmende. Zu jeder Anmeldung werden das Anmeldedatum gespeichert und ob bezahlt ist. Außerdem bekommt jede Lehrkraft genau einen **Chip** für das Gebäude (Chipnummer, Ausgabedatum), jeder Chip gehört genau einer Lehrkraft.

```app diagramme Leeres ER-Modell
{"offen":0,"blaetter":[{"art":"erm","name":"Tanzschule","knoten":[],"kanten":[]}]}
```

## 1. Entitäten mit Schlüsselattributen

Zeichne die fünf Entitäten mit allen Attributen und markiere die Schlüsselattribute (sie werden unterstrichen).

```pruefen diagramme
art: erm
entitaet: Kurs(Kursnummer|KursNr*, Tanzstil|Stil, Wochentag|Tag, Uhrzeit|Zeit)
entitaet: Lehrkraft|Tanzlehrkraft|Tanzlehrer(Personalnummer|PersonalNr*, Name, Telefon|Telefonnummer)
entitaet: Saal(Saalnummer|SaalNr*, Fläche)
entitaet: Kunde|Kunden|Kundin(Kundennummer|KundenNr*, Name, Geburtsdatum)
entitaet: Chip|Schlüsselchip(Chipnummer|ChipNr*, Ausgabedatum)
```

## 2. Beziehungen

Ergänze die Beziehungen mit Kardinalitäten. Bilde zu jeder beide Lesesätze. Wohin gehören Anmeldedatum und bezahlt?

```pruefen diagramme
art: erm
beziehung: Lehrkraft|Tanzlehrkraft|Tanzlehrer 1 - n Kurs
beziehung: Saal 1 - n Kurs
beziehung: Kunde|Kunden|Kundin n - m Kurs (Anmeldedatum|Datum, bezahlt)
beziehung: Lehrkraft|Tanzlehrkraft|Tanzlehrer 1 - 1 Chip|Schlüsselchip
```

## 3. Relationenmodell

Klicke auf „Umwandeln“. Warum entstehen sechs Relationen, obwohl es nur fünf Entitäten gibt? Wo steht der Fremdschlüssel der 1:1-Beziehung, und ginge es auch anders?

```antwort

```
