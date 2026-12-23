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
SITE = os.path.join(HIER, "_site")
# Verschlüsselte Unterrichtsmappe (OPAL\_unterrichtsmappe, mappe.py) – wird beim Bauen als versteckter Unterordner
# mitkopiert; Zugang: „debug-modus“ ins Themensuchfeld + Enter (seite.js).
MAPPE_SITE = os.path.join(HIER, "..", "..", "..", "_unterrichtsmappe", "_site")
MAPPE_ORDNER = "mappe-7c3e91"

# Kurzadressen für den Unterricht: informatikinschule.de/<name> leitet auf eine Datei weiter.
# Für Stunden, in denen der Fundort noch nichts über das Thema verraten soll.
KURZLINKS = {
    "wanderwege": "lb3-datenstrukturen/material/wanderwege.html",
    "labyrinth": "pythonia/?welt=labyrinth",
    "aschenhain": "https://svo-rene.github.io/aschenhain/",
    # Weihnachts-Escape LK 11/12 (Dez. 2026): Spiel-Rätsel, siehe _Lehrer/Weihnachts-Escape_2026
    "frost-castle": "https://svo-rene.github.io/automate-the-castle/weihnachten.html",
    "frost-schwarm": "https://svo-rene.github.io/projekt-schwarm/?weihnachten=1",
    "frost-pythonia": "pythonia/index.html?welt=frostbert",
    "frost-pythonia12": "pythonia/index.html?welt=frostbert&lk=12",
    "frost-aschenhain": "https://svo-rene.github.io/aschenhain/?welt=frostbert",
    "frost-aschenhain12": "https://svo-rene.github.io/aschenhain/?welt=frostbert&lk=12",
    "frost-survivor11": "https://lern-survivor.de/?bereich=weihnachten-lk11",
    "frost-survivor12": "https://lern-survivor.de/?bereich=weihnachten-lk12",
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
# Lernspiel Pythonia (eigenes Repo) wird als Kopie unter /pythonia/ mit ausgeliefert,
# damit im Unterricht nur die Schuladresse zu sehen ist.
PYTHONIA = os.path.join(HIER, "..", "..", "..", "..", "pythonia")
# Weihnachts-Escape Physik 7 (14.12.2026): Rätsel 4 "Wichtelwerkstatt" für die iPads unter
# informatikinschule.de/weihnachten (und wie bisher /wichtel) – die Datei liegt im Physikkurs, hier wird sie nur mitkopiert.
WICHTEL = os.path.join(HIER, "..", "..", "..", "PHY", "7_physik", "lehrer", "escape-wichtelwerkstatt.html")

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
         f'<a class="leiste-start{" aktiv" if aktiv_bereich is None else ""}" href="{root}index.html">Überblick</a>',
         f'<a class="leiste-start{" aktiv" if aktiv_bereich == "werkzeuge" else ""}" href="{root}werkzeuge.html">Werkzeuge</a>',
         f'<a class="leiste-start{" aktiv" if aktiv_bereich == "projekte" else ""}" href="{root}projekte.html">Lernprojekte</a>']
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
    z.append("</nav>")
    return "\n".join(z)


def schnellzugriff():
    """Links oben rechts: nebeneinander auf breiten Bildschirmen, sonst aufklappbar unter „Links“."""
    links = "".join(f'<a href="{e(url)}" target="_blank" rel="noopener" title="{e(tip)}">{e(text)}</a>'
                    for text, url, tip in SCHNELLZUGRIFF)
    return (f'<nav class="schnell" aria-label="Oft benötigte Links"><span class="schnell-titel">Oft benötigte Links:</span>{links}</nav>'
            f'<details class="schnell-menue"><summary class="knopf-rund">Links</summary>'
            f'<div class="schnell-liste"><span class="schnell-titel">Oft benötigte Links</span>{links}</div></details>')


