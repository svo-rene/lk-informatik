# Bücher suchen mit SQL

Eine kleine Bibliothek speichert Autoren, Bücher, Nutzer und Ausleihen. Mit **SQL** fragst du die Daten ab. Nach den Aufgaben 1.7.6 bis 1.7.13 aus dem Kurs.

```app daten Bibliothek
{"name":"Bibliothek","bereich":"daten","skript":"CREATE TABLE IF NOT EXISTS Autoren (\n    AutorID INTEGER PRIMARY KEY AUTOINCREMENT,\n    Vorname TEXT,\n    Nachname TEXT,\n    Geburtsjahr INTEGER\n);\nCREATE TABLE IF NOT EXISTS Buecher (\n    BuchID INTEGER PRIMARY KEY AUTOINCREMENT,\n    Titel TEXT,\n    AutorID INTEGER,\n    Erscheinungsjahr INTEGER,\n    ISBN TEXT,\n    FOREIGN KEY (AutorID) REFERENCES Autoren(AutorID)\n);\nCREATE TABLE IF NOT EXISTS Nutzer (\n    NutzerID INTEGER PRIMARY KEY AUTOINCREMENT,\n    Vorname TEXT,\n    Nachname TEXT,\n    Email TEXT,\n    Registrierungsdatum TEXT\n);\nCREATE TABLE IF NOT EXISTS Ausleihen (\n    AusleiheID INTEGER PRIMARY KEY AUTOINCREMENT,\n    BuchID INTEGER,\n    NutzerID INTEGER,\n    Ausleihdatum TEXT,\n    Rueckgabedatum TEXT,\n    FOREIGN KEY (BuchID) REFERENCES Buecher(BuchID),\n    FOREIGN KEY (NutzerID) REFERENCES Nutzer(NutzerID)\n);\nINSERT INTO Autoren (Vorname, Nachname, Geburtsjahr) VALUES\n('Johann Wolfgang', 'von Goethe', 1749),\n('Friedrich', 'Schiller', 1759),\n('Thomas', 'Mann', 1875),\n('Hermann', 'Hesse', 1877),\n('Bertolt', 'Brecht', 1898),\n('Franz', 'Kafka', 1883),\n('Heinrich', 'Böll', 1917),\n('Günter', 'Grass', 1927),\n('Max', 'Frisch', 1911),\n('Friedrich', 'Dürrenmatt', 1921),\n('Stefan', 'Zweig', 1881),\n('Erich', 'Kästner', 1899),\n('Theodor', 'Fontane', 1819),\n('Lion', 'Feuchtwanger', 1884),\n('Elfriede', 'Jelinek', 1946);\nINSERT INTO Buecher (Titel, AutorID, Erscheinungsjahr, ISBN) VALUES\n('Faust', 1, 1808, '9783150000012'),\n('Die Räuber', 2, 1781, '9783150000029'),\n('Der Zauberberg', 3, 1924, '9783150000036'),\n('Siddhartha', 4, 1922, '9783150000043'),\n('Mutter Courage und ihre Kinder', 5, 1939, '9783150000050'),\n('Die Verwandlung', 6, 1915, '9783150000067'),\n('Ansichten eines Clowns', 7, 1963, '9783150000074'),\n('Die Blechtrommel', 8, 1959, '9783150000081'),\n('Homo Faber', 9, 1957, '9783150000098'),\n('Der Besuch der alten Dame', 10, 1956, '9783150000104'),\n('Die Welt von Gestern', 11, 1942, '9783150000111'),\n('Emil und die Detektive', 12, 1929, '9783150000128'),\n('Effi Briest', 13, 1895, '9783150000135'),\n('Jud Süß', 14, 1925, '9783150000142'),\n('Die Klavierspielerin', 15, 1983, '9783150000159'),\n('Wilhelm Meisters Lehrjahre', 1, 1795, '9783150000166'),\n('Kabale und Liebe', 2, 1784, '9783150000173'),\n('Buddenbrooks', 3, 1901, '9783150000180'),\n('Der Steppenwolf', 4, 1927, '9783150000197'),\n('Leben des Galilei', 5, 1939, '9783150000203');\nINSERT INTO Nutzer (Vorname, Nachname, Email, Registrierungsdatum) VALUES\n('Max', 'Mustermann', 'max.mustermann@example.com', '2024-01-15'),\n('Anna', 'Schmidt', 'anna.schmidt@example.com', '2024-02-20'),\n('Lena', 'Weber', 'lena.weber@example.com', '2024-03-10'),\n('Tim', 'Müller', 'tim.mueller@example.com', '2024-04-05'),\n('Sara', 'Fischer', 'sara.fischer@example.com', '2024-05-01'),\n('Laura', 'Becker', 'laura.becker@example.com', '2024-05-15'),\n('Felix', 'Klein', 'felix.klein@example.com', '2024-06-01'),\n('Sophie', 'Wagner', 'sophie.wagner@example.com', '2024-06-15'),\n('Lukas', 'Hoffmann', 'lukas.hoffmann@example.com', '2024-07-01'),\n('Emma', 'Schneider', 'emma.schneider@example.com', '2024-07-15'),\n('Noah', 'Meyer', 'noah.meyer@example.com', '2024-08-01'),\n('Mia', 'Wolf', 'mia.wolf@example.com', '2024-08-15'),\n('Leon', 'Bauer', 'leon.bauer@example.com', '2024-09-01'),\n('Hannah', 'Koch', 'hannah.koch@example.com', '2024-09-15'),\n('Paul', 'Richter', 'paul.richter@example.com', '2024-10-01');\nINSERT INTO Ausleihen (BuchID, NutzerID, Ausleihdatum, Rueckgabedatum) VALUES\n(1, 1, '2024-09-01', '2024-09-15'),\n(2, 2, '2024-09-05', '2024-09-19'),\n(3, 3, '2024-09-10', '2024-09-24'),\n(4, 4, '2024-09-15', '2024-09-29'),\n(5, 5, '2024-09-20', '2024-10-04'),\n(6, 6, '2024-09-25', '2024-10-09'),\n(7, 7, '2024-09-30', '2024-10-14'),\n(8, 8, '2024-10-05', '2024-10-19'),\n(9, 9, '2024-10-10', '2024-10-24'),\n(10, 10, '2024-10-15', '2024-10-29'),\n(11, 11, '2024-10-20', '2024-11-03'),\n(12, 12, '2024-10-25', '2024-11-08'),\n(13, 13, '2024-10-30', '2024-11-13'),\n(14, 14, '2024-11-04', '2024-11-18'),\n(15, 15, '2024-11-09', '2024-11-23'),\n(16, 1, '2024-11-14', '2024-11-28'),\n(17, 2, '2024-11-19', '2024-12-03'),\n(18, 3, '2024-11-24', '2024-12-08'),\n(19, 4, '2024-11-29', '2024-12-13'),\n(20, 5, '2024-12-04', '2024-12-18');\n","sql":"SELECT Titel\nFROM Buecher;\n"}
```

