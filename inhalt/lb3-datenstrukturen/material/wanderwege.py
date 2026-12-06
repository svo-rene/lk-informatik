# Wanderwege: Welche Tour nutzt die Zeit am besten?
#
# Das Programm liest das Wegenetz aus wanderwege.csv ein und gibt es aus.
# Deine Aufgaben stehen weiter unten: "Aufgabe a" bis "Aufgabe c".
# Lege wanderwege.csv in denselben Ordner wie diese Datei.


class Knoten:
    def __init__(self, name, minuten):
        self.name = name
        self.minuten = minuten          # Gehzeit vom vorigen Punkt
        self.kinder = []


class Baum:
    def __init__(self, name):
        self.wurzel = Knoten(name, 0)

    def einfuegen(self, eltern_name, name, minuten):
        eltern = self.finde(self.wurzel, eltern_name)
        if eltern is None:
            print(eltern_name, "gibt es nicht.")
        else:
            eltern.kinder.append(Knoten(name, minuten))

    def finde(self, knoten, name):
        if knoten.name == name:
            return knoten
        for kind in knoten.kinder:
            treffer = self.finde(kind, name)
            if treffer is not None:
                return treffer
        return None

    def ausgeben(self, knoten, ebene):
        print("    " * ebene + knoten.name, "(" + str(knoten.minuten) + " min)")
        for kind in knoten.kinder:
            self.ausgeben(kind, ebene + 1)

    # ------------------------------------------------------------------
    # Aufgabe a: Gib alle Touren aus, die höchstens limit Minuten dauern.
    #            Eine Tour führt vom Parkplatz bis zu einem Ziel (einem
    #            Punkt, von dem kein Weg mehr weiterführt).
    # ------------------------------------------------------------------
    def touren(self, knoten, bisher, limit, weg):
        # knoten: der Punkt, an dem du gerade ankommst
        # bisher: die Minuten bis zum vorigen Punkt.
        #         Bis zu diesem Punkt sind es bisher + knoten.minuten.
        # weg:    Liste der Namen vom Parkplatz bis zum vorigen Punkt
        # Zum Ausgeben einer Tour: zeige_tour(weg, zeit)
        #         zeit: die Minuten vom Parkplatz bis zum Ziel
        pass

    # ------------------------------------------------------------------
    # Aufgabe b (schon fertig?): Finde die längste Tour, die höchstens
    #            limit Minuten dauert, und gib nur diese aus.
    #            Teste auch mit dem Limit 50.
    # Aufgabe c (schon fertig?): Gib jede Tour mit den Zeiten zwischen
    #            den Stationen aus, zum Beispiel
    #            Parkplatz -> Uferweg (10 min) -> Mühle (15 min) -> Wasserfall (30 min): 55 min
    # ------------------------------------------------------------------


# ---------------------------------------------------------------------- Hilfen
def zeige_tour(weg, zeit):
    text = ""
    for name in weg:
        if text != "":
            text = text + " -> "
        text = text + name
    print(text + ": " + str(zeit) + " min")


def lade_datei(dateiname):
    datei = open(dateiname, encoding="utf-8")
    datei.readline()                                # Kopfzeile überspringen
    baum = None
    for zeile in datei:
        teile = zeile.strip().split(";")
        if baum is None:
            baum = Baum(teile[0])                   # der erste "von"-Punkt ist der Start
        baum.einfuegen(teile[0], teile[1], int(teile[2]))
    datei.close()
    return baum


# ---------------------------------------------------------------- Hauptprogramm
baum = lade_datei("wanderwege.csv")
baum.ausgeben(baum.wurzel, 0)
print()
baum.touren(baum.wurzel, 0, 55, [])        # Start am Parkplatz, 0 Minuten, leerer Weg

# So sieht die richtige Ausgabe von touren mit dem Limit 55 aus:
# Parkplatz -> Uferweg -> Mühle -> Wasserfall: 55 min
# Parkplatz -> Uferweg -> Mühle -> Bootssteg: 35 min
# Parkplatz -> Bergpfad -> Gipfel: 45 min
