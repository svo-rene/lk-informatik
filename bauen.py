"""Baut die Kurswebseite aus `inhalt/` nach `_site/`.

    python bauen.py            # baut _site/
    python bauen.py --zeigen   # baut und startet http://localhost:8000

Aufbau von inhalt/:
    kurs.json                         Titel, Reihenfolge der Lernbereiche, Bildnachweise
    <lernbereich>/bereich.json        Nummer, Titel, Kurztext, Kapitel mit Themen (Ordnernamen)
    <lernbereich>/<thema>/thema.json  Nummer, Titel, Liste der Unterseiten
    <lernbereich>/<thema>/index.html  Einführung (nur der Seiteninhalt, ohne <html>/<head>)
    <lernbereich>/<thema>/uebungen.html, vertiefung.html, weitere Zusatzseiten
    <lernbereich>/img, vid, material, notebooks   Dateien, verlinkt als ../img/… usw.
"""
import hashlib
import html
import json
import re
import os
import shutil
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
INHALT = os.path.join(HIER, "inhalt")
VORLAGE = os.path.join(HIER, "vorlage")
PLATTFORM = os.path.join(HIER, "plattform")  # Informatiklabor, eigenständige Webanwendung, liegt online unter /labor/
SITE = os.path.join(HIER, "_site")
# Verschlüsselte Unterrichtsmappe (OPAL\_unterrichtsmappe, mappe.py) – wird beim Bauen als versteckter Unterordner
# mitkopiert; Zugang: „debug-modus“ ins Themensuchfeld + Enter (seite.js).
MAPPE_SITE = os.path.join(HIER, "..", "..", "..", "_unterrichtsmappe", "_site")
MAPPE_ORDNER = "mappe-7c3e91"
# Ordner, die nur online liegen, bleiben beim Veröffentlichen erhalten. Soll einer weg, hier den Namen eintragen.
ONLINE_ENTFERNEN = set()

# Kurzadressen für den Unterricht: informatikinschule.de/<name> leitet auf eine Datei weiter.
# Für Stunden, in denen der Fundort noch nichts über das Thema verraten soll.
KURZLINKS = {
    "wanderwege": "lb3-datenstrukturen/material/wanderwege.html",
    "aschenhain": "https://svo-rene.github.io/aschenhain/",
}
# Aufgelöste Seiten (LB 9, Dez. 2026): alte Adresse -> Seite, auf der der Inhalt jetzt steht.
UMGEZOGEN = {
    "lb9-datenmanagement/1-9-sql-uebung": "../1-20-sql-uebung/uebungen.html#sql-spiele",
    "lb9-datenmanagement/1-12-uebung-modellierung": "../1-11-relationenmodell/uebungen.html",
    "lb9-datenmanagement/1-17-uebung-normalformen": "../1-16-dritte-normalform/uebungen.html",
    "lb9-datenmanagement/1-21-selbstcheck": "../3-15-selbstcheck/index.html#check-datenbanken",
    "lb9-datenmanagement/2-4-selbstcheck": "../3-15-selbstcheck/index.html#check-nosql",
    "lb9-datenmanagement/3-12-uebung-erm-daten-verarbeiten": "../3-5-bereinigen/uebungen.html",
}

# Schnellzugriff oben rechts in der Kopfzeile (Text, Adresse, Tooltip)
SCHNELLZUGRIFF = [
    ("inf7.eu", "https://inf7.eu", "inf7.eu"),
    ("Git", "https://git.inf7.eu", "Git-Server"),
    ("Jupyter", "https://jupyterlite.inf7.eu", "JupyterLite im Browser"),
    ("beste.schule", "https://beste.schule", "beste.schule"),
    ("Schullogin", "https://www.schullogin.de", "Schullogin (OPAL, LernSax …)"),
    ("Abitur", "https://www.schule.sachsen.de/gymnasium-4701.html", "Abitur in Sachsen: Operatoren, Hinweise, Musteraufgaben und alte Prüfungen (Kultusministerium)"),
]


def aufzaehlung(namen):
    """„A“, „A und B“, „A, B und C“."""
    return " und ".join(namen) if len(namen) < 3 else ", ".join(namen[:-1]) + " und " + namen[-1]