## 1. Umsehen

Sieh dir unter „Daten“ die vier Tabellen an. Woran erkennt die Datenbank, wer ein Buch geschrieben hat?

```antwort

```

## 2. Titel und Jahr

Wechsle zu „SQL“. Gib von allen Büchern den Titel und das Erscheinungsjahr aus.

```pruefen daten
ergebnis: SELECT Titel, Erscheinungsjahr FROM Buecher
```

## 3. Nach 1900

Gib Titel und Erscheinungsjahr der Bücher aus, die nach 1900 erschienen sind, das älteste zuerst.

```tipp Bausteine
`WHERE` filtert Datensätze, `ORDER BY` sortiert sie. `WHERE` steht vor `ORDER BY`.
```

```pruefen daten
ergebnis: SELECT Titel, Erscheinungsjahr FROM Buecher WHERE Erscheinungsjahr > 1900 ORDER BY Erscheinungsjahr
reihenfolge: 2
```

## 4. Zählen

Wie viele Bücher hat die Bibliothek? Lass die Datenbank zählen.

```pruefen daten
ergebnis: SELECT COUNT(*) FROM Buecher
enthaelt: COUNT
```

## 5. Zwei Tabellen verbinden

Gib zu jedem Buch den Titel und den Nachnamen der Autorin oder des Autors aus.

```pruefen daten
ergebnis: SELECT Titel, Nachname FROM Buecher JOIN Autoren ON Buecher.AutorID = Autoren.AutorID
enthaelt: JOIN
```
