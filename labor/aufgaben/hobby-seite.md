# Eine Seite über dein Hobby

Webseiten bestehen aus zwei Teilen: **HTML** beschreibt den Inhalt, **CSS** das Aussehen.

```app web Leere Seite
{"dateien":{"index.html":"<!DOCTYPE html>\n<html lang=\"de\">\n<head>\n  <meta charset=\"utf-8\">\n  <title>Meine Seite</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Meine Seite</h1>\n  <p>Hallo!</p>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n","style.css":"","script.js":""},"offen":"index.html"}
```

## 1. Inhalt ordnen

Die Seite braucht eine Überschrift, mindestens zwei Zwischenüberschriften (`h2`), einen Absatz und eine Liste mit drei Punkten.

```tipp So sieht eine Liste aus
    <ul>
      <li>erster Punkt</li>
      <li>zweiter Punkt</li>
    </ul>
```

```pruefen web
titel: ja
elemente: h1, 2 h2, p, ul, 3 li
fehlerfrei: ja
```

## 2. Aussehen

Leg in `style.css` für `body` eine Hintergrundfarbe und eine Schriftart fest, für `h1` eine Farbe.

```pruefen web
stil: body background
stil: body font-family
stil: h1 color
fehlerfrei: ja
```

## 3. Zweite Seite

Leg die Datei `mehr.html` an. Beide Seiten sollen aufeinander verlinken.

```pruefen web
datei: mehr.html
verweis: mehr.html
fehlerfrei: ja
```

```pruefen web
seite: mehr.html
elemente: h1, p
verweis: index.html
```

## 4. Trennung von Inhalt und Aussehen

Beide Seiten benutzen dieselbe Datei `style.css`. Welchen Vorteil hat das?

```antwort

```
