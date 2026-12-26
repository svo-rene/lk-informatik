# Ein Umrechner mit Fenster

Bisher liefen deine Programme in der Konsole. Jetzt baust du ein Fenster mit tkinter: Es rechnet Grad Celsius in Fahrenheit um.

```app python Angefangenes Fenster
{"dateien":{"main.py":"import tkinter as tk\n\n\ndef umrechnen(celsius):\n    return 0\n\n\ndef klick():\n    wert = float(eingabe.get())\n    ausgabe.config(text=str(umrechnen(wert)) + \" °F\")\n\n\nfenster = tk.Tk()\nfenster.title(\"Umrechner\")\nfenster.geometry(\"260x150\")\n\ntk.Label(fenster, text=\"Grad Celsius\").pack(pady=(12, 0))\neingabe = tk.Entry(fenster, width=10)\neingabe.pack(pady=6)\ntk.Button(fenster, text=\"Umrechnen\", command=klick).pack()\nausgabe = tk.Label(fenster, text=\"\")\nausgabe.pack(pady=8)\n\nfenster.mainloop()\n"},"offen":"main.py"}
```

## 1. Rechnen

Die Formel lautet F = C · 1,8 + 32. Ergänze die Funktion und probiere das Fenster aus.

```pruefen python
aufruf: umrechnen(0) = 32
aufruf: umrechnen(100) = 212
aufruf: umrechnen(-40) = -40
```

## 2. Falsche Eingaben

Tippe ein Wort statt einer Zahl ein. Fange den Fehler mit `try` und `except ValueError` ab und zeige einen Hinweis im Fenster.

```pruefen python
enthaelt: try, except
```

## 3. Selbst gestalten

Baue unter „GUI“ ein eigenes Fenster: Umrechner in beide Richtungen, Währungsrechner oder Notenrechner.
