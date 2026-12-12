# Nim-Spiel: Wer nimmt das letzte Holz?
#
# Auf dem Tisch liegen n Hölzer. Aaron und Berta nehmen abwechselnd
# 1, 2 oder 3 Hölzer weg. Aaron beginnt. Wer an der Reihe ist und kein
# Holz mehr nehmen kann, hat verloren.
#
# Die Aufgabe stammt aus den Musteraufgaben für die schriftliche
# Abiturprüfung im Leistungskurs Informatik in Sachsen (Aufgabe C1),
# veröffentlicht vom Sächsischen Staatsministerium für Kultus:
# https://www.schule.sachsen.de/gymnasium-4701.html
# Dort findest du auch die Originalvorlage und die Musterlösung.
# Die Klasse Baum in dieser Datei ist eine eigene Fassung für den Kurs.
#
# Das Programm baut den Baum aller Spielverläufe auf und gibt ihn aus.
# LÖSUNG zu nim_baum.py. Schreibe erst deine eigene Methode, vergleiche dann.


class Knoten:
    def __init__(self, hoelzer, spieler):
        self.hoelzer = hoelzer          # so viele Hölzer liegen noch
        self.spieler = spieler          # wer jetzt am Zug ist
        self.kinder = []


class Baum:
    def __init__(self, n):
        self.wurzel = Knoten(n, "Aaron")
        self.baue(self.wurzel)

    def baue(self, knoten):
        for zug in [1, 2, 3]:
            if zug <= knoten.hoelzer:
                kind = Knoten(knoten.hoelzer - zug, anderer(knoten.spieler))
                knoten.kinder.append(kind)
                self.baue(kind)

    def ausgeben(self, knoten, ebene):
        print("    " * ebene + str(knoten.hoelzer), "(" + knoten.spieler + " am Zug)")
        for kind in knoten.kinder:
            self.ausgeben(kind, ebene + 1)

    # ------------------------------------------------------------------
    # Aufgabe a: Gib alle Spielverläufe aus, bei denen Aaron gewinnt.
    # ------------------------------------------------------------------
    def aaron_gewinnt(self, knoten, weg):
        weg.append(knoten.hoelzer)                      # hingehen
        if len(knoten.kinder) == 0:                     # Spiel zu Ende
            if knoten.spieler == "Berta":               # Berta kann nicht mehr ziehen
                zeige_verlauf(weg)
        else:
            for kind in knoten.kinder:                  # weitergehen
                self.aaron_gewinnt(kind, weg)
        weg.pop()                                       # zurückgehen

    # Aufgabe b: zählen. Rückgabe ist eine Liste [alle, aaron].
    def zaehle(self, knoten):
        if len(knoten.kinder) == 0:
            if knoten.spieler == "Berta":
                return [1, 1]
            return [1, 0]
        alle = 0
        aaron = 0
        for kind in knoten.kinder:
            ergebnis = self.zaehle(kind)
            alle = alle + ergebnis[0]
            aaron = aaron + ergebnis[1]
        return [alle, aaron]

    # Aufgabe c: Wer am Zug ist, kann den Sieg erzwingen, wenn es einen Zug
    # gibt, nach dem der andere ihn nicht erzwingen kann.
    def kann_gewinnen(self, knoten):
        for kind in knoten.kinder:
            if not self.kann_gewinnen(kind):
                return True
        return False                                    # auch: kein Zug mehr möglich


# ---------------------------------------------------------------------- Hilfen
def anderer(spieler):
    if spieler == "Aaron":
        return "Berta"
    return "Aaron"


def zeige_verlauf(weg):
    # weg: Liste der Hölzerzahlen, zum Beispiel [4, 3, 2, 0]
    text = str(weg[0])
    spieler = "Aaron"
    for i in range(1, len(weg)):
        genommen = weg[i - 1] - weg[i]
        text = text + " -> " + spieler + " nimmt " + str(genommen) + " -> " + str(weg[i])
        spieler = anderer(spieler)
    print(text)


# ---------------------------------------------------------------- Hauptprogramm
baum = Baum(4)
baum.ausgeben(baum.wurzel, 0)
print()
baum.aaron_gewinnt(baum.wurzel, [])        # Start beim Spielbeginn, leerer Weg


print()
for n in [3, 4, 5, 8]:
    b = Baum(n)
    print("n =", n, "-> [alle Verläufe, Aaron gewinnt] =", b.zaehle(b.wurzel))
print()
for n in range(1, 13):
    b = Baum(n)
    print("n =", n, "-> wer beginnt, kann den Sieg erzwingen:", b.kann_gewinnen(b.wurzel))