def lies_json(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def lies(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def schreibe(p, text):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def e(s):
    return html.escape(s, quote=True)


SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{}</svg>'
SVG_LUPE = SVG.format('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')
SVG_MENUE = SVG.format('<path d="M4 6h16M4 12h16M4 18h16"/>')
SVG_MOND = SVG.format('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')
SVG_SONNE = SVG.format('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')


# ---------------------------------------------------------------------------
def laden():
    kurs = lies_json(os.path.join(INHALT, "kurs.json"))
    bereiche = []
    for slug in kurs["bereiche"]:
        b = lies_json(os.path.join(INHALT, slug, "bereich.json"))
        b["slug"] = slug
        b["alle_themen"] = []
        for k in b["kapitel"]:
            themen = []
            for t in k["themen"]:
                m = lies_json(os.path.join(INHALT, slug, t, "thema.json"))
                m["slug"] = t
                m["bereich"] = b
                themen.append(m)
                b["alle_themen"].append(m)
            k["themen_meta"] = themen
        kapitel_nummern(b)
        bereiche.append(b)
    return kurs, bereiche


def themenname(t):
    return (t["nr"] + " " if t["nr"] else "") + t["titel"]


def kapitel_nummern(b):
    """Nummer vor jedem Kapitel: „nr“ aus bereich.json, sonst gemeinsamer Anfang der Themennummern
    (2.1.2 … 2.1.8 → 2.1), wenn der je Kapitel verschieden ist, sonst erste–letzte Themennummer (3.4–3.6b)."""
    def anfang(k):
        teile = [t["nr"].split(".") for t in k["themen_meta"] if t.get("nr")]
        if not teile:
            return ""
        n = min(len(x) for x in teile) - 1
        gem = []
        for i in range(n):
            if all(x[i] == teile[0][i] for x in teile):
                gem.append(teile[0][i])
            else:
                break
        return ".".join(gem)
    anf = [anfang(k) for k in b["kapitel"]]
    eindeutig = all(anf) and len(set(anf)) == len(anf)
    for k, a in zip(b["kapitel"], anf):
        if k.get("nr"):
            k["nr_anzeige"] = k["nr"]
        elif k.get("ohne_nr"):      # Themennummern nicht fortlaufend
            k["nr_anzeige"] = ""
        elif eindeutig:
            k["nr_anzeige"] = a
        else:
            nrs = [t["nr"] for t in k["themen_meta"] if t.get("nr")]
            k["nr_anzeige"] = "" if not nrs else nrs[0] if len(nrs) == 1 else f"{nrs[0]}–{nrs[-1]}"


# ---------------------------------------------------------------------------
def paket_marke(k, t):
    """Arbeitspaket zum Thema („pakete“ beim Kapitel in bereich.json)."""
    text = k.get("pakete", {}).get(t["slug"])
    return f' <span class="marke-klein m-paket">{e(text)}</span>' if text else ""


def seitenleiste(bereiche, root, aktiv_bereich=None, aktiv_thema=None):
    z = ['<nav class="leiste" id="leiste" aria-label="Lernbereiche">',
         '<div class="suche">' + SVG_LUPE + '<input type="search" id="filter" placeholder="Thema suchen …" aria-label="Thema suchen"></div>',
         f'<a class="leiste-start{" aktiv" if aktiv_bereich is None else ""}" href="{root}index.html">Überblick</a>']
    for b in bereiche:
        offen = " open" if aktiv_bereich is b else ""
        z.append(f'<details class="lb"{offen}><summary><span class="lb-nr">{e(b["nr"])}</span> {e(b["titel"])}</summary>'
                 '<div class="lb-inhalt">')
        z.append(f'<a class="lb-uebersicht{" aktiv" if aktiv_bereich is b and aktiv_thema is None else ""}" '
                 f'href="{root}{b["slug"]}/index.html">Überblick {e(b["titel"])}</a>')
        for i, k in enumerate(b["kapitel"]):
            z.append(f'<details class="kap-gruppe" data-kap="{b["slug"]}:{i}"{" open" if aktiv_thema in k["themen_meta"] else ""}>'
                     f'<summary class="kap"><span class="kap-nr">{e(k["nr_anzeige"])}</span> {e(k["titel"])}</summary><ul>')
            for t in k["themen_meta"]:
                cls = ' class="aktiv" aria-current="page"' if t is aktiv_thema else ""
                z.append(f'<li><a{cls} href="{root}{b["slug"]}/{t["slug"]}/index.html">'
                         f'<span class="t-nr">{e(t["nr"])}</span> {e(t["titel"])}{paket_marke(k, t)}</a></li>')
            z.append("</ul></details>")
        z.append("</div></details>")
    links = "".join(f'<a href="{e(url)}" target="_blank" rel="noopener">{e(text)}</a>' for text, url, _ in SCHNELLZUGRIFF)
    z.append(f'<div class="leiste-links"><span class="schnell-titel">Oft benötigte Links</span>{links}</div>')
    z.append("</nav>")
    return "\n".join(z)


def hauptnav(root, aktiv=None):
    """Die drei Bereiche der Seite in der Kopfzeile. Kurs ist an, sobald man in einem Lernbereich ist."""
    kurs = aktiv not in (None, "labor", "spiele")
    punkte = (("Kurs", root + "index.html#lernbereiche", kurs), ("Labor", root + "labor/index.html", aktiv == "labor"),
              ("Spiele", root + "spiele.html", aktiv == "spiele"))
    return '<nav class="hauptnav" aria-label="Bereiche">' + "".join(
        f'<a href="{u}"{" class=aktiv aria-current=true" if an else ""}>{n}</a>' for n, u, an in punkte) + "</nav>"


def schnellzugriff():
    """Oft benötigte Links, aufklappbar in der Kopfzeile (auf dem Handy unten in der Seitenleiste)."""
    links = "".join(f'<a href="{e(url)}" target="_blank" rel="noopener" title="{e(tip)}">{e(text)}</a>'
                    for text, url, tip in SCHNELLZUGRIFF)
    return (f'<details class="schnell-menue"><summary class="knopf-rund">Links</summary>'
            f'<div class="schnell-liste"><span class="schnell-titel">Oft benötigte Links</span>{links}</div></details>')


def geruest(kurs, bereiche, root, titel, inhalt, aktiv_bereich=None, aktiv_thema=None, toc=False, breit=False):
    return f"""<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titel) if titel == kurs["titel"] else e(titel) + " – " + e(kurs["titel"])}</title>
<script>try{{var t=localStorage.getItem("thema");if(t)document.documentElement.setAttribute("data-theme",t)}}catch(e){{}}if(/[?&]vollseite/.test(location.search))document.documentElement.classList.add("vollseite");if(/[?&]eingebettet/.test(location.search)){{document.documentElement.classList.add("eingebettet");document.documentElement.setAttribute("data-theme","light");document.addEventListener("DOMContentLoaded",function(){{var l=document.querySelectorAll("a:not([target])");for(var i=0;i<l.length;i++)l[i].target="_top"}})}}</script>
<link rel="stylesheet" href="{root}assets/inhalt.css">
<link rel="stylesheet" href="{root}assets/seite.css">
<link rel="icon" href="{root}assets/icon.svg" type="image/svg+xml">
</head>
<body class="{"mit-toc" if toc else "breit" if breit else ""}" data-root="{root}">
<header class="kopf">
  <button class="menue-knopf" id="menue-knopf" aria-controls="leiste" aria-expanded="false">{SVG_MENUE}<span>Themen</span></button>
  <a class="marke" href="{root}index.html" aria-label="{e(kurs["titel"])} – Startseite"><span class="marke-wort">Informatik in Schule<span class="cursor" aria-hidden="true">_</span></span></a>
  {hauptnav(root, aktiv_bereich)}
  <div class="kopf-rechts">
    {schnellzugriff()}
    <button class="knopf-rund" id="thema-knopf" title="Hell oder dunkel" aria-label="Hell oder dunkel umschalten">
      <span class="thema-dunkel">{SVG_MOND}</span><span class="thema-hell">{SVG_SONNE}</span>
    </button>
  </div>
</header>
<div class="rahmen">
{seitenleiste(bereiche, root, aktiv_bereich, aktiv_thema)}
<div class="haupt-rahmen">
<main class="haupt" id="inhalt">
{inhalt}
</main>
{'<aside class="toc" id="toc" aria-label="Auf dieser Seite"></aside>' if toc else ""}
</div>
</div>
<footer class="fuss">
  <span>© 2026 René Richter · Inhalte: CC BY 4.0</span>
  <a href="{root}hinweise.html">Hinweise, Lizenzen und Bildnachweise</a>
  <a href="{root}impressum.html">Impressum</a>
  <a href="{root}datenschutz.html">Datenschutz</a>
</footer>
<script src="{root}assets/prism.js"></script>
<script src="{root}assets/seite.js"></script>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# Werkzeugseite: füllt sich beim Bauen von selbst aus den Inhalten
#  - interaktive Zusatzseiten (thema.json: "zusatz": true, optional "beschreibung")
#    "versteckt": true = wird gebaut, hat aber keinen eigenen Reiter (verlinkt von der Sammelseite "sammel": true)
#  - Sortierlabor (<div class="sortierlabor" data-verfahren="…">)
#  - eingebettete Übungen von LearningApps und H5P (<iframe>)
#  - Lernspiele aus kurs.json ("lernspiele")
VERFAHREN = {"bubble": "Bubblesort", "insertion": "Insertionsort", "selection": "Selectionsort",
             "merge": "Mergesort", "mergeteil": "Mergesort", "quick": "Quicksort", "quickinplace": "Quicksort",
             "rennen": "Verfahren im Rennen vergleichen", "hochrechner": "Laufzeit hochrechnen"}


def _klartext(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def _titel_davor(s, pos):
    """Titel der Aufgabe, in der eine eingebettete Übung steckt (leer, wenn sie frei auf der Seite steht)."""
    kandidaten = list(re.finditer(r"<summary[^>]*>(.*?)</summary>", s[:pos], re.S))
    if not kandidaten or "</details>" in s[kandidaten[-1].end():pos]:
        return ""
    t = _klartext(kandidaten[-1].group(1))
    t = re.sub(r"\s*(AFB\s*[I/]+.*|einfach|komplex)$", "", t)
    t = re.sub(r"^(Aufgabe|Beispiel)\s*[\d.]*\s*:?\s*", "", t)
    return re.sub(r"\s*\((LearningApps|H5P)\)\s*$", "", t).strip()


def werkzeuge_sammeln(bereiche):
    """Eigene interaktive Werkzeuge: Zusatzseiten (außer Übungsstunden) und das Sortierlabor (einmal, mit allen Verfahren).
    Eingebettete LearningApps/H5P bleiben auf ihren Themenseiten und stehen hier nicht."""
    je_bereich = []
    for b in bereiche:
        liste, labor = [], None
        for t in b["alle_themen"]:
            for s in t["seiten"]:
                pfad = os.path.join(INHALT, b["slug"], t["slug"], s["datei"])
                roh = lies(pfad)
                link = f'{b["slug"]}/{t["slug"]}/{s["datei"]}'
                thema = f'{t["nr"]} {t["titel"]}'
                if s.get("zusatz") and not s.get("sammel") and "übung" not in s["titel"].lower():
                    text = s.get("beschreibung")
                    if not text:
                        m = re.search(r"<p[^>]*>(.*?)</p>", roh, re.S)
                        text = _klartext(m.group(1)) if m else ""
                        if len(text) > 200:
                            text = text[:200].rsplit(" ", 1)[0] + " …"
                    liste.append({"art": "Simulation", "titel": s["titel"], "text": text, "link": link, "thema": thema,
                                  "bild": slug_klein_bindestrich(s["titel"])})
                for v in re.findall(r'class="sortierlabor"[^>]*data-verfahren="([^"]+)"', roh):
                    if labor is None:
                        labor = {"art": "Labor", "titel": "Sortierlabor", "verfahren": [], "link": "sortierlabor.html",
                                 "thema": thema, "bild": "sortierlabor"}
                        liste.append(labor)
                    for x in v.split(","):
                        name = VERFAHREN.get(x.strip(), x.strip())
                        if name not in labor["verfahren"]:
                            labor["verfahren"].append(name)
        if labor:
            labor["text"] = ("Sortieren Schritt für Schritt: Du sagst vorher, was passiert, und siehst Vergleiche und Vertauschungen. "
                             "Mit Bubblesort, Insertionsort, Selectionsort, Mergesort und Quicksort.")
        if liste:
            je_bereich.append((b, liste))
    return je_bereich


def slug_klein_bindestrich(s):
    s = s.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# Apps im Informatiklabor: Name, Beschreibung, Farbe, Schriftfarbe (wie in plattform/js/apps.js).
# Bilder: vorlage/labor/<app>.svg und zeichen-<app>.svg, erzeugt aus plattform/js/bilder.js.
LABOR_APPS = {
    "bloecke": ("Blöcke", "Programme aus Blöcken und eigene Spiele", "#ff92bb", "#380b20"),
    "python": ("Python", "Programmieren mit Debugger, Turtle und Fenstern", "#2a50d8", "#fff"),
    "web": ("Webseiten", "Seiten mit HTML, CSS und JavaScript", "#86d6f2", "#06283a"),
    "zahlen": ("Zahlen", "Zahlen, Zeichen und Bilder als Bits", "#bfdc4f", "#1b2400"),
    "logik": ("Logik", "Schaltungen, Wahrheitstabellen und KV-Diagramme", "#d63f1a", "#fff"),
    "rechner": ("Modellrechner", "Assembler und Prozessor Takt für Takt", "#6a4fd0", "#fff"),
    "netz": ("Netzwerke", "Rechner verkabeln und Pakete beobachten", "#0b5a5e", "#fff"),
    "krypto": ("Verschlüsseln", "Von Cäsar bis RSA, mit Knacken", "#232836", "#fff"),
    "daten": ("Datenbank", "SQLite-Datenbanken und SQL-Abfragen", "#5b1f4d", "#fff"),
    "diagramme": ("Diagramme", "ER-Modell, Klassen, Struktogramm, Gantt", "#1f7a4d", "#fff"),
    "automaten": ("Automaten", "Automaten, Grammatiken und reguläre Ausdrücke", "#ffc629", "#1d1600"),
    "ki": ("KI", "Modelle mit eigenen Daten trainieren", "#ff9c40", "#2b1300"),
}
# Themen, zu denen eine App passt (Anfang des Themenordners). Aufgaben aus plattform/aufgaben/liste.json kommen von selbst dazu.
LABOR_THEMEN = {
    "lb1-technische-informatik": {"zahlen": "1-1 1-2 1-3 1-4", "rechner": "4-1 4-2", "logik": "2-2 2-4 2-6 3-1 3-2 3-3 3-4 3-5 3-6 3-7 3-8"},
    "lb2-programmieren-algorithmen": {"python": "2-1-3 2-1-4 2-1-5 2-1-6 2-1-7 2-2-7", "diagramme": "2-2-6"},
    "lb3-datenstrukturen": {"diagramme": "3-4 3-5"},
    "lb4-oop-softwareentwicklung": {"python": "4-3 4-4 4-5 4-6 4-10 4-11", "diagramme": "4-3 4-8 4-9 4-10"},
    "lb6-sprachen-automaten": {"automaten": "6-3 6-4 6-6 6-7 6-8 6-9 6-10 6-11 6-12 6-13", "diagramme": "6-5"},
    "lb7-rechnernetze": {"netz": "7-2 7-5 7-6 7-7 7-8 7-10 7-13 7-14 7-15 7-16 7-17"},
    "lb8-informationssicherheit": {"krypto": "8-3 8-4 8-5 8-6 8-7 8-8 8-9 8-10 8-12 8-13"},
    "lb9-datenmanagement": {"daten": "1-3 1-4 1-5 1-6 1-7 1-8 1-11-1-11-1 1-19 1-20 3-7", "diagramme": "1-10 1-11-relationenmodell"},
    "lb10-ki-projektmanagement": {"diagramme": "10-2", "ki": "11-3 11-4 11-5 11-6 11-7 11-8"},
}


def labor_zeichen(app):
    return lies(os.path.join(VORLAGE, "labor", f"zeichen-{app}.svg")).strip()


def labor_zuordnen(bereiche):
    """Jedem Thema seine Labor-Apps (t["labor"]) und Labor-Aufgaben (t["labor_aufgaben"]: Aufgabennummer -> Aufgabe) geben.
    Die Nummern stehen in liste.json bei „thema“ („LB 6: Aufgaben 6.7.1 bis 6.7.3“) oder, für Klassenstufen, bei „kurs“."""
    for b in bereiche:
        for t in b["alle_themen"]:
            t["labor"], t["labor_aufgaben"] = [], {}
        for app, anfaenge in LABOR_THEMEN.get(b["slug"], {}).items():
            for a in anfaenge.split():
                treffer = [t for t in b["alle_themen"] if t["slug"] == a or t["slug"].startswith(a + "-")]
                if len(treffer) != 1:
                    sys.exit(f'LABOR_THEMEN: „{a}“ in {b["slug"]} passt auf {len(treffer)} Themen')
                treffer[0]["labor"].append(app)
    for a in lies_json(os.path.join(PLATTFORM, "aufgaben", "liste.json")):
        m = re.match(r"LB (\d+): Aufgaben? (.+)", a.get("kurs") or a["thema"])
        if not m:
            continue
        nummern = []
        for von, bis in re.findall(r"([\d.]*\d)(?: bis ([\d.]*\d))?", m[2]):
            kopf, _, letzte = von.rpartition(".")
            nummern += [f"{kopf}.{i}" for i in range(int(letzte), int((bis or von).rpartition(".")[2]) + 1)]
        # LB 2/3, 4/5 und 10/11 liegen je in einem Ordner: Die Nummer muss es in genau einem passenden Lernbereich geben.
        lb = {"5": "4", "11": "10"}.get(m[1], m[1])
        gefunden = False
        for b in bereiche:
            if not b["slug"].startswith(f"lb{lb}-"):
                continue
            for t in b["alle_themen"]:
                roh = "".join(lies(os.path.join(INHALT, b["slug"], t["slug"], s["datei"])) for s in t["seiten"])
                for n in nummern:
                    if re.search(r"<summary[^>]*>\s*(?:<[^>]+>\s*)*Aufgabe\s+" + re.escape(n) + r"(?![\d.]*\d)", roh):
                        t["labor_aufgaben"][n] = a
                        gefunden = True
                        if a["app"] not in t["labor"]:
                            t["labor"].append(a["app"])
        if not gefunden:
            sys.exit(f'plattform/aufgaben/liste.json: Kursaufgabe zu „{a["titel"]}“ ({a.get("kurs") or a["thema"]}) nicht gefunden')


def labor_zeile(t, root):
    """Schmale Zeile unter den Reitern: passende Apps und wie viele Aufgaben des Themas im Labor liegen."""
    if not t["labor"]:
        return ""
    knoepfe = "".join(f'<a class="labor-knopf" href="{root}labor/index.html#{a}" target="_blank" rel="noopener" style="--k:{LABOR_APPS[a][2]};--ki:{LABOR_APPS[a][3]}">'
                      f'{labor_zeichen(a)}{LABOR_APPS[a][0]}</a>' for a in t["labor"])
    n = len(t["labor_aufgaben"])
    text = "" if not n else f'<span class="labor-info">{"Eine Aufgabe" if n == 1 else f"{n} Aufgaben"} dieses Themas kannst du dort lösen und prüfen lassen.</span>'
    return f'<div class="labor-zeile"><span class="labor-titel">Im Labor</span>{knoepfe}{text}</div>'


def labor_knoepfe(roh, t, root):
    """„Im Labor lösen“ gleich unter der Überschrift jeder Kursaufgabe, die es auch im Labor gibt."""
    schon = {}

    def ergaenze(m):
        n = re.match(r"Aufgabe\s+([\d.]*\d)", _klartext(m[1]))
        a = t["labor_aufgaben"].get(n[1]) if n else None
        if not a:
            return m[0]
        schon[a["slug"]] = schon.get(a["slug"], 0) + 1
        viele = sum(x is a for x in t["labor_aufgaben"].values()) > 5      # lange Aufgabenreihe: einmal je Seite genügt
        if viele and schon[a["slug"]] > 1:
            return m[0]
        name, _, k, ki = LABOR_APPS[a["app"]]
        return (m[0] + f'\n<p class="im-labor"><a class="labor-knopf" href="{root}labor/index.html#aufgabe-{a["slug"]}" target="_blank" rel="noopener" style="--k:{k};--ki:{ki}">'
                f'{labor_zeichen(a["app"])}Im Labor lösen</a> <span class="labor-info">{"Die ganze Aufgabenreihe" if viele else "Aufgabe"} und {name} nebeneinander, mit Prüfung</span></p>')
    return re.sub(r"<summary[^>]*>(.*?)</summary>", ergaenze, roh, flags=re.S) if t["labor_aufgaben"] else roh


def sortierlaborseite(kurs, bereiche):
    """Das Sortierlabor mit allen Verfahren auf einer Seite (auf den Themenseiten steckt jeweils nur ein Verfahren)."""
    inhalt = """<p class="pfad"><a href="index.html">Überblick</a> › <a href="labor/index.html">Labor</a> › Sortierlabor</p>
<h1>Sortierlabor</h1>
<div id="seiteninhalt">
<div class="sortierlabor" data-verfahren="bubble" data-auswahl="bubble,insertion,selection,merge,quick" data-liste="5, 2, 9, 3, 4, 6"></div>
<h2>Verfahren im Rennen</h2>
<div class="sortierlabor" data-verfahren="rennen"></div>
</div>
<script src="lb2-programmieren-algorithmen/sortierlabor.js" defer></script>"""
    return geruest(kurs, bereiche, "", "Sortierlabor", inhalt, aktiv_bereich="labor")


def spieleseite(kurs, bereiche):
    """Alle Spiele an einem Ort: große Lernspiele (kurs.json), kurze Spiele von Themenseiten, Sammlungen aus dem Netz."""
    namen = {}
    for b in bereiche:
        namen.setdefault(b["nr"], b["titel"])
    namen["LB 2/3"], namen["LB 4/5"] = "Programmieren", "OOP"
    benutzt = []

    def merke(lb):
        for x in lb:
            if x not in benutzt:
                benutzt.append(x)
        return " ".join(x.replace(" ", "") for x in lb)
    gross = []
    for p in kurs.get("lernprojekte") or []:
        lb = re.findall(r"LB \d+(?:/\d+)?", p.get("bereich", "")) or ["alle"]
        bild, alt = p["bilder"][0]
        gross.append(f"""<article class="karte spiel" data-lb="{merke(lb)}"><img class="karte-bild" src="assets/projekte/{e(bild)}" alt="{e(alt)}" width="800" height="500">
  <span class="karte-nr">{"Fragen zu allen Lernbereichen" if lb == ["alle"] else e(aufzaehlung([namen.get(x, x) for x in lb]))}</span>
  <h3 class="karte-titel"><a href="{e(p["url"])}" target="_blank" rel="noopener">{e(p["titel"])}</a></h3>
  <span class="karte-text">{e(p.get("aufhaenger", ""))}</span>
  <a class="karte-mehr" href="projekte.html#{slug_klein_bindestrich(p["titel"])}">Mehr zum Spiel</a>
</article>""")
    klein, netz = [], []
    for b, liste in werkzeuge_sammeln(bereiche):
        for w in liste:
            if not w["titel"].startswith("Spiel"):
                continue
            if w["link"].endswith("netz-spiele.html"):
                netz.append(f'<li data-lb="{merke([b["nr"]])}"><a href="{w["link"]}">{e(w["thema"].split(" ", 1)[1])}</a><span>{e(w["text"])}</span></li>')
            else:
                klein.append(f"""<article class="karte spiel klein" data-lb="{merke([b["nr"]])}"><img class="karte-bild" src="assets/werkzeuge/{w["bild"]}.webp" alt="" loading="lazy" width="800" height="500">
  <h3 class="karte-titel"><a href="{w["link"]}">{e(re.sub(r"^Spiel: ", "", w["titel"]))}</a></h3>
  <span class="karte-text">{e(w["text"])}</span>
</article>""")
    knoepfe = '<button type="button" data-lb="" aria-pressed="true">Alle</button>' + "".join(
        f'<button type="button" data-lb="{x.replace(" ", "")}" aria-pressed="false">{"Alle Lernbereiche" if x == "alle" else e(namen.get(x, x))}</button>'
        for x in sorted(benutzt, key=lambda x: (x == "alle", list(namen).index(x) if x in namen else 99)))
    inhalt = f"""<h1>Spiele</h1>
<p class="unterzeile">Kursinhalte üben, ohne dass es sich wie Üben anfühlt. Alles läuft im Browser, ohne Anmeldung.</p>
<div class="spielfilter" role="group" aria-label="Nach Lernbereich filtern">{knoepfe}</div>
<section class="spielgruppe"><h2>Große Lernspiele</h2>
<div class="karten karten-bild">{"".join(gross)}</div></section>
<section class="spielgruppe"><h2>Kurze Spiele zu einem Thema</h2>
<div class="karten karten-klein">{"".join(klein)}</div></section>
<section class="spielgruppe"><h2>Aus dem Netz</h2>
<p>Fremde Spiele und Demos, je mit Anleitung und einer Aufgabe zum Thema.</p>
<ul class="netzliste">{"".join(netz)}</ul></section>
<p class="werkzeug-hinweis"><a href="projekte.html#rueckmeldung">Rückmeldung zu den Lernspielen geben</a></p>
<script>
document.querySelector(".spielfilter").addEventListener("click", function (ev) {{
  var k = ev.target.closest("button"); if (!k) return;
  this.querySelectorAll("button").forEach(function (b) {{ b.setAttribute("aria-pressed", b === k); }});
  document.querySelectorAll(".spielgruppe").forEach(function (g) {{
    var da = 0;
    g.querySelectorAll("[data-lb]").forEach(function (s) {{ s.hidden = !!k.dataset.lb && s.dataset.lb.split(" ").indexOf(k.dataset.lb) < 0; if (!s.hidden) da++; }});
    g.hidden = !da;
  }});
}});
</script>"""
    return geruest(kurs, bereiche, "", "Spiele", inhalt, aktiv_bereich="spiele", breit=True)


def projekteseite(kurs, bereiche):
    """Lernprojekte: eigene Spiele zum Kurs (kurs.json: "lernprojekte"), je mit Bildern, Spielbeschreibung, Inhalt, Lernziel und didaktischem Hintergrund."""
    teile = []
    for p in kurs.get("lernprojekte") or []:
        bilder = "".join(
            f'<a href="assets/projekte/{e(d)}" target="_blank" rel="noopener"><img src="assets/projekte/{e(d)}" alt="{e(alt)}" '
            f'title="{e(alt)}" loading="lazy" width="800" height="500"></a>' for d, alt in p.get("bilder", []))
        didaktik = ""
        if p.get("didaktik"):
            punkte = "".join(f"<div><dt>{e(b)}</dt><dd>{e(t)}</dd></div>" for b, t in p["didaktik"])
            didaktik = f'<details class="projekt-didaktik"><summary>Warum das Spiel so gebaut ist</summary><dl>{punkte}</dl></details>'
        merkmale = "".join(f"<li>{e(m)}</li>" for m in p.get("merkmale", []))
        teile.append(f"""<section class="projekt" id="{slug_klein_bindestrich(p["titel"])}">
  <div class="projekt-kopf">
    <div><span class="karte-nr">{e(p.get("bereich", ""))}</span><h2>{e(p["titel"])}</h2></div>
    <a class="projekt-los" href="{e(p["url"])}" target="_blank" rel="noopener">Spielen ↗</a>
  </div>
  <p class="projekt-aufhaenger">{e(p.get("aufhaenger", ""))}</p>
  <div class="projekt-galerie">{bilder}</div>
  <div class="projekt-text">
    <p>{e(p.get("worum", ""))}</p>
    <ul class="projekt-merkmale">{merkmale}</ul>
  </div>
  <dl class="projekt-lernen">
    <div><dt>Inhalt</dt><dd>{e(p.get("inhalt", ""))}</dd></div>
    <div><dt>Lernziel</dt><dd>{e(p.get("ziel", ""))}</dd></div>
  </dl>
  {didaktik}
  <p class="projekt-fuss">{e(p.get("fuss", "läuft im Browser"))}</p>
</section>""")
    inhalt = f"""<p class="pfad"><a href="spiele.html">Spiele</a> › Lernspiele im Einzelnen</p>
<h1>Lernspiele im Einzelnen</h1>
<p class="unterzeile">Spiele, die für diesen Kurs entstanden sind. Sie üben die Inhalte des Kurses auf andere Weise: mit Fragen mitten im Spiel oder mit Programmieren als Spielmechanik. Unter „Warum das Spiel so gebaut ist“ steht jeweils, welche didaktischen Ideen dahinterstecken.</p>
{"".join(teile)}
<p class="werkzeug-hinweis">Die Spiele liegen auf eigenen Seiten und öffnen sich in einem neuen Tab. Ein Klick auf ein Bild zeigt es groß.</p>
{rueckmeldeformular(kurs)}"""
    return geruest(kurs, bereiche, "", "Lernspiele im Einzelnen", inhalt, aktiv_bereich="spiele")


def rueckmeldeformular(kurs):
    """Rückmeldung zu den Lernprojekten. Ohne Server: Das Formular öffnet eine fertige Mail im Mailprogramm.
    Die Adresse steht nicht am Stück im Quelltext, sie wird erst beim Absenden zusammengesetzt (gegen Adress-Sammler)."""
    optionen = "".join(f"<option>{e(p['titel'])}</option>" for p in kurs.get("lernprojekte") or [])
    html = """<section class="projekt rueckmeldung" id="rueckmeldung">
  <h2>Rückmeldung zu den Lernspielen</h2>
  <p class="projekt-fuss" style="font-size:0.95rem;color:var(--text-2)">Was macht Spaß, was ist unklar, wo hängt es? Rückmeldungen helfen, die Spiele besser zu machen.</p>
  <form id="rm-form">
    <div class="rm-zeile">
      <label>Spiel <select id="rm-spiel">__OPTIONEN__<option>Allgemein / Webseite</option></select></label>
      <label>Ich bin <select id="rm-rolle"><option>Schülerin / Schüler</option><option>Lehrkraft</option><option>etwas anderes</option></select></label>
    </div>
    <label>Deine Rückmeldung <textarea id="rm-text" rows="6" required placeholder="Zum Beispiel: Im Scanner-Training war mir nicht klar, …"></textarea></label>
    <button type="submit" class="projekt-los">Rückmeldung als Mail öffnen</button>
  </form>
  <p class="projekt-fuss">Beim Absenden öffnet sich dein Mailprogramm mit dem fertigen Text. Verschickt wird erst, wenn du dort auf Senden drückst. Die Seite selbst speichert und überträgt nichts.</p>
  <p class="projekt-fuss" id="rm-ersatz" hidden></p>
</section>
<script>
(function () {
  var f = document.getElementById("rm-form");
  if (location.search.indexOf("spiel=") >= 0) {
    var s = decodeURIComponent(location.search.split("spiel=")[1].split("&")[0]);
    Array.prototype.forEach.call(document.getElementById("rm-spiel").options, function (o) { if (o.text === s) o.selected = true; });
  }
  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var t = ["richter", "gdpie", "lernsax", "de"], adr = t[0] + String.fromCharCode(64) + t.slice(1).join(".");
    var spiel = document.getElementById("rm-spiel").value, rolle = document.getElementById("rm-rolle").value;
    var text = document.getElementById("rm-text").value.trim();
    var ersatz = document.getElementById("rm-ersatz");
    ersatz.hidden = false;
    ersatz.textContent = "Falls sich kein Mailprogramm öffnet: Kopiere deinen Text und schicke ihn an " + adr + ".";
    location.href = "mai" + "lto:" + adr + "?subject=" + encodeURIComponent("Rückmeldung: " + spiel) +
      "&body=" + encodeURIComponent("Spiel: " + spiel + "\\nIch bin: " + rolle + "\\n\\n" + text);
  });
})();
</script>"""
    return html.replace("__OPTIONEN__", optionen)


def slug_klein(s):
    return re.sub(r"[^a-z]+", "", s.lower().replace("ü", "ue"))


# ---------------------------------------------------------------------------
def startseite(kurs, bereiche):
    karten = []
    for b in bereiche:
        n = len(b["alle_themen"])
        karten.append(f"""<a class="karte" href="{b["slug"]}/index.html">
  <span class="karte-nr">{e(b["nr"])}</span>
  <span class="karte-titel">{e(b["titel"])}</span>
  <span class="karte-text">{e(b["text"])}</span>
  <span class="karte-fuss">{n} Themen</span>
