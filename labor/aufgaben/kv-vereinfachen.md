# Vereinfachen mit dem KV-Diagramm

Nach Aufgabe 3.4.1 aus dem Kurs. Öffne „KV“ und wähle jeweils eine eigene Funktion. Trag die Einsen ein, bilde möglichst große Gruppen und schreib die vereinfachte Formel auf.

```app logik Leere Schaltung
{"teile":[],"draehte":[],"module":{},"kv":{"namen":["A","B"],"ziel":"","werte":"","gruppen":[],"formel":"","auf":true}}
```

## 1. Zwei Variablen

f = (¬A ∧ ¬B) ∨ (¬A ∧ B) ∨ (A ∧ ¬B)

```pruefen logik
kv: (¬A ∧ ¬B) ∨ (¬A ∧ B) ∨ (A ∧ ¬B)
```

## 2. Drei Variablen

f = (A ∧ B ∧ C) ∨ (A ∧ ¬B ∧ ¬C) ∨ (¬A ∧ ¬B ∧ ¬C) ∨ (¬A ∧ B ∧ C)

```tipp Über den Rand
Der linke und der rechte Rand liegen nebeneinander. Eine Gruppe darf dort weitergehen.
```

```pruefen logik
kv: (A ∧ B ∧ C) ∨ (A ∧ ¬B ∧ ¬C) ∨ (¬A ∧ ¬B ∧ ¬C) ∨ (¬A ∧ B ∧ C)
```

## 3. Vier Variablen

f = (A ∧ B ∧ C ∧ D) ∨ (¬A ∧ B ∧ ¬C ∧ D) ∨ (¬A ∧ B ∧ C ∧ D) ∨ (¬A ∧ B ∧ ¬C ∧ ¬D) ∨ (¬A ∧ B ∧ C ∧ ¬D) ∨ (A ∧ ¬B ∧ C ∧ ¬D) ∨ (A ∧ ¬B ∧ C ∧ D)

```pruefen logik
kv: (A ∧ B ∧ C ∧ D) ∨ (¬A ∧ B ∧ ¬C ∧ D) ∨ (¬A ∧ B ∧ C ∧ D) ∨ (¬A ∧ B ∧ ¬C ∧ ¬D) ∨ (¬A ∧ B ∧ C ∧ ¬D) ∨ (A ∧ ¬B ∧ C ∧ ¬D) ∨ (A ∧ ¬B ∧ C ∧ D)
```

Lässt sich eine der drei Formeln mit dem Distributivgesetz noch weiter zusammenfassen?

```antwort

```
