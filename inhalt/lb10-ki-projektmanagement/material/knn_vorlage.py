# k-Nächste-Nachbarn ohne Bibliothek
# Die Datei lieder.csv muss im selben Ordner liegen.
#
# Fertig sind: einlesen, abstand, trefferquote und die Tests ganz unten.
# Deine Aufgabe ist die Funktion vorhersage.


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


def vorhersage(training, neu, k):
    # Gibt die Klasse zurück ("ruhig" oder "tanzbar"), die unter den
    # k nächsten Nachbarn von neu am häufigsten vorkommt.
    # training: Liste von Liedern [tempo, lautstaerke, klasse]
    # neu:      ein Lied, von dem nur Tempo und Lautstärke benutzt werden
    #
    # Gehe vor wie in Beispiel 1 der Einführung: Abstand zu jedem
    # Trainingslied bestimmen, nach Abstand ordnen, bei den k nächsten
    # die Klassen zählen. k ist in den Tests immer ungerade, bei zwei
    # Klassen gibt es deshalb keinen Gleichstand.
    #
    # Kontrolle für Test 1, neues Lied (5, 5), nach Abstand geordnet:
    #     1.41 tanzbar | 2.0 ruhig | 2.0 ruhig | 2.24 tanzbar | 3.16 ruhig | ...
    # Gib deine geordnete Liste zum Vergleich mit print aus.
    #
    # Hilfe: Eine Liste aus Listen lässt sich mit sort() nach dem
    # ersten Eintrag ordnen:
    #     paare = [[3.2, "b"], [1.5, "a"]]
    #     paare.sort()          ->  [[1.5, "a"], [3.2, "b"]]
    return ""        # hier steht später deine Lösung


def trefferquote(training, pruefdaten, k):
    # Anteil der Prüfdaten, die vorhersage richtig einordnet
    richtig = 0
    for lied in pruefdaten:
        if vorhersage(training, lied, k) == lied[2]:
            richtig = richtig + 1
    return richtig / len(pruefdaten)


# ---------- Test 1: sieben Lieder, neues Lied bei (5, 5) ----------
klein = [[2, 3, "ruhig"], [3, 5, "ruhig"], [4, 2, "ruhig"], [6, 6, "tanzbar"],
         [7, 4, "tanzbar"], [8, 8, "tanzbar"], [5, 7, "ruhig"]]
print(vorhersage(klein, [5, 5], 1))        # erwartete Ausgabe: tanzbar
print(vorhersage(klein, [5, 5], 3))        # erwartete Ausgabe: ruhig
print(vorhersage(klein, [5, 5], 5))        # erwartete Ausgabe: ruhig
print(vorhersage(klein, [8, 7], 3))        # erwartete Ausgabe: tanzbar

# ---------- Test 2: 60 Lieder aus der Datei ----------
lieder = einlesen("lieder.csv")
training = lieder[0:40]
pruefdaten = lieder[40:60]
print(trefferquote(training, pruefdaten, 1))     # erwartete Ausgabe: 0.6
print(trefferquote(training, pruefdaten, 5))     # erwartete Ausgabe: 0.75
print(trefferquote(training, pruefdaten, 15))    # erwartete Ausgabe: 0.7
