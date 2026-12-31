# Freizeitpark auswerten

```app daten Freizeitpark
{"name":"Freizeitpark","bereich":"bild","skript":"CREATE TABLE attractions (\n    attraction_id INTEGER PRIMARY KEY AUTOINCREMENT,\n    attraction_name TEXT NOT NULL,\n    description TEXT,\n    suitable_for_children BOOLEAN NOT NULL,\n    difficulty_level TEXT,\n    annual_visitors INTEGER,\n    ticket_price REAL\n);\nINSERT INTO attractions (attraction_name, description, suitable_for_children, difficulty_level, annual_visitors, ticket_price) VALUES\n('Achterbahn', 'Spannende Hochgeschwindigkeits-Achterbahn', 1, 'Mittel', 1200, 15.00),\n('Riesenrad', 'Genieße eine ruhige Fahrt und die Aussicht', 1, 'Leicht', 500, 8.50),\n('Geisterbahn', 'Gruselspaß für die ganze Familie', 1, 'Mittel', 700, 12.00),\n('Wasserpark', 'Erfrischung an heißen Tagen mit vielen Rutschen', 1, 'Leicht', 2000, 20.00),\n('Freefall Tower', 'Atemberaubender Fall aus großer Höhe', 0, 'Schwer', 1500, 18.00);\nCREATE TABLE shows (\n    show_id INTEGER PRIMARY KEY AUTOINCREMENT,\n    show_name TEXT NOT NULL,\n    show_time DATETIME NOT NULL,\n    location TEXT NOT NULL,\n    budget REAL,\n    daily_visitors INTEGER\n);\nINSERT INTO shows (show_name, show_time, location, budget, daily_visitors) VALUES\n('Feuerwerk Show', '2024-08-12 21:00', 'Main Stage', 500.00, 300),\n('Zaubershow', '2024-08-13 15:00', 'Theaterzelt', 300.00, 150),\n('Akrobatik-Show', '2024-08-14 16:30', 'Hauptbühne', 400.00, 200),\n('Parade', '2024-08-15 14:00', 'Parkstraße', 250.00, 400),\n('Comedy Show', '2024-08-16 17:30', 'Komödienzelt', 200.00, 100);\nCREATE TABLE visitors (\n    visitor_id INTEGER PRIMARY KEY AUTOINCREMENT,\n    name TEXT NOT NULL,\n    age INTEGER NOT NULL,\n    year_of_birth INTEGER\n);\nINSERT INTO visitors (name, age, year_of_birth) VALUES\n('Lena Schmidt', 25, 1998),\n('Tom Huber', 30, 1993),\n('Julia Becker', 17, 2006),\n('Peter Weber', 14, 2009),\n('Anna Meier', 22, 2001);\nCREATE TABLE tickets (\n    ticket_id INTEGER PRIMARY KEY AUTOINCREMENT,\n    visitor_id INTEGER NOT NULL,\n    ticket_type TEXT NOT NULL,\n    price REAL NOT NULL,\n    purchase_date DATE,\n    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id)\n);\nINSERT INTO tickets (visitor_id, ticket_type, price, purchase_date) VALUES\n(1, 'VIP', 50.00, '2024-08-10'),\n(2, 'Standard', 25.00, '2024-08-11'),\n(3, 'VIP', 50.00, '2024-08-12'),\n(4, 'Standard', 25.00, '2024-08-13'),\n(5, 'Standard', 25.00, '2024-08-14');\nCREATE TABLE bookings (\n    booking_id INTEGER PRIMARY KEY AUTOINCREMENT,\n    visitor_id INTEGER NOT NULL,\n    attraction_id INTEGER,\n    show_id INTEGER,\n    booking_date DATE,\n    booking_type TEXT CHECK(booking_type IN ('attraction', 'show')),\n    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id),\n    FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id),\n    FOREIGN KEY (show_id) REFERENCES shows(show_id)\n);\nINSERT INTO bookings (visitor_id, attraction_id, booking_date, booking_type) VALUES\n(1, 1, '2024-08-10', 'attraction'),\n(2, 3, '2024-08-11', 'attraction'),\n(3, 2, '2024-08-12', 'attraction'),\n(4, 5, '2024-08-13', 'attraction'),\n(5, 4, '2024-08-14', 'attraction');\n\nINSERT INTO bookings (visitor_id, show_id, booking_date, booking_type) VALUES\n(1, 1, '2024-08-10', 'show'),\n(2, 2, '2024-08-11', 'show'),\n(3, 3, '2024-08-12', 'show'),\n(4, 4, '2024-08-13', 'show'),\n(5, 5, '2024-08-14', 'show');\n","sql":"SELECT * FROM attractions;\n"}
```

Sieh dir zuerst unter „Beziehungen“ an, wie die Tabellen zusammenhängen. Schreibe dann für jede Aufgabe eine eigene Abfrage. Du kannst alle untereinander stehen lassen.

## 1. Mehr als 1000 Besucher

Gib die Namen der Attraktionen aus, die mehr als 1000 Besucher pro Jahr haben.

```pruefen daten
ergebnis: SELECT attraction_name FROM attractions WHERE annual_visitors > 1000
```

## 2. Schwierigkeitsstufen

Zähle die Attraktionen in jeder Schwierigkeitsstufe (Stufe, Anzahl).

```pruefen daten
ergebnis: SELECT difficulty_level, COUNT(*) FROM attractions GROUP BY difficulty_level
enthaelt: GROUP BY
```

## 3. Jüngster und ältester Jahrgang

Gib in einem Datensatz das kleinste und das größte Geburtsjahr der Besucher aus.

```pruefen daten
ergebnis: SELECT MIN(year_of_birth), MAX(year_of_birth) FROM visitors
```

## 4. Wer hat was gebucht?

Gib die Namen aller Besucher und die Namen der Attraktionen aus, die sie gebucht haben.

```pruefen daten
ergebnis: SELECT v.name, a.attraction_name FROM bookings b JOIN visitors v ON b.visitor_id = v.visitor_id JOIN attractions a ON b.attraction_id = a.attraction_id
enthaelt: JOIN
```

## 5. Neue Attraktion

Füge eine Attraktion „Kettenkarussell“ ein, die für Kinder geeignet ist. Welche Spalten sind Pflichtfelder (NOT NULL)?

```antwort

```

```pruefen daten
stimmt: SELECT COUNT(*) FROM attractions WHERE attraction_name = 'Kettenkarussell' AND suitable_for_children = 1 = 1 | Die Attraktion „Kettenkarussell“ ist eingetragen und für Kinder geeignet.
```