def geruest(kurs, bereiche, root, titel, inhalt, aktiv_bereich=None, aktiv_thema=None, toc=False):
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
<body class="{"mit-toc" if toc else ""}" data-root="{root}">
<header class="kopf">
  <button class="menue-knopf" id="menue-knopf" aria-controls="leiste" aria-expanded="false">{SVG_MENUE}<span>Themen</span></button>
  <a class="marke" href="{root}index.html" aria-label="{e(kurs["titel"])} – Startseite"><span class="marke-wort">Informatik in Schule<span class="cursor" aria-hidden="true">_</span></span></a>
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
  <span>© 2026 René Richter und Anne Hermsdörfer · Inhalte: CC BY 4.0</span>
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
                        labor = {"art": "Labor", "titel": "Sortierlabor", "verfahren": [], "link": link,
                                 "thema": thema, "bild": "sortierlabor"}
                        liste.append(labor)
                    for x in v.split(","):
                        name = VERFAHREN.get(x.strip(), x.strip())
                        if name not in labor["verfahren"]:
                            labor["verfahren"].append(name)
        if labor:
            labor["text"] = ("Sortieren Schritt für Schritt: Du sagst vorher, was passiert, und siehst Vergleiche und Vertauschungen. "
                             "Auf den Themenseiten mit " + ", ".join(labor["verfahren"]) + ".")
        if liste:
            je_bereich.append((b, liste))
    return je_bereich


