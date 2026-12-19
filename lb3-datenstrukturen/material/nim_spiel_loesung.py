# Nim-Spiel für zwei Spieler
#
# LÖSUNG zu Teil 1.1. Schreibe erst dein eigenes Programm, vergleiche dann.
#
# Auf dem Tisch liegen n Hölzer. Aaron und Berta nehmen abwechselnd
# 1, 2 oder 3 Hölzer weg. Aaron beginnt. Wer an der Reihe ist und kein
# Holz mehr nehmen kann, hat verloren.
#
# Die Aufgabe stammt aus den Musteraufgaben für die schriftliche
# Abiturprüfung im Leistungskurs Informatik in Sachsen (Aufgabe C1, Teil 1.1),
# veröffentlicht vom Sächsischen Staatsministerium für Kultus:
# https://www.schule.sachsen.de/gymnasium-4701.html


def anderer(spieler):
    if spieler == "Aaron":
        return "Berta"
    return "Aaron"


hoelzer = int(input("Wie viele Hölzer liegen zu Beginn auf dem Tisch? "))
spieler = "Aaron"                                   # Aaron beginnt

while hoelzer > 0:
    print("Es liegen", hoelzer, "Hölzer auf dem Tisch.")
    zug = int(input(spieler + ", wie viele Hölzer nimmst du? "))

    # Eingabe prüfen: nur 1 bis 3 und nicht mehr, als noch liegen
    while zug < 1 or zug > 3 or zug > hoelzer:
        print("Das geht nicht.")
        zug = int(input(spieler + ", wie viele Hölzer nimmst du? "))

    hoelzer = hoelzer - zug
    spieler = anderer(spieler)                      # der andere ist am Zug

# Wer jetzt am Zug wäre, kann kein Holz mehr nehmen.
print("Es liegt kein Holz mehr auf dem Tisch.")
print(spieler, "kann nicht mehr ziehen.", anderer(spieler), "hat gewonnen.")