</a>""")
    apps = "".join(f"""<a class="app-kachel" href="labor/index.html#{a}" style="--k:{k};--ki:{ki}"><span class="app-text"><b>{e(name)}</b><span>{e(text)}</span></span>{lies(os.path.join(VORLAGE, "labor", a + ".svg")).strip()}</a>"""
                   for a, (name, text, k, ki) in LABOR_APPS.items())
    spiele = "".join(f"""<a class="spiel-kachel" href="{e(p["url"])}" target="_blank" rel="noopener"><img src="assets/projekte/{e(p["bilder"][0][0])}" alt="" loading="lazy" width="800" height="500"><b>{e(re.sub(r" \(.*", "", p["titel"]))}</b></a>"""
                     for p in (kurs.get("lernprojekte") or [])[:4])
    inhalt = f"""
<section class="held">
  <h1>{e(kurs["titel"])}</h1>
  <p class="unterzeile">Nachlesen, üben und direkt im Browser ausprobieren.</p>
</section>

<div class="band-titel"><h2 id="labor">Informatiklabor</h2><a href="labor/index.html">Aufgaben und Simulationen →</a></div>
<div class="app-kacheln">{apps}</div>

<div class="band-titel"><h2 id="lernbereiche">Lernbereiche</h2></div>
<p class="aufbau-satz">Jedes Thema hat drei Teile: <b>Einführung</b> mit dem Wichtigsten, <b>Übungen</b> aus dem Unterricht und <b>Vertiefung</b> für alle, die weiter wollen.</p>
<div class="karten">
{"".join(karten)}
</div>

