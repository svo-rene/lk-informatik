# Straßenbahn: Welche Haltestellen erreichst du – und nach wie vielen Halten?
#
# Das Programm baut ein vereinfachtes Liniennetz auf und gibt es aus.
# Deine Aufgabe steht weiter unten bei "Aufgabe a" und "Aufgabe b".


class Netz:
    def __init__(self):
        self.nachbarn = {}              # Name der Haltestelle -> Liste ihrer Nachbarn

    def verbinde(self, a, b):
        if a not in self.nachbarn:
            self.nachbarn[a] = []
        if b not in self.nachbarn:
            self.nachbarn[b] = []
        self.nachbarn[a].append(b)      # die Bahn fährt in beide Richtungen
        self.nachbarn[b].append(a)

    def ausgeben(self):
        for name in self.nachbarn:
            print(name, "->", self.nachbarn[name])

    # ------------------------------------------------------------------
    # Aufgabe a: Gib alle Haltestellen aus, die du von start aus erreichst,
    #            Ebene für Ebene: erst die Haltestelle selbst, dann alle,
    #            die einen Halt entfernt sind, dann zwei Halte und so weiter.
    #            Jede Haltestelle erscheint genau einmal.
    # ------------------------------------------------------------------
    def breitensuche(self, start):
        # start: Name der Haltestelle, an der du einsteigst
        # Als Schlange reicht eine Liste: hinten append, vorn pop(0).
        # Gib eine Haltestelle mit print aus, wenn du sie aus der Schlange nimmst.
        pass

    # ------------------------------------------------------------------
    # Aufgabe b (schon fertig?): Gib hinter jeder Haltestelle aus, wie viele
    #            Halte sie von start entfernt ist, zum Beispiel "Postplatz 2".
    # ------------------------------------------------------------------


# ---------------------------------------------------------------- Hauptprogramm
netz = Netz()
netz.verbinde("Albertplatz", "Neustadt")
netz.verbinde("Albertplatz", "Pirnaischer Platz")
netz.verbinde("Albertplatz", "Postplatz")
netz.verbinde("Altmarkt", "Pirnaischer Platz")
netz.verbinde("Altmarkt", "Postplatz")
netz.verbinde("Hauptbahnhof", "Pirnaischer Platz")
netz.verbinde("Hauptbahnhof", "Plauen")
netz.verbinde("Hauptbahnhof", "Postplatz")
netz.verbinde("Neustadt", "Pieschen")
netz.verbinde("Neustadt", "Postplatz")

netz.ausgeben()
print()
netz.breitensuche("Pieschen")           # Start in Pieschen
