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
# Deine Aufgaben stehen weiter unten: "Aufgabe a" bis "Aufgabe c".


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
        # knoten: der Spielstand, bei dem du gerade ankommst
        # weg:    Liste der Hölzerzahlen vom Spielbeginn bis zum
        #         vorigen Spielstand, zum Beispiel [4, 3]
        # Zum Ausgeben eines Spielverlaufs: zeige_verlauf(weg)
        pass

    # ------------------------------------------------------------------
    # Aufgabe b (schon fertig?): Zähle, wie viele Spielverläufe es
    #            insgesamt gibt und bei wie vielen Aaron gewinnt.
    #            Teste mit n = 4, 5 und 8.
    # Aufgabe c (schon fertig?): Kann, wer am Zug ist, den Sieg
    #            erzwingen, egal wie der andere spielt? Schreibe eine
    #            Methode, die für einen Spielstand True oder False
    #            liefert. Teste mit n = 1 bis 12. Was fällt dir auf?
    # ------------------------------------------------------------------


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

# So sieht die richtige Ausgabe von aaron_gewinnt für n = 4 aus:
# 4 -> Aaron nimmt 1 -> 3 -> Berta nimmt 1 -> 2 -> Aaron nimmt 2 -> 0
# 4 -> Aaron nimmt 1 -> 3 -> Berta nimmt 2 -> 1 -> Aaron nimmt 1 -> 0
# 4 -> Aaron nimmt 2 -> 2 -> Berta nimmt 1 -> 1 -> Aaron nimmt 1 -> 0