<div class="band-titel"><h2 id="spiele">Spiele</h2><a href="spiele.html">Alle Spiele →</a></div>
<div class="spiel-kacheln">{spiele}</div>
"""
    return geruest(kurs, bereiche, "", kurs["titel"], inhalt, breit=True)


def bereichseite(kurs, bereiche, b):
    root = "../"
    teile = [f'<p class="pfad"><a href="{root}index.html">Überblick</a> › {e(b["nr"])}</p>',
             f'<h1><span class="h1-nr">{e(b["nr"])}</span> {e(b["titel"])}</h1>',
             f'<p class="unterzeile">{e(b["text"])}</p>']
    einleitung = os.path.join(INHALT, b["slug"], "einleitung.html")      # optional: kurzer Einstieg für Schüler
    if os.path.exists(einleitung):
        with open(einleitung, encoding="utf-8") as f:
            teile.append(f'<div class="bereich-einleitung">{f.read()}</div>')
    for i, k in enumerate(b["kapitel"]):
        teile.append(f'<details class="kap-block" data-kap="{b["slug"]}:{i}">'
                     f'<summary><h2><span class="h2-nr">{e(k["nr_anzeige"])}</span> {e(k["titel"])}</h2></summary><ul class="themenliste">')
        for t in k["themen_meta"]:
            marken = "".join(f'<span class="marke-klein m-{"zusatz" if s.get("zusatz") else s["datei"][:-5]}">{e(s["titel"])}</span>'
                             for s in t["seiten"][1:] if not s.get("versteckt"))
            labor = '<span class="marke-klein m-labor">Labor</span>' if t["labor_aufgaben"] else ""
            schl = " ".join(k for _, eintraege in themen_ziele(b, t) for k, _ in eintraege)
            stand = f' data-ziele="{schl}"' if schl else ""
            teile.append(f'<li{stand}><a href="{t["slug"]}/index.html"><span class="t-nr">{e(t["nr"])}</span> {e(t["titel"])}</a>{paket_marke(k, t)}{labor}{marken}</li>')
        teile.append("</ul></details>")
    teile.append(lehrplan_uebersicht(b))
    return geruest(kurs, bereiche, root, f'{b["nr"]} {b["titel"]}', "\n".join(teile), aktiv_bereich=b)


# ---------------------------------------------------------------------------
# Lehrplan (linke Spalte) als Checkliste „Das kann ich jetzt“, Zuordnung in inhalt/lehrplan.json
LEHRPLAN = []            # Punkte: lb, lb_titel, ziel, text, themen, schluessel
LEHRPLAN_JE_THEMA = {}   # "bereich/thema" -> Punkte
THEMEN = {}              # "bereich/thema" -> (bereich, thema)


def lehrplan_laden(bereiche):
    LEHRPLAN.clear(); LEHRPLAN_JE_THEMA.clear(); THEMEN.clear()
    for b in bereiche:
        for k in b["kapitel"]:
            for t in k["themen_meta"]:
                THEMEN[f'{b["slug"]}/{t["slug"]}'] = (b, t)
    p = os.path.join(INHALT, "lehrplan.json")
    if not os.path.isfile(p):
        return
    daten = lies_json(p)
    anzeigen = daten.get("anzeigen")  # nur diese Lehrplan-Lernbereiche zeigen (Probelauf)
    for lb in daten["lernbereiche"]:
        if anzeigen is not None and lb["lb"] not in anzeigen:
            continue
        for z in lb["ziele"]:
            for i in z["inhalte"]:
                roh = f'{lb["lb"]}|{z["ziel"]}|{i["text"] or ""}'
                punkt = {"lb": lb["lb"], "lb_titel": lb["titel"], "ziel": z["ziel"], "text": i["text"],
                         "themen": [t for t in i["themen"] if t in THEMEN],
                         "schluessel": "lp" + hashlib.md5(roh.encode("utf-8")).hexdigest()[:10]}
                LEHRPLAN.append(punkt)
                for t in punkt["themen"]:
                    LEHRPLAN_JE_THEMA.setdefault(t, []).append(punkt)


def nr_schluessel(t):
    """Themennummer wie "10.2" oder "3.6b" zum Sortieren: (10, 2, ""), (3, 6, "b")."""
    teile = []
    for stueck in str(t["nr"]).split("."):
        m = re.match(r"(\d*)(.*)", stueck)
        teile.append((int(m.group(1)) if m.group(1) else 0, m.group(2)))
    return teile


def lehrplan_liste(punkte, links_von=None):
    """Punkte nach Lehrplan-Lernziel gruppiert; links_von = Bereich, dessen Themen verlinkt werden."""
    gruppen = []
    for p in punkte:
        if gruppen and gruppen[-1][0] == (p["lb"], p["ziel"]):
            gruppen[-1][1].append(p)
        else:
            gruppen.append(((p["lb"], p["ziel"]), [p]))
    teile = []
    for (lb, ziel), ps in gruppen:
        ohne_inhalt = len(ps) == 1 and not ps[0]["text"]
        if not ohne_inhalt:
            teile.append(f'<p class="ziel-titel"><span>LB {e(lb)}</span> {e(ziel)}</p>')
        punkte_html = []
        for p in ps:
            text = e(ziel) if ohne_inhalt else e(p["text"])
            if ohne_inhalt:
                text = f'<span class="ziel-lb">LB {e(lb)}</span> {text}'
            links = ""
            if links_von is not None:
                eigene = [THEMEN[t][1] for t in p["themen"] if THEMEN[t][0] is links_von]
                eigene.sort(key=nr_schluessel)
                chips = "".join(f'<a class="ziel-thema" href="{t["slug"]}/index.html">{e(t["nr"])}</a>' for t in eigene)
                links = f'<span class="ziel-themen">{chips}</span>'
            punkte_html.append(f'<li><label><input type="checkbox" data-ziel="{p["schluessel"]}"><span>{text}</span></label>{links}</li>')
        teile.append(f'<ul class="ziele-liste">{"".join(punkte_html)}</ul>')
    return "".join(teile)


def themen_ziele(b, t):
    """Checkliste eines Themas: je Lehrplanpunkt die konkreten Punkte aus thema.json ("kann"),
    sonst der Lehrplanpunkt selbst. Liefert [(lehrplanpunkt, [(schluessel, text), ...]), ...]."""
    kann = t.get("kann") or {}
    liste = []
    for p in LEHRPLAN_JE_THEMA.get(f'{b["slug"]}/{t["slug"]}', []):
        konkret = kann.get(p["text"] or p["ziel"])
        if konkret:
            eintraege = [("k" + hashlib.md5(f'{b["slug"]}/{t["slug"]}|{k}'.encode("utf-8")).hexdigest()[:10], e(k)) for k in konkret]
        else:
            eintraege = [(p["schluessel"], e(p["text"] or p["ziel"]))]
        liste.append((p, eintraege))
    return liste


def ziele_html(b, t):
    liste = themen_ziele(b, t)
    if not liste:
        return ""
    teile = []
    for p, eintraege in liste:
        if p["text"]:
            kopf = f'{e(p["text"])} <em>({e(p["ziel"])})</em>'
        else:
            kopf = e(p["ziel"])
        teile.append(f'<p class="ziel-titel"><span>Lehrplan LB {e(p["lb"])}</span> {kopf}</p>')
        punkte = "".join(f'<li><label><input type="checkbox" data-ziel="{k}"><span>{text}</span></label></li>' for k, text in eintraege)
        teile.append(f'<ul class="ziele-liste">{punkte}</ul>')
    return f"""<section class="ziele" aria-labelledby="das-kann-ich">
