# Vom Halbaddierer zum Volladdierer

```app logik Leere Schaltung
{"teile":[],"draehte":[],"module":{}}
```

## 1. Halbaddierer

Ein Halbaddierer addiert zwei Bits **A** und **B**. Die Lampen heißen **S** (Summe) und **Ü** (Übertrag).

```pruefen logik
formel: S = A ⊕ B; Ü = A ∧ B
```

## 2. Baustein daraus machen

Wähle die Schaltung aus und speichere sie als Modul. So kannst du den Halbaddierer wie ein Gatter verwenden.

## 3. Volladdierer

Der Volladdierer hat zusätzlich den Eingang **C** für den Übertrag der vorigen Stelle. Baue ihn aus zwei Halbaddierern und einem ODER.

```pruefen logik
formel: S = A ⊕ B ⊕ C; Ü = (A ∧ B) ∨ (A ∧ C) ∨ (B ∧ C)
```

Warum genügt am Ende ein ODER, obwohl man dort auch XOR nehmen könnte?

```antwort

```
