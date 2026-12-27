export const BEISPIELE = [
  { titel: 'Zwei Zahlen addieren', stand: { modell: 'klein', quelle: `; Addiert die Zellen 10 und 11.
0:  LOAD 10
1:  ADD 11
2:  STORE 12   ; Ergebnis merken
3:  OUT
4:  HLT

10: 7
11: 5
12: 0
` } },
  { titel: 'Herunterzählen', stand: { modell: 'klein', quelle: `; Zählt von 5 bis 1.
      LOAD zahl
los:  JZ ende      ; fertig bei 0
      OUT
      SUB eins
      JMP los
ende: HLT

zahl: 5
eins: 1
` } },
  { titel: 'Malnehmen ohne Mal-Befehl', stand: { modell: 'klein', quelle: `; Rechnet a mal b: b-mal wird a addiert.
los:  LOAD b
      JZ ende
      SUB eins
      STORE b
      LOAD summe
      ADD a
      STORE summe
      JMP los
ende: LOAD summe
      OUT
      HLT

a:     6
b:     4
summe: 0
eins:  1
` } },
  { titel: 'Die größere von zwei Zahlen', stand: { modell: 'gross', eingaben: '12 30', quelle: `; Liest zwei Zahlen und gibt die größere aus.
      IN
      STORE a
      IN
      STORE b
      SUB a        ; b - a
      JN links     ; negativ: a ist größer
      LOAD b
      OUT
      HLT
links: LOAD a
      OUT
      HLT

a:    0
b:    0
` } },
  { titel: 'Eine Liste zusammenzählen', stand: { modell: 'gross', quelle: `; In "stelle" steht die Adresse der nächsten Zahl.
los:    LOAD anzahl
        JZ ende
        SUB #1
        STORE anzahl
        LOAD summe
        ADD (stelle)   ; Zahl, auf die stelle zeigt
        STORE summe
        LOAD stelle
        ADD #1
        STORE stelle
        JMP los
ende:   LOAD summe
        OUT
        HLT

anzahl: 5
stelle: 40
summe:  0

40: 12
41: 7
42: 30
43: 1
44: 25
` } },
  { titel: 'Größter gemeinsamer Teiler', stand: { modell: 'gross', eingaben: '84 36', quelle: `; Euklidischer Algorithmus
      IN
      STORE a
      IN
      STORE b
los:  LOAD b
      JZ ende
      STORE merke
      LOAD a
      MOD b        ; Rest von a durch b
      STORE b
      LOAD merke
      STORE a
      JMP los
ende: LOAD a
      OUT
      HLT

a:     0
b:     0
merke: 0
` } },
  { titel: 'Ein Programm ändert sich selbst', stand: { modell: 'klein', quelle: `; Zählt die Zellen 25 bis 28 zusammen.
; Dazu erhöht das Programm die Adresse
; in seinem eigenen ADD-Befehl.
los:   LOAD summe
hier:  ADD 25
       STORE summe
       LOAD hier     ; der Befehl als Zahl
       ADD eins
       STORE hier
       LOAD rest
       SUB eins
       STORE rest
       JZ ende
       JMP los
ende:  LOAD summe
       OUT
       HLT

summe: 0
eins:  1
rest:  4

25: 3
26: 8
27: 2
28: 9
` } },
];