<h2 id="das-kann-ich">Das kann ich jetzt</h2>
<p class="ziele-hinweis">Grau steht, was der Lehrplan verlangt, darunter, was das für dieses Thema konkret heißt. Hake einen Punkt ab, wenn er in deinem Hefter zusammengefasst ist und du ihn <strong>ohne Hilfe</strong> kannst. Wie du ihn zusammenfasst, entscheidest du selbst. Die Haken speichert nur dein Browser.</p>
{"".join(teile)}
<p class="ziele-stand" aria-live="polite"></p>
</section>"""


def lehrplan_uebersicht(b):
    punkte = [p for p in LEHRPLAN if any(THEMEN[t][0] is b for t in p["themen"])]
    if not punkte:
        return ""
    return f"""<section class="ziele" aria-labelledby="lehrplan">
<h2 id="lehrplan">Das verlangt der Lehrplan</h2>
<p class="ziele-hinweis">Alle verbindlichen Lernziele, zu denen es in diesem Lernbereich Themen gibt. Die Nummern führen zu den Themen. Haken, die du bei einem Thema setzt, erscheinen auch hier.</p>
{lehrplan_liste(punkte, links_von=b)}
<p class="ziele-stand" aria-live="polite"></p>
</section>"""


def rechnung_html(text):
    """Schriftliche Rechnung aus <pre class="rechnung"> als Kästchen-Tabelle.

    Je Zeile:  Beschriftung | … | Zahl  # Notiz   (# mit Leerzeichen davor und danach)
    - Das letzte Feld vor # ist die Zahl: ohne Leerzeichen ein Kästchen je Zeichen (0,0625),
      mit Leerzeichen ein Kästchen je Stück (0 1 1 0, auch (1) für einen Überlauf). "." = leeres Kästchen.
    - Alle Zahlen stehen rechtsbündig, Kommazahlen am Komma ausgerichtet.
    - Eine Zeile nur aus - oder — zieht den Ergebnisstrich über der nächsten Zeile.
    - Beginnt die Beschriftung mit "Übertrag", wird die Zeile klein gesetzt.
    Beschriftung und Notiz dürfen HTML enthalten (C<sub>in</sub>).
    """
    zeilen = []
    strich = False
    for z in text.strip("\n").split("\n"):
        if not z.strip():
            continue
        if re.fullmatch(r"\s*(-|—|&mdash;)+\s*", z):
            strich = True
            continue
        notiz = ""
        if re.search(r"\s#\s", z):
            z, notiz = re.split(r"\s#\s", z, maxsplit=1)
        teile = [p.strip() for p in z.split("|")]
        zahl = html.unescape(teile[-1])
        stuecke = zahl.split() if " " in zahl else list(zahl)
        if "," in stuecke:
            k = stuecke.index(",")
            ganz, bruch, komma = stuecke[:k], stuecke[k + 1:], True
        else:
            ganz, bruch, komma = stuecke, [], False
        art = "ergebnis" if strich else ("uebertrag" if teile[0].startswith("Übertrag") else "")
        zeilen.append({"marken": teile[:-1], "ganz": ganz, "bruch": bruch, "komma": komma,
                       "notiz": notiz.strip(), "art": art})
        strich = False
    if not zeilen:
        return ""
    n_marken = max(len(z["marken"]) for z in zeilen)
    n_ganz = max(len(z["ganz"]) for z in zeilen)
    n_bruch = max(len(z["bruch"]) for z in zeilen)
    mit_komma = any(z["komma"] for z in zeilen)
    mit_notiz = any(z["notiz"] for z in zeilen)

    def kaestchen(s, extra=""):
        klasse = extra
        if s == ".":
            s = ""
        elif s.startswith("("):
            klasse = (klasse + " ueberlauf").strip()
        k = f' class="{klasse}"' if klasse else ""
        return f"<td{k}>{e(s)}</td>"

    reihen = []
    for z in zeilen:
        marken = z["marken"] + [""] * (n_marken - len(z["marken"]))
        zellen = "".join(f'<th scope="row">{m}</th>' for m in marken)
        zellen += "".join(kaestchen(s) for s in [""] * (n_ganz - len(z["ganz"])) + z["ganz"])
        if mit_komma:
            zellen += kaestchen("," if z["komma"] else "", "komma")
        zellen += "".join(kaestchen(s) for s in z["bruch"] + [""] * (n_bruch - len(z["bruch"])))
        if mit_notiz:
            zellen += f'<td class="notiz">{z["notiz"]}</td>'
        k = f' class="{z["art"]}"' if z["art"] else ""
        reihen.append(f"<tr{k}>{zellen}</tr>")
    return '<div class="rechnung-rahmen"><table class="rechnung">' + "".join(reihen) + "</table></div>"


def rechnungen(roh):
    return re.sub(r'<pre class="rechnung">(.*?)</pre>', lambda m: rechnung_html(m.group(1)), roh, flags=re.S)


# ---------------------------------------------------------------------------
# Fremde Inhalte erst nach Klick (§ 25 TDDDG, DSGVO): Jedes <iframe> mit fremder Adresse wird beim Bauen durch einen
# Platzhalter ersetzt. seite.js setzt den Rahmen erst ein, wenn jemand auf „laden“ klickt; gespeichert wird die Wahl nicht.
# In inhalt/ steht weiter das normale <iframe>, neue Einbettungen sind damit von selbst abgedeckt.
def einbettung_html(attribute, root):
    def attr(name):
        m = re.search(rf'\b{name}\s*=\s*"([^"]*)"', attribute)
        return html.unescape(m.group(1)).strip() if m else ""
    src, titel = attr("src"), attr("title")
    host = re.sub(r"^(https?:)?//(www\.)?", "", src).split("/")[0].lower()
    video = re.search(r"youtube(?:-nocookie)?\.com/embed/([\w-]+)", src)
    if video:
        src = f"https://www.youtube-nocookie.com/embed/{video.group(1)}"
        link = f"https://www.youtube.com/watch?v={video.group(1)}"
        if titel.lower() in ("", "youtube video player"):
            titel = "Video"
        art, anbieter, was, anker, breite = "video", "YouTube", "YouTube (Google)", "youtube", "640px"
        laden, oeffnen = "Video laden", "Auf YouTube ansehen"
    else:
        link = src
        lapp = host == "learningapps.org"
        anbieter = was = "LearningApps" if lapp else host
        titel = titel or "Interaktive Übung"
        art, anker = "uebung", "learningapps" if lapp else "einbettungen"
        m = re.search(r"max-width:\s*(\d+px)", attr("style")) or re.search(r"(?<![-\w])width:\s*(\d+px)", attr("style"))
        breite = m.group(1) if m else "1000px"
        laden, oeffnen = "Übung laden", f"Auf {anbieter} öffnen"
    # nur <span>, weil Einbettungen auch in <p> stehen
    return (f'<span class="extern extern-{art}" style="max-width:{breite}" data-src="{e(src)}" data-titel="{e(titel)}">'
            f'<span class="extern-anbieter">{e(anbieter)}</span><span class="extern-titel">{e(titel)}</span>'
            f'<span class="extern-text">Beim Laden gehen Daten (z. B. deine IP-Adresse) an {e(was)}. '
            f'Mit dem Klick stimmst du zu. <a href="{root}datenschutz.html#{anker}">Datenschutz</a></span>'
            f'<span class="extern-knoepfe"><button type="button" class="extern-laden">{laden}</button>'
            f'<a href="{e(link)}" target="_blank" rel="noopener">{e(oeffnen)}</a></span></span>')


def einbettungen(roh, root):
    return re.sub(r'<iframe\b([^>]*\bsrc\s*=\s*"(?:https?:)?//[^>]*)>.*?</iframe>',
                  lambda m: einbettung_html(m.group(1), root), roh, flags=re.S | re.I)


SVG_VOLLBILD = SVG.format('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')
SVG_NEUER_TAB = SVG.format('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>')
SVG_ZURUECK = SVG.format('<path d="M15 18l-6-6 6-6"/>')


def zusatz_leiste(seite):
    """Knöpfe über interaktiven Zusatzseiten: Vollbild, eigener Tab ohne Kursrahmen."""
    return f"""<div class="zusatz-leiste">
