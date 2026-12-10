# k-Nächste-Nachbarn ohne Bibliothek
# Die Datei lieder.csv muss im selben Ordner liegen.
#
# Fast alles ist fertig. Du liest das Programm, sagst Ausgaben vorher,
# füllst eine Lücke in vorhersage und änderst danach einzelne Stellen.
# Die Aufträge stehen in Aufgabe 10.5.8.


def einlesen(dateiname):
    # liest die Datei und gibt eine Liste von Liedern zurück,
    # jedes Lied ist eine Liste [tempo, lautstaerke, klasse]
    lieder = []
    with open(dateiname, encoding="utf-8") as datei:
        datei.readline()                      # Kopfzeile überspringen
        zeile = datei.readline()
        while zeile != "":
            teile = zeile.strip().split(";")
            lieder.append([float(teile[0]), float(teile[1]), teile[2]])
            zeile = datei.readline()
    return lieder


def abstand(p, q):
    # euklidischer Abstand zweier Lieder (nur Tempo und Lautstärke)
    summe = 0
    for i in range(2):
        summe = summe + (p[i] - q[i]) ** 2
    return summe ** 0.5


def nachbarn(training, neu, k):
    # gibt die k nächsten Nachbarn von neu zurück,
    # jeder Nachbar ist eine Liste [abstand, klasse]
    paare = []
    for lied in training:
        paare.append([abstand(lied, neu), lied[2]])
    paare.sort()                              # ordnet die Paare nach ihrem ersten Eintrag
    return paare[0:k]


def vorhersage(training, neu, k):
    # Gibt die Klasse zurück ("ruhig" oder "tanzbar"), die unter den
    # k nächsten Nachbarn von neu am häufigsten vorkommt.
    # k ist in den Tests immer ungerade, bei zwei Klassen gibt es
    # deshalb keinen Gleichstand.
    ruhig = 0
    tanzbar = 0
    for nachbar in nachbarn(training, neu, k):
        if nachbar[1] == "ruhig":
            ruhig = ruhig + 1
        else:
            tanzbar = tanzbar + 1
    # LÜCKE (Auftrag 3): Gib die Klasse zurück, die häufiger gezählt wurde.
    return ""


def trefferquote(training, pruefdaten, k):
    # Anteil der Prüfdaten, die vorhersage richtig einordnet
    richtig = 0
    for lied in pruefdaten:
        if vorhersage(training, lied, k) == lied[2]:
            richtig = richtig + 1
    return richtig / len(pruefdaten)


# ---------- Test 1: sieben Lieder, neues Lied bei (5, 5) ----------
klein = [[6, 5, "tanzbar"], [4, 6, "ruhig"], [3, 4, "ruhig"], [8, 6, "tanzbar"],
         [7, 2, "tanzbar"], [2, 2, "ruhig"], [8, 9, "tanzbar"]]
print(nachbarn(klein, [5, 5], 3))           # Auftrag 1: erst vorhersagen, dann ausführen
print(vorhersage(klein, [5, 5], 1))        # erwartete Ausgabe: tanzbar
print(vorhersage(klein, [5, 5], 3))        # erwartete Ausgabe: ruhig
print(vorhersage(klein, [5, 5], 5))        # erwartete Ausgabe: tanzbar
print(vorhersage(klein, [8, 7], 3))        # erwartete Ausgabe: tanzbar

# ---------- Test 2: 60 Lieder aus der Datei ----------
lieder = einlesen("lieder.csv")
training = lieder[0:40]
pruefdaten = lieder[40:60]
print(trefferquote(training, pruefdaten, 1))     # erwartete Ausgabe: 0.6
print(trefferquote(training, pruefdaten, 5))     # erwartete Ausgabe: 0.75
print(trefferquote(training, pruefdaten, 15))    # erwartete Ausgabe: 0.7
