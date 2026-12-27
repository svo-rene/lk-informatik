export const BEISPIELE = [
  ['Zahlenraten', { 'main.py': `from random import randint

geheim = randint(1, 100)
versuche = 0
tipp = 0

while tipp != geheim:
    tipp = int(input("Dein Tipp (1 bis 100): "))
    versuche += 1
    if tipp < geheim:
        print("Zu klein")
    elif tipp > geheim:
        print("Zu groß")

print("Richtig nach", versuche, "Versuchen!")
` }],
  ['Turtle: Rosette', { 'main.py': `from turtle import *

def quadrat(laenge):
    for i in range(4):
        forward(laenge)
        right(90)

speed(0)
farben = ["red", "orange", "blue"]
for i in range(12):
    color(farben[i % 3])
    quadrat(120)
    right(30)
hideturtle()
` }],
  ['Kara sammelt Beeren', { 'main.py': `world("""
############
#@ . .  . .#
############
""")

while not treeFront():
    move()
    if onBerry():
        removeBerry()
` }],
  ['Klassen: Konten', { 'main.py': `class Konto:
    def __init__(self, inhaber, stand=0.0):
        self.inhaber = inhaber
        self.__stand = stand

    def einzahlen(self, betrag):
        self.__stand += betrag

    def auszahlen(self, betrag):
        if betrag > self.__stand:
            return False
        self.__stand -= betrag
        return True

    def get_stand(self):
        return self.__stand


class Sparkonto(Konto):
    def __init__(self, inhaber, zinssatz):
        super().__init__(inhaber)
        self.zinssatz = zinssatz

    def verzinsen(self):
        self.einzahlen(self.get_stand() * self.zinssatz / 100)


class Bank:
    def __init__(self, name):
        self.name = name
        self.konten = []

    def eroeffnen(self, konto: Konto):
        self.konten.append(konto)

    def summe(self):
        s = 0
        for k in self.konten:
            s += k.get_stand()
        return s


bank = Bank("Schulbank")
a = Konto("Ada", 100)
b = Sparkonto("Alan", 2)
bank.eroeffnen(a)
bank.eroeffnen(b)
b.einzahlen(200)
b.verzinsen()
print("Alle Konten zusammen:", bank.summe())
` }],
  ['Kürzester Weg mit heapq', { 'main.py': `import heapq

# Kürzeste Wege vom Bahnhof aus (Dijkstra). Der Heap liefert immer den nächsten Ort.
karte = {
    "Bahnhof": {"Markt": 4, "Park": 2},
    "Park": {"Markt": 1, "Schule": 7},
    "Markt": {"Schule": 3},
    "Schule": {},
}

weg = {"Bahnhof": 0}
heap = [(0, "Bahnhof")]
while heap:
    laenge, ort = heapq.heappop(heap)
    print(ort, laenge)
    for nachbar, strecke in karte[ort].items():
        neu = laenge + strecke
        if nachbar not in weg or neu < weg[nachbar]:
            weg[nachbar] = neu
            heapq.heappush(heap, (neu, nachbar))

print(weg)
` }],
  /*[p-sqlite*/ ['Datenbank mit sqlite3', { 'main.py': `import sqlite3

verbindung = sqlite3.connect("verein.db")
zeiger = verbindung.cursor()
zeiger.execute("""CREATE TABLE IF NOT EXISTS mitglied (
    nr INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    sportart TEXT)""")

name = input("Name (leer zum Beenden): ")
while name != "":
    sportart = input("Sportart: ")
    # Die Fragezeichen schützen vor SQL-Injection.
    zeiger.execute("INSERT INTO mitglied (name, sportart) VALUES (?, ?)", (name, sportart))
    name = input("Name (leer zum Beenden): ")
verbindung.commit()

for nr, name, sportart in zeiger.execute("SELECT nr, name, sportart FROM mitglied ORDER BY name"):
    print(nr, name, sportart)
verbindung.close()
` }], /*]*/
  ['Fenster: Springender Ball', { 'main.py': `import tkinter as tk

class Spiel(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Ball")
        self.feld = tk.Canvas(self, width=380, height=240, bg="white")
        self.feld.pack(padx=10, pady=10)
        self.ball = self.feld.create_oval(20, 20, 50, 50, fill="orange")
        self.dx, self.dy = 3, 2
        self.laeuft = True
        self.knopf = tk.Button(self, text="Anhalten", command=self.umschalten)
        self.knopf.pack(pady=(0, 10))
        self.bewege()

    def umschalten(self):
        self.laeuft = not self.laeuft
        self.knopf.config(text="Anhalten" if self.laeuft else "Weiter")

    def bewege(self):
        if self.laeuft:
            self.feld.move(self.ball, self.dx, self.dy)
            x1, y1, x2, y2 = self.feld.coords(self.ball)
            if x1 <= 0 or x2 >= 380:
                self.dx = -self.dx
            if y1 <= 0 or y2 >= 240:
                self.dy = -self.dy
        self.after(20, self.bewege)

Spiel().mainloop()
` }],
  ['Diagramm mit matplotlib', { 'main.py': `import matplotlib.pyplot as plt

vergleiche = []
for n in range(1, 21):
    vergleiche.append(n * (n - 1) // 2)

plt.plot(range(1, 21), vergleiche, marker="o")
plt.title("Bubblesort: Vergleiche im schlechtesten Fall")
plt.xlabel("Anzahl der Elemente")
plt.ylabel("Vergleiche")
plt.show()
` }],
  ['Rechner: leerer GUI-Entwurf', { 'main.py': '' }, { klasse: 'Rechner', titel: 'Rechteck', b: 340, h: 220, bg: '#f0f0f0', datei: 'main.py', teile: [
    { id: 'a', art: 'Label', name: 'label1', text: 'Länge in cm', x: 20, y: 20, b: 110, h: 30, links: true }, { id: 'b', art: 'Entry', name: 'laenge', x: 140, y: 20, b: 170, h: 30 }, { id: 'c', art: 'Label', name: 'label2', text: 'Breite in cm', x: 20, y: 60, b: 110, h: 30, links: true }, { id: 'd', art: 'Entry', name: 'breite', x: 140, y: 60, b: 170, h: 30 },
    { id: 'e', art: 'Button', name: 'rechnen', text: 'Flächeninhalt', x: 20, y: 110, b: 290, h: 36 }, { id: 'f', art: 'Label', name: 'ergebnis', text: '', x: 20, y: 160, b: 290, h: 36, groesse: 14, fett: true }] }],
];