<span class="zusatz-leiste-text">Interaktiv: mehr Platz?</span>
<button type="button" class="zusatz-knopf" id="vollbild-knopf">{SVG_VOLLBILD}<span>Vollbild</span></button>
<a class="zusatz-knopf nur-im-kurs" href="{seite["datei"]}?vollseite" target="_blank" rel="noopener">{SVG_NEUER_TAB}<span>In neuem Tab öffnen</span></a>
<a class="zusatz-knopf nur-vollseite" href="{seite["datei"]}" target="_top">{SVG_ZURUECK}<span>Zur Kursseite</span></a>
</div>"""


def themenseite(kurs, bereiche, b, t, seite, vorher, nachher):
    root = "../../"
    pfad = os.path.join(INHALT, b["slug"], t["slug"], seite["datei"])
    roh = labor_knoepfe(einbettungen(rechnungen(lies(pfad)), root), t, root)
    reiter = []
    for s in t["seiten"]:
        if s.get("versteckt"):
            continue
        ist = s is seite or (seite.get("versteckt") and s.get("sammel"))
        aktiv = ' class="aktiv" aria-current="page"' if ist else ""
        z = ' <span class="zusatz-marke">interaktiv</span>' if s.get("zusatz") else ""
        anz = len(re.findall(r"<summary[^>]*>\s*Aufgabe\b", lies(os.path.join(INHALT, b["slug"], t["slug"], s["datei"]))))
        zahl = f' <span class="r-zahl">{anz}</span>' if anz and not s.get("zusatz") else ""
        reiter.append(f'<a{aktiv} href="{s["datei"]}">{e(s["titel"])}{zahl}{z}</a>')
    weiter = ""
    if seite["datei"] == "index.html" and len(t["seiten"]) > 1:
        links = "".join(f'<a class="weiter-link" href="{s["datei"]}">{e(s["titel"])} →</a>' for s in t["seiten"][1:] if not s.get("versteckt"))
        weiter = f'<div class="weiter-kasten"><p><strong>Weiter mit diesem Thema</strong></p>{links}</div>'
    nav = '<nav class="blaettern" aria-label="Themen blättern">'
    nav += (f'<a class="zurueck" href="../{vorher["slug"]}/index.html"><small>← Vorheriges Thema</small>{e(themenname(vorher))}</a>' if vorher else "")
    nav += (f'<a class="vor" href="../{nachher["slug"]}/index.html"><small>Nächstes Thema →</small>{e(themenname(nachher))}</a>' if nachher else "")
    nav += "</nav>"
    unterseite = "" if seite["datei"] == "index.html" else f' › {e(seite["titel"])}'
    inhalt = f"""<p class="pfad"><a href="{root}index.html">Überblick</a> › <a href="../index.html">{e(b["nr"])} {e(b["titel"])}</a>{unterseite}</p>
<h1><span class="h1-nr">{e(t["nr"])}</span> {e(t["titel"])}</h1>
<nav class="reiter" aria-label="Teile dieses Themas">{"".join(reiter)}</nav>
{"" if seite.get("zusatz") else labor_zeile(t, root)}
<div class="seiteninhalt{" immer-hell" if seite.get("zusatz") else ""}" id="seiteninhalt">
{zusatz_leiste(seite) if seite.get("zusatz") else ""}
{roh}
</div>
{ziele_html(b, t) if seite["datei"] == "index.html" else ""}
{weiter}
{nav}"""
    titel = themenname(t) + ("" if seite["datei"] == "index.html" else " – " + seite["titel"])
    return geruest(kurs, bereiche, root, titel, inhalt, aktiv_bereich=b, aktiv_thema=t, toc=True)


# Eigene Domain (DNS bei netcup zeigt auf GitHub Pages, seit 29.11.2026)
DOMAIN = "informatikinschule.de"


def kurs_url():
    return f"https://{DOMAIN}/"


def hinweisseite(kurs, bereiche):
    zeilen = "".join(f'<tr><td><code>{e(n["datei"])}</code></td><td>{e(n["urheber"])}</td><td>{e(n["lizenz"])}</td></tr>'
                     for n in kurs.get("nachweise", []))
    inhalt = f"""<h1>Hinweise, Lizenzen und Bildnachweise</h1>
