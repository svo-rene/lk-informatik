// Beispieldatenbanken aus dem Kurs (inhalt/lb9-datenmanagement/material).
export const BEISPIELE = [
  { name: "Schule: Kurse und Noten", sql: "-- Welche Note hat wer in welchem Kurs?\nSELECT Schueler.vorname, Schueler.name, Kurs.name AS Kurs, note\nFROM Kursnote\nJOIN Schueler ON Kursnote.s_id = Schueler.s_id\nJOIN Kurs ON Kursnote.k_id = Kurs.k_id\nORDER BY note;\n",
    skript: `CREATE TABLE Schueler (
    s_id INT NOT NULL PRIMARY KEY,
    name VARCHAR(50),
    vorname VARCHAR(50)
);
INSERT INTO Schueler (s_id, name, vorname) VALUES
(1, 'Müller', 'Lisa'),
(2, 'Schmidt', 'Max'),
(3, 'Fischer', 'Anna'),
(4, 'Weber', 'Tim'),
(5, 'Meyer', 'Sophie');
CREATE TABLE Kurs (
    k_id INT NOT NULL PRIMARY KEY,
    name VARCHAR(50)
);
INSERT INTO Kurs (k_id, name) VALUES
(1, 'Mathematik'),
(2, 'Deutsch'),
(3, 'Englisch'),
(4, 'Biologie'),
(5, 'Geschichte');
CREATE TABLE Kursnote (
    k_id INT NOT NULL,
    s_id INT NOT NULL,
    note DECIMAL(2,1),
    PRIMARY KEY (k_id, s_id),
    FOREIGN KEY (k_id) REFERENCES Kurs(k_id),
    FOREIGN KEY (s_id) REFERENCES Schueler(s_id)
);
INSERT INTO Kursnote (k_id, s_id, note) VALUES
(1, 1, 2.3),
(1, 2, 1.7),
(2, 1, 1.3),
(2, 3, 2.0),
(3, 2, 1.0),
(3, 4, 2.7),
(4, 3, 1.7),
(4, 5, 2.3),
(5, 4, 1.3),
(5, 5, 2.0);
` },
  { name: "Bibliothek", sql: "SELECT * FROM Buecher;\n",
    skript: `CREATE TABLE IF NOT EXISTS Autoren (
    AutorID INTEGER PRIMARY KEY AUTOINCREMENT,
    Vorname TEXT,
    Nachname TEXT,
    Geburtsjahr INTEGER
);
CREATE TABLE IF NOT EXISTS Buecher (
    BuchID INTEGER PRIMARY KEY AUTOINCREMENT,
    Titel TEXT,
    AutorID INTEGER,
    Erscheinungsjahr INTEGER,
    ISBN TEXT,
    FOREIGN KEY (AutorID) REFERENCES Autoren(AutorID)
);
CREATE TABLE IF NOT EXISTS Nutzer (
    NutzerID INTEGER PRIMARY KEY AUTOINCREMENT,
    Vorname TEXT,
    Nachname TEXT,
    Email TEXT,
    Registrierungsdatum TEXT
);
CREATE TABLE IF NOT EXISTS Ausleihen (
    AusleiheID INTEGER PRIMARY KEY AUTOINCREMENT,
    BuchID INTEGER,
    NutzerID INTEGER,
    Ausleihdatum TEXT,
    Rueckgabedatum TEXT,
    FOREIGN KEY (BuchID) REFERENCES Buecher(BuchID),
    FOREIGN KEY (NutzerID) REFERENCES Nutzer(NutzerID)
);
INSERT INTO Autoren (Vorname, Nachname, Geburtsjahr) VALUES
('Johann Wolfgang', 'von Goethe', 1749),
('Friedrich', 'Schiller', 1759),
('Thomas', 'Mann', 1875),
('Hermann', 'Hesse', 1877),
('Bertolt', 'Brecht', 1898),
('Franz', 'Kafka', 1883),
('Heinrich', 'Böll', 1917),
('Günter', 'Grass', 1927),
('Max', 'Frisch', 1911),
('Friedrich', 'Dürrenmatt', 1921),
('Stefan', 'Zweig', 1881),
('Erich', 'Kästner', 1899),
('Theodor', 'Fontane', 1819),
('Lion', 'Feuchtwanger', 1884),
('Elfriede', 'Jelinek', 1946);
INSERT INTO Buecher (Titel, AutorID, Erscheinungsjahr, ISBN) VALUES
('Faust', 1, 1808, '9783150000012'),
('Die Räuber', 2, 1781, '9783150000029'),
('Der Zauberberg', 3, 1924, '9783150000036'),
('Siddhartha', 4, 1922, '9783150000043'),
('Mutter Courage und ihre Kinder', 5, 1939, '9783150000050'),
('Die Verwandlung', 6, 1915, '9783150000067'),
('Ansichten eines Clowns', 7, 1963, '9783150000074'),
('Die Blechtrommel', 8, 1959, '9783150000081'),
('Homo Faber', 9, 1957, '9783150000098'),
('Der Besuch der alten Dame', 10, 1956, '9783150000104'),
('Die Welt von Gestern', 11, 1942, '9783150000111'),
('Emil und die Detektive', 12, 1929, '9783150000128'),
('Effi Briest', 13, 1895, '9783150000135'),
('Jud Süß', 14, 1925, '9783150000142'),
('Die Klavierspielerin', 15, 1983, '9783150000159'),
('Wilhelm Meisters Lehrjahre', 1, 1795, '9783150000166'),
('Kabale und Liebe', 2, 1784, '9783150000173'),
('Buddenbrooks', 3, 1901, '9783150000180'),
('Der Steppenwolf', 4, 1927, '9783150000197'),
('Leben des Galilei', 5, 1939, '9783150000203');
INSERT INTO Nutzer (Vorname, Nachname, Email, Registrierungsdatum) VALUES
('Max', 'Mustermann', 'max.mustermann@example.com', '2024-01-15'),
('Anna', 'Schmidt', 'anna.schmidt@example.com', '2024-02-20'),
('Lena', 'Weber', 'lena.weber@example.com', '2024-03-10'),
('Tim', 'Müller', 'tim.mueller@example.com', '2024-04-05'),
('Sara', 'Fischer', 'sara.fischer@example.com', '2024-05-01'),
('Laura', 'Becker', 'laura.becker@example.com', '2024-05-15'),
('Felix', 'Klein', 'felix.klein@example.com', '2024-06-01'),
('Sophie', 'Wagner', 'sophie.wagner@example.com', '2024-06-15'),
('Lukas', 'Hoffmann', 'lukas.hoffmann@example.com', '2024-07-01'),
('Emma', 'Schneider', 'emma.schneider@example.com', '2024-07-15'),
('Noah', 'Meyer', 'noah.meyer@example.com', '2024-08-01'),
('Mia', 'Wolf', 'mia.wolf@example.com', '2024-08-15'),
('Leon', 'Bauer', 'leon.bauer@example.com', '2024-09-01'),
('Hannah', 'Koch', 'hannah.koch@example.com', '2024-09-15'),
('Paul', 'Richter', 'paul.richter@example.com', '2024-10-01');
INSERT INTO Ausleihen (BuchID, NutzerID, Ausleihdatum, Rueckgabedatum) VALUES
(1, 1, '2024-09-01', '2024-09-15'),
(2, 2, '2024-09-05', '2024-09-19'),
(3, 3, '2024-09-10', '2024-09-24'),
(4, 4, '2024-09-15', '2024-09-29'),
(5, 5, '2024-09-20', '2024-10-04'),
(6, 6, '2024-09-25', '2024-10-09'),
(7, 7, '2024-09-30', '2024-10-14'),
(8, 8, '2024-10-05', '2024-10-19'),
(9, 9, '2024-10-10', '2024-10-24'),
(10, 10, '2024-10-15', '2024-10-29'),
(11, 11, '2024-10-20', '2024-11-03'),
(12, 12, '2024-10-25', '2024-11-08'),
(13, 13, '2024-10-30', '2024-11-13'),
(14, 14, '2024-11-04', '2024-11-18'),
(15, 15, '2024-11-09', '2024-11-23'),
(16, 1, '2024-11-14', '2024-11-28'),
(17, 2, '2024-11-19', '2024-12-03'),
(18, 3, '2024-11-24', '2024-12-08'),
(19, 4, '2024-11-29', '2024-12-13'),
(20, 5, '2024-12-04', '2024-12-18');
` },
  { name: "Freizeitpark", sql: "SELECT * FROM attractions;\n",
    skript: `CREATE TABLE attractions (
    attraction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    attraction_name TEXT NOT NULL,
    description TEXT,
    suitable_for_children BOOLEAN NOT NULL,
    difficulty_level TEXT,
    annual_visitors INTEGER,
    ticket_price REAL
);
INSERT INTO attractions (attraction_name, description, suitable_for_children, difficulty_level, annual_visitors, ticket_price) VALUES
('Achterbahn', 'Spannende Hochgeschwindigkeits-Achterbahn', 1, 'Mittel', 1200, 15.00),
('Riesenrad', 'Genieße eine ruhige Fahrt und die Aussicht', 1, 'Leicht', 500, 8.50),
('Geisterbahn', 'Gruselspaß für die ganze Familie', 1, 'Mittel', 700, 12.00),
('Wasserpark', 'Erfrischung an heißen Tagen mit vielen Rutschen', 1, 'Leicht', 2000, 20.00),
('Freefall Tower', 'Atemberaubender Fall aus großer Höhe', 0, 'Schwer', 1500, 18.00);
CREATE TABLE shows (
    show_id INTEGER PRIMARY KEY AUTOINCREMENT,
    show_name TEXT NOT NULL,
    show_time DATETIME NOT NULL,
    location TEXT NOT NULL,
    budget REAL,
    daily_visitors INTEGER
);
INSERT INTO shows (show_name, show_time, location, budget, daily_visitors) VALUES
('Feuerwerk Show', '2024-08-12 21:00', 'Main Stage', 500.00, 300),
('Zaubershow', '2024-08-13 15:00', 'Theaterzelt', 300.00, 150),
('Akrobatik-Show', '2024-08-14 16:30', 'Hauptbühne', 400.00, 200),
('Parade', '2024-08-15 14:00', 'Parkstraße', 250.00, 400),
('Comedy Show', '2024-08-16 17:30', 'Komödienzelt', 200.00, 100);
CREATE TABLE visitors (
    visitor_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    year_of_birth INTEGER
);
INSERT INTO visitors (name, age, year_of_birth) VALUES
('Lena Schmidt', 25, 1998),
('Tom Huber', 30, 1993),
('Julia Becker', 17, 2006),
('Peter Weber', 14, 2009),
('Anna Meier', 22, 2001);
CREATE TABLE tickets (
    ticket_id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id INTEGER NOT NULL,
    ticket_type TEXT NOT NULL,
    price REAL NOT NULL,
    purchase_date DATE,
    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id)
);
INSERT INTO tickets (visitor_id, ticket_type, price, purchase_date) VALUES
(1, 'VIP', 50.00, '2024-08-10'),
(2, 'Standard', 25.00, '2024-08-11'),
(3, 'VIP', 50.00, '2024-08-12'),
(4, 'Standard', 25.00, '2024-08-13'),
(5, 'Standard', 25.00, '2024-08-14');
CREATE TABLE bookings (
    booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id INTEGER NOT NULL,
    attraction_id INTEGER,
    show_id INTEGER,
    booking_date DATE,
    booking_type TEXT CHECK(booking_type IN ('attraction', 'show')),
    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id),
    FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id),
    FOREIGN KEY (show_id) REFERENCES shows(show_id)
);
INSERT INTO bookings (visitor_id, attraction_id, booking_date, booking_type) VALUES
(1, 1, '2024-08-10', 'attraction'),
(2, 3, '2024-08-11', 'attraction'),
(3, 2, '2024-08-12', 'attraction'),
(4, 5, '2024-08-13', 'attraction'),
(5, 4, '2024-08-14', 'attraction');

INSERT INTO bookings (visitor_id, show_id, booking_date, booking_type) VALUES
(1, 1, '2024-08-10', 'show'),
(2, 2, '2024-08-11', 'show'),
(3, 3, '2024-08-12', 'show'),
(4, 4, '2024-08-13', 'show'),
(5, 5, '2024-08-14', 'show');
` },
  { name: "Onlineshop", sql: "SELECT * FROM Produkt;\n",
    skript: `DROP TABLE IF EXISTS Bestellung;
DROP TABLE IF EXISTS Produkt;
DROP TABLE IF EXISTS Kunde;

CREATE TABLE Kunde (
    KundenNr INTEGER PRIMARY KEY,
    Name     TEXT NOT NULL,
    Ort      TEXT NOT NULL
);

CREATE TABLE Produkt (
    ProduktNr   INTEGER PRIMARY KEY,
    Bezeichnung TEXT NOT NULL,
    Preis       REAL NOT NULL
);

CREATE TABLE Bestellung (
    BestellNr INTEGER PRIMARY KEY,
    Datum     TEXT NOT NULL,
    KundenNr  INTEGER,
    FOREIGN KEY (KundenNr) REFERENCES Kunde (KundenNr)
);

INSERT INTO Kunde (KundenNr, Name, Ort) VALUES
    (1, 'Berger, Anna', 'Dresden'),
    (2, 'Kaufmann, Ben', 'Radebeul'),
    (3, 'Nowak, Clara', 'Dresden'),
    (4, 'Vogt, David', 'Meißen'),
    (5, 'Hein, Emil', 'Dresden'),
    (6, 'Sommer, Ida', 'Pirna'),
    (7, 'Roth, Jonas', 'Radebeul'),
    (8, 'Lang, Katja', 'Dresden');

INSERT INTO Produkt (ProduktNr, Bezeichnung, Preis) VALUES
    (101, 'Tastatur', 29.99),
    (102, 'Funkmaus', 19.5),
    (103, 'Monitor 24 Zoll', 149.0),
    (104, 'USB-Stick 64 GB', 9.99),
    (105, 'Headset', 59.9),
    (106, 'Webcam', 44.5),
    (107, 'Notebooktasche', 24.9),
    (108, 'Dockingstation', 119.0),
    (109, 'Mauspad', 6.5),
    (110, 'Kabeltrommel', 34.0);

INSERT INTO Bestellung (BestellNr, Datum, KundenNr) VALUES
    (5001, '2026-03-02', 1),
    (5002, '2026-03-02', 3),
    (5003, '2026-03-05', 2),
    (5004, '2026-03-09', 1),
    (5005, '2026-03-11', 5),
    (5006, '2026-03-12', 4),
    (5007, '2026-03-16', 3),
    (5008, '2026-03-18', 6),
    (5009, '2026-03-23', 7),
    (5010, '2026-03-24', 1),
    (5011, '2026-04-02', 5),
    (5012, '2026-04-07', 2);
` },
];