def slug_klein_bindestrich(s):
    s = s.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def werkzeugseite(kurs, bereiche):
    karten = []
    for b, liste in werkzeuge_sammeln(bereiche):
        for w in liste:
            bild = os.path.join(VORLAGE, "werkzeuge", w["bild"] + ".webp")
            img = (f'<img class="karte-bild" src="assets/werkzeuge/{w["bild"]}.webp" alt="Bildschirmfoto: {e(w["titel"])}" '
                   f'loading="lazy" width="800" height="500">') if os.path.exists(bild) else ""
            karten.append(f"""<a class="karte werkzeug-karte" href="{w["link"]}">{img}
  <span class="karte-nr">{e(b["nr"])} {e(b["titel"])}</span>
  <span class="karte-titel">{e(w["titel"])}</span>
  <span class="karte-text">{e(w["text"])}</span>
  <span class="karte-fuss">{e(w["thema"])}</span>
</a>""")
    inhalt = f"""<p class="pfad"><a href="index.html">Überblick</a> › Werkzeuge</p>
<h1>Werkzeuge</h1>
<p class="unterzeile">Selbst gebaute Simulationen und Labore zum Ausprobieren. Sie laufen direkt im Browser.</p>
<div class="karten karten-bild">
{"".join(karten)}
</div>
<p class="werkzeug-hinweis">Kleinere interaktive Übungen findest du direkt auf den Themenseiten.</p>"""
    return geruest(kurs, bereiche, "", "Werkzeuge", inhalt, aktiv_bereich="werkzeuge")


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
        teile.append(f"""<section class="projekt">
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
    inhalt = f"""<p class="pfad"><a href="index.html">Überblick</a> › Lernprojekte</p>
<h1>Lernprojekte</h1>
<p class="unterzeile">Spiele, die für diesen Kurs entstanden sind. Sie üben die Inhalte des Kurses auf andere Weise: mit Fragen mitten im Spiel oder mit Programmieren als Spielmechanik. Unter „Warum das Spiel so gebaut ist“ steht jeweils, welche didaktischen Ideen dahinterstecken.</p>
{"".join(teile)}
<p class="werkzeug-hinweis">Die Spiele liegen auf eigenen Seiten und öffnen sich in einem neuen Tab. Ein Klick auf ein Bild zeigt es groß.</p>
{rueckmeldeformular(kurs)}"""
    return geruest(kurs, bereiche, "", "Lernprojekte", inhalt, aktiv_bereich="projekte")


def rueckmeldeformular(kurs):
    """Rückmeldung zu den Lernprojekten. Ohne Server: Das Formular öffnet eine fertige Mail im Mailprogramm.
    Die Adresse steht nicht am Stück im Quelltext, sie wird erst beim Absenden zusammengesetzt (gegen Adress-Sammler)."""
    optionen = "".join(f"<option>{e(p['titel'])}</option>" for p in kurs.get("lernprojekte") or [])
    html = """<section class="projekt rueckmeldung" id="rueckmeldung">
  <h2>Rückmeldung zu den Lernprojekten</h2>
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
    inhalt = f"""
<section class="held">
  <h1>{e(kurs["titel"])}</h1>
  <p class="unterzeile">Alle Themen des Kurses an einem Ort – zum Nachlesen, Üben und Vertiefen.</p>
</section>

<h2>So ist jedes Thema aufgebaut</h2>
<div class="aufbau">
  <div class="aufbau-teil"><span class="aufbau-kopf"><span class="aufbau-zahl">1</span>Einführung</span>
    <p>Worum es geht, Beispiele und Erklärvideos. Am Ende <strong>Das Wichtigste</strong> zum Merken und ein bis zwei <strong>Grundaufgaben</strong>.</p></div>
  <div class="aufbau-teil"><span class="aufbau-kopf"><span class="aufbau-zahl">2</span>Übungen</span>
    <p>Weitere Aufgaben aus dem Unterricht und zum Üben zu Hause, dazu Notebooks und Material zum Herunterladen.</p></div>
  <div class="aufbau-teil"><span class="aufbau-kopf"><span class="aufbau-zahl">3</span>Vertiefung</span>
    <p>Anspruchsvollere Aufgaben, Lösungswege und interaktive Werkzeuge für alle, die weiter gehen wollen.</p></div>
</div>

<h2>Lernbereiche</h2>
<div class="karten">
{"".join(karten)}
</div>

<h2>Mehr zum Ausprobieren</h2>
<div class="karten">
<a class="karte" href="werkzeuge.html"><span class="karte-nr">alle Themen</span><span class="karte-titel">Werkzeuge</span>
<span class="karte-text">Selbst gebaute Simulationen und Labore: Zeiger-Werkstatt, Dijkstra-Simulator, Sortierlabor.</span></a>
<a class="karte projekt-karte" href="projekte.html"><span class="karte-nr">Spiele</span><span class="karte-titel">Lernprojekte</span>
<span class="karte-text">{e(aufzaehlung([p["titel"] for p in kurs.get("lernprojekte") or []]))}: Spiele, mit denen du die Kursinhalte übst.</span></a>
</div>
"""
    return geruest(kurs, bereiche, "", kurs["titel"], inhalt)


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
            schl = " ".join(k for _, eintraege in themen_ziele(b, t) for k, _ in eintraege)
            stand = f' data-ziele="{schl}"' if schl else ""
            teile.append(f'<li{stand}><a href="{t["slug"]}/index.html"><span class="t-nr">{e(t["nr"])}</span> {e(t["titel"])}</a>{paket_marke(k, t)}{marken}</li>')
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
            f'<span class="extern-text">Beim Laden überträgt dein Browser Daten, zum Beispiel deine IP-Adresse, an {e(was)}. '
            f'Mit dem Klick stimmst du dem zu. <a href="{root}datenschutz.html#{anker}">Mehr dazu</a></span>'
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
<a class="zusatz-knopf nur-vollseite" href="{seite["datei"]}">{SVG_ZURUECK}<span>Zur Kursseite</span></a>
</div>"""


def themenseite(kurs, bereiche, b, t, seite, vorher, nachher):
    root = "../../"
    pfad = os.path.join(INHALT, b["slug"], t["slug"], seite["datei"])
    roh = einbettungen(rechnungen(lies(pfad)), root)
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
<p>© 2026 René Richter und Anne Hermsdörfer. Die Inhalte (Texte, Aufgaben, Lösungen, Programmbeispiele, Notebooks, selbst erstellte Grafiken und Videos)
stehen unter <a href="https://creativecommons.org/licenses/by/4.0/deed.de">Creative Commons Namensnennung 4.0 (CC BY 4.0)</a>,
der Programmcode der Webseite unter der <a href="https://github.com/svo-rene/lk-informatik/blob/main/LICENSE">MIT-Lizenz</a>.
Du darfst alles kopieren, verändern und weitergeben, wenn du das Original und die Autoren nennst, zum Beispiel:
„Leistungskurs Informatik“ von René Richter und Anne Hermsdörfer, {kurs_url()}, CC BY 4.0.</p>
<p>Ausgenommen sind das Fremdmaterial in der Tabelle unten, das die Lizenz seiner Urheber behält, und Bildschirmfotos fremder Programme.
Einzelheiten: <a href="https://github.com/svo-rene/lk-informatik/blob/main/LIZENZEN.md">LIZENZEN.md</a>.</p>
<h2>Fremdmaterial mit freier Lizenz</h2>
<table><thead><tr><th>Datei</th><th>Urheber</th><th>Lizenz</th></tr></thead><tbody>{zeilen}</tbody></table>
<p>Bildschirmfotos zeigen die Programme Filius, Thonny, Forgejo, DB Browser for SQLite, LibreOffice und schulKI bei der Benutzung.</p>
<h2>Python im Browser</h2>
<p>Programme mit dem Knopf „Ausführen“ laufen mit <a href="https://natter.wi7.net/">Natter</a> (Julian Dorn, MIT-Lizenz) direkt im Browser.
Natter wird erst beim ersten Klick über jsDelivr geladen; dabei überträgt der Browser seine IP-Adresse an jsDelivr (<a href="datenschutz.html#python">mehr dazu</a>).</p>
<h2>Weitere Bestandteile der Seite</h2>
<p>Syntaxfärbung: <a href="https://prismjs.com">Prism</a> (Lea Verou, MIT-Lizenz). Schrift: IBM Plex Sans und IBM Plex Mono (IBM Corp., SIL Open Font License 1.1).</p>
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
{kontakt_html(d)}
<h2>Über diese Seite</h2>
<p>{DOMAIN} ist ein privat betriebenes, kostenloses und werbefreies Angebot mit Unterrichtsmaterial für den Leistungskurs Informatik.
Es ist keine offizielle Seite einer Schule oder Behörde.</p>
<p>Urheber und Lizenzen stehen unter <a href="hinweise.html">Hinweise, Lizenzen und Bildnachweise</a>,
Angaben zu deinen Daten in der <a href="datenschutz.html">Datenschutzerklärung</a>.</p>"""
    return geruest(kurs, bereiche, "", "Impressum", inhalt)


def datenschutzseite(kurs, bereiche):
    d = impressum_daten()
    inhalt = f"""<h1>Datenschutzerklärung</h1>
<p>Stand: Dezember 2026</p>
<div class="merke">
<p><strong>Kurz gesagt:</strong> Du kannst diese Seite ohne Anmeldung und ohne Namen benutzen. Es gibt keine Werbung, keine Statistik und kein Tracking,
und die Kursseiten setzen keine Cookies. Videos und Übungen von anderen Anbietern werden erst geladen, wenn du darauf klickst.</p>
</div>

<h2>Verantwortlich</h2>
{anschrift_html(d)}
{kontakt_html(d)}

<h2 id="hosting">Aufruf der Seite (GitHub Pages)</h2>
<p>Die Seite liegt bei GitHub Pages, einem Dienst von GitHub (GitHub, Inc., 88 Colin P. Kelly Jr. St., San Francisco, CA 94107, USA;
in Europa GitHub B.V., Prins Bernhardplein 200, 1097 JB Amsterdam, Niederlande). Beim Aufruf überträgt dein Browser technisch bedingt
deine IP-Adresse und Angaben wie die aufgerufene Adresse, den Zeitpunkt und den verwendeten Browser.
GitHub speichert die IP-Adresse nach
<a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener">eigenen Angaben</a>
aus Sicherheitsgründen. Ich selbst habe auf diese Daten keinen Zugriff.</p>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO. Mein berechtigtes Interesse ist, das Unterrichtsmaterial zuverlässig und sicher bereitzustellen.
Dabei können Daten in die USA gelangen. GitHub ist nach dem EU-US-Datenschutzrahmen (Data Privacy Framework) zertifiziert.
Wie lange GitHub die Daten speichert, steht in der
<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.</p>

<h2 id="speicher">Speicher in deinem Browser</h2>
<p>Einige Funktionen merken sich etwas im lokalen Speicher (localStorage) deines Browsers: ob du die helle oder dunkle Ansicht gewählt hast,
welche Kapitel aufgeklappt sind, welche Lernziele du abgehakt hast und welchen Stand du in Übungen und Lernspielen erreicht hast.
Diese Angaben bleiben auf deinem Gerät, die Seite überträgt sie nicht. Du kannst sie jederzeit löschen, indem du in deinem Browser die Websitedaten löschst.</p>
<p>Das Speichern ist nötig, damit die von dir benutzten Funktionen arbeiten (§ 25 Abs. 2 Nr. 2 TDDDG). Eine Einwilligung ist dafür nicht erforderlich.</p>

<h2 id="einbettungen">Eingebettete Videos und Übungen</h2>
<p>An Stellen mit Videos oder Übungen anderer Anbieter siehst du zuerst nur einen Platzhalter. Erst wenn du auf „laden“ klickst, baut dein Browser eine
Verbindung zum Anbieter auf. Dieser erfährt dann mindestens deine IP-Adresse und kann Cookies oder ähnliche Techniken einsetzen.</p>
<p>Rechtsgrundlage ist deine Einwilligung durch den Klick (Art. 6 Abs. 1 Buchst. a DSGVO, § 25 Abs. 1 TDDDG). Sie ist freiwillig und gilt nur für das eine Video
oder die eine Übung, bis du die Seite neu lädst oder verlässt. Deine Wahl wird nicht gespeichert, und du kannst die Einwilligung jederzeit für die Zukunft widerrufen: Lade dazu
die Seite neu. Was bis dahin übertragen wurde, bleibt davon unberührt. Bist du noch nicht 16 Jahre alt, lade die Inhalte bitte nur, wenn deine Eltern einverstanden sind.</p>
<h3 id="youtube">YouTube</h3>
<p>Anbieter ist Google (in Europa: Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland). Die Videos sind im „erweiterten Datenschutzmodus“
eingebunden (youtube-nocookie.com). Auch dabei werden Daten an Google übertragen, möglicherweise auch in die USA. Google LLC ist nach dem
EU-US-Datenschutzrahmen zertifiziert. Mehr dazu:
<a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noopener">Datenschutzerklärung von Google</a>.</p>
<h3 id="learningapps">LearningApps</h3>
<p>Anbieter ist der gemeinnützige Verein „LearningApps interaktive Bausteine“ in der Schweiz. LearningApps erfasst nach eigenen Angaben Zugriffsdaten wie die IP-Adresse,
den Zeitpunkt und den Namen der aufgerufenen Datei für anonymisierte Statistiken sowie Informationen zum Aufruf und Bearbeitungsstand der Übungen.
Beim Laden einer Übung werden außerdem ein Statistikdienst von Cloudflare und bei manchen Übungen Schriften von Google abgerufen; auch diese Anbieter (USA) erfahren deine IP-Adresse.
Für die Schweiz hat die EU-Kommission ein angemessenes Datenschutzniveau festgestellt. Mehr dazu:
<a href="https://learningapps.org/rechtliches.php" target="_blank" rel="noopener">Datenschutz bei LearningApps</a>.</p>

<h2 id="python">Python im Browser (jsDelivr)</h2>
<p>Klickst du bei einem Programm auf „Ausführen“, lädt dein Browser die Python-Umgebung Natter vom Dienst jsDelivr
(Volentio JSD Limited, England). Dabei erfährt jsDelivr unter anderem deine IP-Adresse, deinen Browser und den Zeitpunkt. Cookies setzt jsDelivr nach eigenen Angaben nicht.
Dein Programm läuft danach auf deinem Gerät und wird nicht an mich übertragen. Ruft ein Programm selbst Daten aus dem Internet ab, zum Beispiel Wetterdaten,
sieht auch dieser Dienst deine IP-Adresse.</p>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO. Mein berechtigtes Interesse ist, dass du Programme ohne Installation ausprobieren kannst.
Für das Vereinigte Königreich hat die EU-Kommission ein angemessenes Datenschutzniveau festgestellt. jsDelivr liefert Dateien über weitere Dienstleister aus,
dabei können Daten auch in andere Länder gelangen. Mehr dazu:
<a href="https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net" target="_blank" rel="noopener">Datenschutzerklärung von jsDelivr</a>.</p>

<h2 id="mail">Rückmeldungen und E-Mails</h2>
<p>Das Rückmeldeformular bei den Lernprojekten überträgt nichts, es öffnet nur dein Mailprogramm mit einem fertigen Text. Schickst du mir eine E-Mail, verarbeite ich deine
Adresse und den Inhalt, um dir zu antworten und das Material zu verbessern (Art. 6 Abs. 1 Buchst. f DSGVO). Ich lösche die Nachricht, wenn sie dafür nicht mehr gebraucht wird
und keine gesetzliche Pflicht zur Aufbewahrung besteht.</p>

<h2 id="links">Links zu anderen Seiten</h2>
<p>Bei gewöhnlichen Links werden erst dann Daten an die andere Seite übertragen, wenn du sie anklickst. Dort gilt die Datenschutzerklärung des jeweiligen Anbieters.</p>

<h2 id="rechte">Deine Rechte</h2>
<p>Du hast nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18)
und Datenübertragbarkeit (Art. 20). Schreib mir dazu einfach an die oben genannte Adresse.</p>
<p><strong>Widerspruchsrecht (Art. 21 DSGVO): Verarbeite ich Daten auf Grundlage eines berechtigten Interesses, kannst du dem aus Gründen, die sich aus deiner besonderen
Situation ergeben, jederzeit widersprechen.</strong></p>
<p>Du kannst dich außerdem bei einer Datenschutzaufsichtsbehörde beschweren (Art. 77 DSGVO). In Sachsen ist das die Sächsische Datenschutz- und Transparenzbeauftragte,
Maternistraße 17, 01067 Dresden, <a href="https://www.datenschutz.sachsen.de" target="_blank" rel="noopener">www.datenschutz.sachsen.de</a>.</p>
<p>Du bist nicht verpflichtet, Daten bereitzustellen. Ohne die Verbindungsdaten lässt sich die Seite aber technisch nicht aufrufen.
Eine automatisierte Entscheidungsfindung oder Profilbildung findet durch mich nicht statt.</p>"""
    return geruest(kurs, bereiche, "", "Datenschutzerklärung", inhalt)


# ---------------------------------------------------------------------------
def bauen():
    kurs, bereiche = laden()
    lehrplan_laden(bereiche)
    if os.path.isdir(SITE):
        def schreibbar(fn, pfad, _):  # git legt schreibgeschützte Dateien an
            os.chmod(pfad, 0o666)
            fn(pfad)
        shutil.rmtree(SITE, onexc=schreibbar)
    os.makedirs(SITE)
    shutil.copytree(VORLAGE, os.path.join(SITE, "assets"))
    schreibe(os.path.join(SITE, ".nojekyll"), "")
    # gh-pages wird per Force-Push ersetzt – ohne CNAME-Datei wäre die eigene Domain danach weg
    schreibe(os.path.join(SITE, "CNAME"), DOMAIN)  # nur der Name, ohne Zeilenumbruch (GitHub-Vorgabe)
    schreibe(os.path.join(SITE, "index.html"), startseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "hinweise.html"), hinweisseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "impressum.html"), impressumseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "datenschutz.html"), datenschutzseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "werkzeuge.html"), werkzeugseite(kurs, bereiche))
    schreibe(os.path.join(SITE, "projekte.html"), projekteseite(kurs, bereiche))
    if os.path.isfile(os.path.join(PYTHONIA, "index.html")):
        shutil.copytree(PYTHONIA, os.path.join(SITE, "pythonia"),
                        ignore=shutil.ignore_patterns(".git", ".claude", "tools", "README.md", "node_modules"))
        print("Pythonia nach pythonia/ kopiert.")
    else:
        print("Hinweis: Pythonia nicht gefunden –", PYTHONIA)
    weiter = {f"{name}/index.html": z if z.startswith("http") else "../" + z for name, z in KURZLINKS.items()}
    for ordner, z in UMGEZOGEN.items():
        weiter[ordner + "/index.html"] = weiter[ordner + "/uebungen.html"] = z
    for datei, ziel_seite in weiter.items():
        schreibe(os.path.join(SITE, *datei.split("/")),
                 '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">'
                 f'<meta http-equiv="refresh" content="0; url={ziel_seite}"><meta name="robots" content="noindex">'
                 f'<title>Weiterleitung</title></head><body><p><a href="{ziel_seite}">Weiter</a></p></body></html>')
    if os.path.isfile(WICHTEL):
        for ziel in ("weihnachten", "wichtel"):
            os.makedirs(os.path.join(SITE, ziel), exist_ok=True)
            shutil.copy2(WICHTEL, os.path.join(SITE, ziel, "index.html"))
        print("Wichtelwerkstatt nach weihnachten/ und wichtel/ kopiert.")
    else:
        print("Hinweis: Wichtelwerkstatt nicht gefunden –", WICHTEL)
    anzahl = 6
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
        print("Hinweis: Unterrichtsmappe nicht gebaut (py mappe.py) – fehlt online unter", MAPPE_ORDNER)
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
        subprocess.run(["git", "-c", f"user.name={name}", "-c", f"user.email={mail}", *args], cwd=SITE, check=True)
    git("init", "-q", "-b", "gh-pages")
    git("add", "-A")
    git("commit", "-q", "-m", f"Seite gebaut aus {stand}")
    git("push", "-q", "--force", remote, "gh-pages")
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