<p>Diese Seite enthält Unterrichtsmaterial für den Leistungskurs Informatik. Texte, Aufgaben, Grafiken, Videos und Programme
sind – soweit unten nicht anders angegeben – selbst erstellt.</p>
<h2>Lizenz</h2>
<p>© 2026 René Richter. Die Inhalte (Texte, Aufgaben, Lösungen, Programmbeispiele, Notebooks, selbst erstellte Grafiken und Videos)
stehen unter <a href="https://creativecommons.org/licenses/by/4.0/deed.de">Creative Commons Namensnennung 4.0 (CC BY 4.0)</a>,
der Programmcode der Webseite unter der <a href="https://github.com/svo-rene/lk-informatik/blob/main/LICENSE">MIT-Lizenz</a>.
Du darfst alles kopieren, verändern und weitergeben, wenn du das Original und den Autor nennst, zum Beispiel:
„Leistungskurs Informatik“ von René Richter, {kurs_url()}, CC BY 4.0.</p>
<p>Ausgenommen sind das Fremdmaterial in der Tabelle unten, das die Lizenz seiner Urheber behält, und Bildschirmfotos fremder Programme.
Einzelheiten: <a href="https://github.com/svo-rene/lk-informatik/blob/main/LIZENZEN.md">LIZENZEN.md</a>.</p>
<h2>Fremdmaterial mit freier Lizenz</h2>
<table><thead><tr><th>Datei</th><th>Urheber</th><th>Lizenz</th></tr></thead><tbody>{zeilen}</tbody></table>
<p>Bildschirmfotos zeigen die Programme Filius, Thonny, Forgejo, DB Browser for SQLite, LibreOffice und schulKI bei der Benutzung.</p>
<h2>Python im Browser</h2>
<p>Programme mit dem Knopf „Ausführen“ laufen mit <a href="https://natter.wi7.net/">Natter</a> (Julian Dorn, MIT-Lizenz) direkt im Browser.
Natter wird erst beim ersten Klick über jsDelivr geladen; dabei überträgt der Browser seine IP-Adresse an jsDelivr.</p>
<h2>Weitere Bestandteile der Seite</h2>
<p>Syntaxfärbung: <a href="https://prismjs.com">Prism</a> (Lea Verou, MIT-Lizenz). Schrift: IBM Plex Sans und IBM Plex Mono (IBM Corp., SIL Open Font License 1.1).</p>
<p>Im <a href="labor/index.html">Informatiklabor</a> stecken Natter (Julian Dorn), <a href="https://sql.js.org/">sql.js</a>,
<a href="https://codemirror.net/">CodeMirror</a> (Marijn Haverbeke u. a.) und <a href="https://github.com/markdown-it/markdown-it">markdown-it</a>, alle unter MIT-Lizenz.
Sie liegen auf dieser Seite selbst, das Labor lädt nichts von anderen Servern. Die Apps sind eigenständig für diese Seite geschrieben.
Vorbilder waren FLACI, Filius, Thonny, GuiPy, LogicSim und DB Browser for SQLite. Ihr Code ist nicht enthalten, und mit diesen Projekten besteht keine Verbindung.</p>
<h2>Verlinkte Angebote</h2>
<p>Links zu anderen Webseiten (z.&nbsp;B. Jupyter, FLACI, inf-schule) führen zu Angeboten Dritter. Für deren Inhalte sind die jeweiligen Anbieter verantwortlich.</p>
"""
    return geruest(kurs, bereiche, "", "Hinweise", inhalt)


# ---------------------------------------------------------------------------
# Impressum und Datenschutzerklärung. Anschrift, E-Mail und Telefon stehen in impressum.json (Vorlage: impressum.beispiel.json).
# Die Datei steht in .gitignore, damit die Anschrift nicht im öffentlichen Repo und dessen Verlauf landet.
IMPRESSUM = os.path.join(HIER, "impressum.json")
IMPRESSUM_PFLICHT = {"strasse": "Straße und Hausnummer", "ort": "PLZ und Ort", "email": "E-Mail-Adresse"}


def impressum_daten():
    d = lies_json(IMPRESSUM) if os.path.isfile(IMPRESSUM) else {}
    d = {k: str(v).strip() for k, v in d.items()}
    d["name"] = d.get("name") or "René Richter"
    return d


def impressum_fehlt():
    d = impressum_daten()
    return [text for k, text in IMPRESSUM_PFLICHT.items() if not d.get(k)]


def anschrift_html(d):
    def feld(k):
        return e(d[k]) if d.get(k) else f'<mark>[{IMPRESSUM_PFLICHT[k]} wird ergänzt]</mark>'
    return f'<p>{e(d["name"])}<br>{feld("strasse")}<br>{feld("ort")}</p>'


def kontakt_html(d):
    if d.get("email"):
        mail = f'<a href="mailto:{e(d["email"])}">{e(d["email"])}</a>'
    else:
        mail = f'<mark>[{IMPRESSUM_PFLICHT["email"]} wird ergänzt]</mark>'
    tel = f'<br>Telefon: {e(d["telefon"])}' if d.get("telefon") else ""
    return f"<p>E-Mail: {mail}{tel}</p>"


def impressumseite(kurs, bereiche):
    d = impressum_daten()
    inhalt = f"""<h1>Impressum</h1>
<p>Angaben nach § 5 DDG und § 18 Abs. 1 MStV</p>
<h2>Anbieter</h2>
{anschrift_html(d)}
<h2>Kontakt</h2>
{kontakt_html(d)}"""
    return geruest(kurs, bereiche, "", "Impressum", inhalt)


def datenschutzseite(kurs, bereiche):
    d = impressum_daten()
    inhalt = f"""<h1>Datenschutzerklärung</h1>
<h2>Verantwortlich</h2>
{anschrift_html(d)}
{kontakt_html(d)}

<h2 id="hosting">Aufruf der Seite</h2>
<p>Die Seite liegt bei GitHub Pages (GitHub, Inc., USA). GitHub verarbeitet beim Aufruf deine IP-Adresse, um die Seite auszuliefern und zu sichern.
Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO, das berechtigte Interesse ist der sichere Betrieb der Seite. GitHub ist nach dem EU-US-Datenschutzrahmen zertifiziert.
Speicherdauer: siehe <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.</p>

<h2 id="einbettungen">Videos und Übungen anderer Anbieter</h2>
<p>Sie werden erst geladen, wenn du darauf klickst. Dann erhält der Anbieter deine IP-Adresse und kann Cookies setzen.
Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO, § 25 Abs. 1 TDDDG). Du kannst sie jederzeit für die Zukunft widerrufen, indem du die Seite neu lädst.
Speicherdauer: siehe Datenschutzerklärung des Anbieters.</p>
<ul>
<li id="youtube">YouTube: Google Ireland Limited, Irland, und Google LLC, USA (nach dem EU-US-Datenschutzrahmen zertifiziert),
<a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noopener">Datenschutzerklärung</a></li>
<li id="learningapps">LearningApps: Verein LearningApps interaktive Bausteine, Schweiz (Angemessenheitsbeschluss der EU-Kommission),
<a href="https://learningapps.org/rechtliches.php" target="_blank" rel="noopener">Datenschutzerklärung</a>. LearningApps bindet Dienste von Cloudflare und teilweise Google (USA) ein.</li>
</ul>

<h2 id="python">Python ausführen</h2>
<p>Beim Klick auf „Ausführen“ wird das Programm Natter von jsDelivr geladen (Volentio JSD Limited, Vereinigtes Königreich, Angemessenheitsbeschluss der EU-Kommission).
jsDelivr erhält dabei deine IP-Adresse. Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO, das berechtigte Interesse ist das Ausführen von Programmen ohne Installation.
Speicherdauer: siehe <a href="https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net" target="_blank" rel="noopener">Datenschutzerklärung von jsDelivr</a>.</p>

<h2 id="mail">E-Mails</h2>
<p>Schreibst du mir, verarbeite ich deine Angaben, um zu antworten (Art. 6 Abs. 1 Buchst. f DSGVO), und lösche sie, wenn sie nicht mehr gebraucht werden.</p>

<h2 id="rechte">Deine Rechte</h2>
<p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit (Art. 15 bis 20 DSGVO)
und kannst dich bei einer Datenschutzaufsichtsbehörde beschweren (Art. 77 DSGVO).</p>
<p><strong>Widerspruchsrecht: Einer Verarbeitung nach Art. 6 Abs. 1 Buchst. f DSGVO kannst du aus Gründen, die sich aus deiner besonderen Situation ergeben,
jederzeit widersprechen (Art. 21 DSGVO).</strong></p>"""
    return geruest(kurs, bereiche, "", "Datenschutzerklärung", inhalt)


# ---------------------------------------------------------------------------
def labor_kopieren(bereiche):
    """plattform/ nach _site/labor/ (ohne Tests); Rückweg zur Kursseite, Pflichtlinks, Hell/Dunkel-Wahl und die
    Simulationen des Kurses (öffnen sich im Labor neben dem Editor) werden ergänzt."""
    simulationen = [{"slug": "kurs-" + slug_klein_bindestrich(w["titel"]), "titel": re.sub(r"^Spiel: ", "", w["titel"]), "text": w["text"],
                     "link": "../" + w["link"], "bild": f'../assets/werkzeuge/{w["bild"]}.webp'}
                    for _, liste in werkzeuge_sammeln(bereiche) for w in liste if not w["titel"].startswith("Spiel")
                    and os.path.exists(os.path.join(VORLAGE, "werkzeuge", w["bild"] + ".webp"))]
    ziel = os.path.join(SITE, "labor")
    shutil.copytree(PLATTFORM, ziel, ignore=shutil.ignore_patterns("test", "package.json", "README.md", "node_modules"))
    seite = lies(os.path.join(ziel, "index.html"))
    for alt, neu in (
        ('<link rel="stylesheet" href="css/basis.css">',
         '<script>try{var t=localStorage.getItem("thema");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>\n'
         '<link rel="stylesheet" href="css/basis.css">'),
        ('<header class="kopf"><a class="marke" href="#start">Informatiklabor</a>', '<header class="kopf mit-seite"><a class="marke" href="../index.html">Informatik in Schule</a>'
         + hauptnav("../", "labor")),
        ('<script type="application/json" id="simulationen">[]</script>',
         '<script type="application/json" id="simulationen">' + json.dumps(simulationen, ensure_ascii=False).replace("</", "<\\/") + "</script>"),
        ('<footer class="fuss"></footer>',
         '<footer class="fuss"><p><a href="../hinweise.html">Hinweise, Lizenzen und Bildnachweise</a> · '
         '<a href="../impressum.html">Impressum</a> · <a href="../datenschutz.html">Datenschutz</a></p></footer>')):
        if seite.count(alt) != 1:
            sys.exit(f"plattform/index.html: Stelle für die Einbindung nicht gefunden: {alt}")
        seite = seite.replace(alt, neu)
    schreibe(os.path.join(ziel, "index.html"), seite)


def bauen():
    kurs, bereiche = laden()
    lehrplan_laden(bereiche)
    labor_zuordnen(bereiche)
    if os.path.isdir(SITE):
        def schreibbar(fn, pfad, _):  # git legt schreibgeschützte Dateien an
            os.chmod(pfad, 0o666)
            fn(pfad)
        shutil.rmtree(SITE, onexc=schreibbar)
    os.makedirs(SITE)
    shutil.copytree(VORLAGE, os.path.join(SITE, "assets"))
    labor_kopieren(bereiche)
    schreibe(os.path.join(SITE, ".nojekyll"), "")
    # gh-pages wird per Force-Push ersetzt – ohne CNAME-Datei wäre die eigene Domain danach weg
    schreibe(os.path.join(SITE, "CNAME"), DOMAIN)  # nur der Name, ohne Zeilenumbruch (GitHub-Vorgabe)
    schreibe(os.path.join(SITE, "index.html"), startseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "hinweise.html"), hinweisseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "impressum.html"), impressumseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "datenschutz.html"), datenschutzseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "spiele.html"), spieleseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "sortierlabor.html"), sortierlaborseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "projekte.html"), projekteseite(kurs, bereiche))
    weiter = {f"{name}/index.html": z if z.startswith("http") else "../" + z for name, z in KURZLINKS.items()}
    for ordner, z in UMGEZOGEN.items():
        weiter[ordner + "/index.html"] = weiter[ordner + "/uebungen.html"] = z
    weiter["werkzeuge.html"] = "labor/index.html"      # bis Dez. 2026 eigene Seite, jetzt im Labor
    for datei, ziel_seite in weiter.items():
        schreibe(os.path.join(SITE, *datei.split("/")),
                 '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">'
                 f'<meta http-equiv="refresh" content="0; url={ziel_seite}"><meta name="robots" content="noindex">'
                 f'<title>Weiterleitung</title></head><body><p><a href="{ziel_seite}">Weiter</a></p></body></html>')
    anzahl = 7
    for b in bereiche:
        quelle = os.path.join(INHALT, b["slug"])
        ziel = os.path.join(SITE, b["slug"])
        themen = {t["slug"] for t in b["alle_themen"]}
        # Dateien des Lernbereichs (img, vid, material, notebooks, Skripte) unverändert kopieren
        for x in os.listdir(quelle):
            p = os.path.join(quelle, x)
            if x in themen or x == "bereich.json":
                continue
            if os.path.isdir(p):
                shutil.copytree(p, os.path.join(ziel, x))
            else:
                os.makedirs(ziel, exist_ok=True)
                shutil.copy2(p, os.path.join(ziel, x))
        schreibe(os.path.join(ziel, "index.html"), bereichseite(kurs, bereiche, b))
        anzahl += 1
        liste = b["alle_themen"]
        for i, t in enumerate(liste):
            vorher = liste[i - 1] if i > 0 else None
            nachher = liste[i + 1] if i + 1 < len(liste) else None
            for s in t["seiten"]:
                schreibe(os.path.join(ziel, t["slug"], s["datei"]), themenseite(kurs, bereiche, b, t, s, vorher, nachher))
                anzahl += 1
    print(f"{anzahl} Seiten nach {SITE} geschrieben.")
    if impressum_fehlt():
        print("ACHTUNG: Impressum und Datenschutzerklärung sind unvollständig, es fehlt:", aufzaehlung(impressum_fehlt()))
        print("         impressum.beispiel.json als impressum.json kopieren und ausfüllen (bleibt nur auf diesem Rechner).")
    if os.path.isfile(os.path.join(MAPPE_SITE, "index.html")):
        shutil.copytree(MAPPE_SITE, os.path.join(SITE, MAPPE_ORDNER), ignore=shutil.ignore_patterns(".git", "robots.txt", "loesung"))
        # Einzeln per Code freigegebene Musterlösungen (verschlüsselt) unter loesung/, ohne Hinweis auf die Mappe
        if os.path.isdir(os.path.join(MAPPE_SITE, "loesung")):
            shutil.copytree(os.path.join(MAPPE_SITE, "loesung"), os.path.join(SITE, "loesung"))
        print(f"Unterrichtsmappe nach {MAPPE_ORDNER}/ kopiert.")
    else:
        print("Hinweis: Unterrichtsmappe nicht gebaut (py mappe.py) – online bleibt der bisherige Stand unter", MAPPE_ORDNER)
    # Foliensätze liegen seit 25.11.2026 nicht mehr hier, sondern in der verschlüsselten Unterrichtsmappe
    # (OPAL\_unterrichtsmappe\mappe.py). folien_schutz.py bleibt, weil mappe.py bilder_einbetten daraus nutzt.


def veroeffentlichen():
    """_site als eigenen Commit in den Branch gh-pages schieben (GitHub Pages: Branch gh-pages, Ordner /)."""
    import subprocess
    remote = subprocess.run(["git", "remote", "get-url", "origin"], cwd=HIER, capture_output=True, text=True,
                            check=True).stdout.strip()
    name = subprocess.run(["git", "config", "user.name"], cwd=HIER, capture_output=True, text=True).stdout.strip()
    mail = subprocess.run(["git", "config", "user.email"], cwd=HIER, capture_output=True, text=True).stdout.strip()
    stand = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=HIER, capture_output=True, text=True).stdout.strip()

    # gh-pages wird per Force-Push ersetzt. Fehlen lokal Änderungen, die schon auf GitHub (main) liegen,
    # würde die Seite mit einem alten Stand überschrieben. Dann lieber abbrechen.
    if subprocess.run(["git", "fetch", "-q", "origin", "main"], cwd=HIER).returncode == 0:
        fehlt = subprocess.run(["git", "log", "--oneline", "HEAD..FETCH_HEAD"], cwd=HIER, capture_output=True,
                               text=True).stdout.strip()
        if fehlt:
            print("Nicht veröffentlicht: Auf GitHub (main) liegen Änderungen, die hier noch fehlen:")
            print(fehlt)
            print("Erst  git pull origin main  ausführen, dann erneut veröffentlichen.")
            sys.exit(1)
    else:
        print("Hinweis: GitHub nicht erreichbar, Stand von main nicht geprüft.")

    def git(*args):
        return subprocess.run(["git", "-c", f"user.name={name}", "-c", f"user.email={mail}", *args], cwd=SITE,
                              check=True, stdout=subprocess.PIPE, encoding="utf-8").stdout
    git("init", "-q", "-b", "gh-pages")
    git("add", "-A")
    # Ordner, die nur online liegen (z. B. pythonia, labyrinth, Mappe von einem anderen Rechner), unverändert übernehmen.
    # Schlägt das Abrufen fehl, bricht das Skript hier ab, und die Seite online bleibt, wie sie ist.
    live = git("ls-remote", remote, "refs/heads/gh-pages")[:40]
    if live:
        git("fetch", "-q", "--depth", "1", remote, live)
        online = [o for o in git("ls-tree", "-d", "-z", "--name-only", live).split("\0") if o]
        behalten = [o for o in online if not os.path.isdir(os.path.join(SITE, o)) and o not in ONLINE_ENTFERNEN
                    # Mappe hier gebaut: Dann gilt ihr Stand, auch wenn keine Lösung mehr freigegeben ist.
                    and not (o == "loesung" and os.path.isdir(os.path.join(SITE, MAPPE_ORDNER)))]
        for o in behalten:
            git("read-tree", f"--prefix={o}/", f"{live}:{o}")
        print("Von der Live-Seite übernommen:", ", ".join(behalten) or "nichts")
    git("commit", "-q", "-m", f"Seite gebaut aus {stand}")
    # Nur ersetzen, wenn online noch der eben abgerufene Stand liegt
    git("push", "-q", f"--force-with-lease=gh-pages:{live}", remote, "gh-pages")
    bauen()  # _site ohne .git neu schreiben
    print("Veröffentlicht. GitHub Pages braucht danach etwa eine Minute.")


if __name__ == "__main__":
    bauen()
    if "--veroeffentlichen" in sys.argv:
        veroeffentlichen()
    if "--zeigen" in sys.argv:
        import http.server
        import functools
        h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=SITE)
        print("http://localhost:8000  (Strg+C beendet)")
        http.server.ThreadingHTTPServer(("localhost", 8000), h).serve_forever()
