"""Die Musik von Helgrind: Noten und Synthesizer in einem. Alle Melodien sind eigens dafür geschrieben, nichts ist gesampelt.

Aufruf:  python tools/musik.py            (alle Stücke nach musik/)
         python tools/musik.py boss1      (nur dieses)
Braucht numpy, scipy, numba und ffmpeg.

Jedes Stück besteht aus Spuren, die gleich lang sind und im Spiel übereinander laufen (musik.js):
  a = Schlagzeug, Bass, Fläche    b = Melodie und mehr Schlagzeug, sobald gekämpft wird    c = nur Bosse, ab der zweiten Gestalt
Alles klingt im Kreis: Hall und Echo vom Ende liegen schon am Anfang. Vor und nach der Schleife steht je RAND Sekunden
Überlappung, damit die Lücken, die MP3 an den Dateirändern lässt, nie zu hören sind.
"""
import os, subprocess, sys
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt

SR, RAND = 44100, .2
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musik')
TON = {'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
rng = np.random.default_rng(7)

def halbton(n):
    x = TON[n[0]]; r = n[1:]
    while r and r[0] in '#b': x += 1 if r[0] == '#' else -1; r = r[1:]
    return x, r
def midi(n): x, o = halbton(n); return 12*(int(o)+1)+x
hz = lambda m: 440*2**((m-69)/12)
def akkord(a):
    x, art = halbton(a[0].lower()+a[1:])
    return x, {'':(0,4,7), 'm':(0,3,7), 'dim':(0,3,6)}[art]

# ---------------------------------------------------------------- Klangerzeugung
@njit(cache=True)
def blep(t, dt):
    if t < dt: t /= dt; return t+t-t*t-1.
    if t > 1.-dt: t = (t-1.)/dt; return t*t+t+t+1.
    return 0.

@njit(cache=True)
def stimme(n, halt, f0, f1, gleit, verst, lautst, seite, form, weite, an, ab, bleib, aus, fc, fenv, fab, res, vib, phase):
    """Eine Note: mehrere Oszillatoren, Hüllkurve, zwei Tiefpässe mit eigener Hüllkurve, Vibrato. form 0 = Säge, 1 = Rechteck, 2 = Sinus"""
    out = np.zeros((2, n)); k = len(verst); ph = phase.copy(); s = np.zeros((2, 4)); env = 0.; sr = 44100.
    for i in range(n):
        t = i/sr
        if i < halt: env = t/an if t < an else bleib+(1-bleib)*np.exp(-(t-an)/ab); e = env
        else: e = env*np.exp(-(i-halt)/sr/aus)
        g = f1+(f0-f1)*np.exp(-t/gleit) if gleit > 0 else f1
        if vib > 0 and t > .16: g *= 1+vib*min(1., (t-.16)*4)*np.sin(6.283*5.6*t)
        l = r = 0.
        for j in range(k):
            dt = g*verst[j]/sr; ph[j] += dt
            if ph[j] >= 1: ph[j] -= 1
            p = ph[j]
            if form[j] == 0: x = 2*p-1-blep(p, dt)
            elif form[j] == 1:
                q = p+1-weite
                if q >= 1: q -= 1
                x = (2*p-1-blep(p, dt))-(2*q-1-blep(q, dt))
            else: x = np.sin(6.2832*p)
            x *= lautst[j]; l += x*(1-max(0., seite[j])); r += x*(1+min(0., seite[j]))
        c = min(16000., fc+fenv*np.exp(-t/fab)); w = np.tan(3.14159*c/sr); a1 = 1/(1+w*(w+res)); a2 = w*a1; a3 = w*a2
        for h in range(2):
            x = l if h == 0 else r
            v3 = x-s[h,1]; v1 = a1*s[h,0]+a2*v3; v2 = s[h,1]+a2*s[h,0]+a3*v3; s[h,0] = 2*v1-s[h,0]; s[h,1] = 2*v2-s[h,1]
            y = v2; v3 = y-s[h,3]; v1 = a1*s[h,2]+a2*v3; v2 = s[h,3]+a2*s[h,2]+a3*v3; s[h,2] = 2*v1-s[h,2]; s[h,3] = 2*v2-s[h,3]
            out[h,i] = v2*e
    return out

#        Oszillatoren (Verstimmung, Lautstärke, Seite, Form), Breite, an, ab, bleib, aus, Filter: Grund, Hub, Abfall, Dämpfung, Vibrato
KL = {
 'bass':   ([(1,.5,0,0),(1.006,.35,.3,0),(.994,.35,-.3,0),(.5,.55,0,1)], .5, .002,.16,.55,.03, 240,2600,.09, .75, 0),
 'sub':    ([(1,1,0,2)], .5, .004,.3,.8,.04, 900,0,.1, 1.4, 0),
 'arp':    ([(1,.6,-.2,1),(1.004,.5,.35,0)], .28, .002,.09,.12,.06, 700,5200,.07, .7, 0),
 'cemb':   ([(1,.55,0,1),(2.003,.4,.4,1),(1.001,.35,-.4,0)], .12, .001,.2,.04,.05, 2600,9000,.10, 1.1, 0),
 'glocke': ([(1,.7,0,2),(2.756,.28,.5,2),(5.404,.12,-.5,2),(2.0,.25,-.2,2)], .5, .001,.5,.02,.5, 9000,0,.1, 1.4, 0),
 'flaeche':([(1,.3,0,0),(1.007,.3,.8,0),(.993,.3,-.8,0),(2.004,.14,.5,0),(1.996,.14,-.5,0)], .5, .12,1.2,.8,.25, 950,900,.6, 1.2, 0),
 'orgel':  ([(1,.5,0,2),(2,.45,.2,2),(3,.3,-.3,2),(4,.28,.3,2),(6,.16,-.4,2),(8,.16,.4,2),(.5,.4,0,2),(1.003,.12,0,0)], .5, .006,1,.92,.07, 7000,0,.1, 1.4, .0025),
 'chor':   ([(1,.3,.7,0),(1.009,.3,-.7,0),(.992,.3,.2,0),(2.0,.2,0,2)], .5, .09,1,.9,.3, 1250,300,.3, .5, .004),
 'lead':   ([(1,.55,0,0),(1.008,.42,.55,0),(.992,.42,-.55,0),(1,.28,0,1),(2.002,.13,0,0)], .32, .004,.35,.75,.07, 1900,4200,.16, .75, .0075),
 'lead2':  ([(1,.6,0,1),(1.006,.4,-.6,0),(.995,.4,.6,0)], .22, .004,.3,.7,.07, 1600,3400,.14, .8, .006),
 'stoss':  ([(1,.4,.6,0),(1.01,.4,-.6,0),(.99,.4,0,0),(2.01,.25,.3,0)], .5, .003,.14,.2,.09, 900,6500,.10, .8, 0),
 'gitarre':([(1,.7,0,0),(1.004,.6,0,0),(1.4983,.6,0,0),(2.003,.4,0,0)], .5, .002,.35,.75,.03, 1200,5000,.09, .9, 0),
}

class Spur:
    """Ein Kreis-Puffer: Was hinten übersteht, klingt vorne weiter."""
    def __init__(s, n): s.x = np.zeros((2, n)); s.n = n
    def leg(s, i, y, g=1.):
        i = int(i) % s.n; m = y.shape[1]
        while m:
            k = min(m, s.n-i); s.x[:, i:i+k] += g*y[:, :k]; y = y[:, k:]; m -= k; i = 0

def note(sp, kl, start, dauer, m, g=1., von=None, seite=0, brillanz=1.):
    o, weite, an, ab, bl, aus, fc, fe, fab, res, vib = KL[kl]; h = int(dauer*SR); n = h+int(aus*6*SR); f = hz(m)
    v = np.array([float(x[0]) for x in o]); la = np.array([float(x[1]) for x in o]); se = np.array([float(x[2]) for x in o]); fo = np.array([x[3] for x in o])
    spur = min(1.6, max(.7, (f/400)**.35))   # hohe Noten öffnen den Filter etwas mehr
    y = stimme(n, h, hz(von) if von else f, f, .035 if von else 0., v, la, se, fo, weite, an, ab, bl, aus, fc*spur*brillanz, fe*brillanz, fab, res, vib, rng.random(len(o)))
    if seite: y = y*np.array([[1-max(0, seite)], [1+min(0, seite)]])
    sp.leg(start*SR, y, g)

def rausch(n): return rng.standard_normal((2, n))
def filt(x, art, f, o=2): return sosfilt(butter(o, f, art, fs=SR, output='sos'), x)
def kreisfilt(x, art, f, o=2): return filt(np.concatenate([x, x], 1), art, f, o)[:, x.shape[1]:]
def zeit(s): return np.arange(int(s*SR))/SR
def mono(x): return np.stack([x, x])

def trommeln():
    d = {}; t = zeit(.34); p = 2*np.pi*np.cumsum(50+135*np.exp(-t/.022)+60*np.exp(-t/.004))/SR
    d['kick'] = mono(np.tanh(2.2*np.sin(p)*np.exp(-t/.13))*.95+.25*filt(rausch(len(t)), 'high', 2500)[0]*np.exp(-t/.004))
    t = zeit(.42); tor = np.where(t < .19, 1, np.exp(-(t-.19)/.018))          # Hall, der plötzlich abreißt: der Klang der Achtziger
    d['snare'] = 1.05*mono(np.sin(2*np.pi*np.cumsum(185+90*np.exp(-t/.015))/SR)*np.exp(-t/.07))+.5*filt(rausch(len(t)), 'band', [900, 9500])*np.exp(-t/.075)+.2*filt(rausch(len(t)), 'band', [500, 6500])*tor
    t = zeit(.2); d['hat'] = .5*filt(rausch(len(t)), 'high', 8200)*np.exp(-t/.02); d['offen'] = .42*filt(rausch(len(t)), 'high', 7600)*np.exp(-t/.075)
    t = zeit(2.2); d['becken'] = .36*filt(rausch(len(t)), 'high', 4200)*(np.exp(-t/.55)+.8*np.exp(-t/.05)); t = zeit(1.4); d['sog'] = .3*filt(rausch(len(t)), 'high', 3000)*np.exp((t-1.4)/.28)
    for n, f in (('tom1', 170), ('tom2', 125), ('tom3', 88)): t = zeit(.4); d[n] = 1.0*mono(np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t/.03)))/SR)*np.exp(-t/.13))+.12*filt(rausch(len(t)), 'band', [400, 5000])*np.exp(-t/.05)
    t = zeit(.25); d['klatsch'] = .55*filt(rausch(len(t)), 'band', [1000, 6000])*sum(np.where(t >= a, np.exp(-(t-a)/b), 0) for a, b in ((0,.008),(.011,.008),(.022,.07)))
    return d
TR = trommeln()

_ir = {}
def hall(x, laenge, menge, dunkel=5200):
    n = x.shape[1]; k = (n, laenge, dunkel)
    if k not in _ir:
        t = zeit(min(laenge*3, n/SR*.9)); ir = filt(filt(rausch(len(t))*np.exp(-t/laenge*2.3)*np.minimum(1, t/.012), 'low', dunkel), 'high', 260); ir /= np.sqrt((ir**2).sum(1, keepdims=True)); _ir[k] = np.fft.rfft(ir, n)
    return menge*np.fft.irfft(np.fft.rfft(x)*_ir[k], n)
def echo(x, dt, menge, zurueck=.45, mal=6):
    y = np.zeros_like(x); m = kreisfilt(x, 'band', [350, 5200])
    for i in range(1, mal+1): z = np.roll(m, int(round(i*dt*SR)), 1); y += menge*zurueck**(i-1)*(z*np.array([[1.], [.35]]) if i % 2 else z*np.array([[.35], [1.]]))
    return y

# ---------------------------------------------------------------- Noten. Je Takt 16 Sechzehntel, „d5.3“ = Ton d5, drei Sechzehntel lang, „-“ = Pause
STUECKE = {
 'lager': dict(tempo=92, stil='lager', teile=[
  ('Dm Bb F C', 'a5.6 f5.2 d5.8 | f5.6 d5.2 bb4.8 | c5.4 f5.4 a5.6 g5.2 | g5.12 -.4'),
  ('Dm Bb Gm A', 'a5.6 d6.2 c6.4 a5.4 | bb5.6 a5.2 f5.8 | g5.4 bb5.4 d6.6 c6.2 | a5.8 c#5.4 e5.4'),
  ('Bb C Am Dm', 'd6.8 f5.4 bb5.4 | c6.8 e5.4 g5.4 | e5.6 g5.2 a5.4 c6.4 | a5.12 -.4'),
  ('Gm Bb A A', 'bb5.6 a5.2 g5.4 d5.4 | f5.6 g5.2 bb5.4 d6.4 | c#6.8 a5.8 | e5.8 g5.4 e5.4')]),
 'ebene1': dict(tempo=144, stil='gruft', teile=[
  ('Dm Bb C Dm Gm Dm Edim A', 'd5.3 a4.1 d5.2 e5.2 f5.4 e5.2 d5.2 | d5.3 bb4.1 d5.2 f5.2 g5.4 f5.2 d5.2 | e5.3 c5.1 e5.2 g5.2 c6.4 bb5.2 g5.2 | a5.6 g5.2 f5.2 e5.2 d5.4 | bb5.3 g5.1 d5.2 g5.2 bb5.4 a5.2 g5.2 | a5.3 f5.1 d5.2 f5.2 a5.4 g5.2 f5.2 | g5.3 e5.1 bb4.2 e5.2 g5.2 f5.2 e5.2 d5.2 | c#5.4 e5.4 a5.4 g5.2 e5.2'),
  ('Dm Bb C F Gm Bb A A', 'd5.3 a4.1 d5.2 e5.2 f5.4 e5.2 d5.2 | d5.3 bb4.1 d5.2 f5.2 g5.4 f5.2 d5.2 | e5.3 g5.1 c6.4 d6.2 c6.2 bb5.2 g5.2 | a5.6 c6.2 f6.4 e6.2 c6.2 | d6.3 bb5.1 g5.2 bb5.2 d6.4 c6.2 bb5.2 | d6.3 bb5.1 f5.2 bb5.2 d6.2 e6.2 f6.2 d6.2 | e6.4 c#6.2 a5.2 e6.4 g6.4 | a5.1 bb5.1 c#6.1 d6.1 e6.2 c#6.2 a5.8'),
  ('Bb C Am Dm Gm C F A', 'f5.6 g5.2 a5.4 bb5.4 | g5.6 a5.2 bb5.4 c6.4 | a5.6 c6.2 e6.4 c6.4 | d6.8 a5.4 f5.4 | g5.4 bb5.4 d6.6 c6.2 | e6.6 d6.2 c6.4 g5.4 | f6.8 c6.4 a5.4 | e6.4 c#6.4 a5.4 g5.2 e5.2'),
  ('Dm Gm C F Bb Edim A A', 'a5.2 d6.2 f6.2 e6.1 d6.1 a5.2 f5.2 d5.2 f5.2 | bb5.2 d6.2 g6.2 f6.1 d6.1 bb5.2 g5.2 d5.2 g5.2 | g5.2 c6.2 e6.2 d6.1 c6.1 g5.2 e5.2 c5.2 e5.2 | a5.2 c6.2 f6.2 e6.1 c6.1 a5.2 f5.2 c5.2 f5.2 | f5.2 bb5.2 d6.2 c6.1 bb5.1 f5.2 d5.2 bb4.2 d5.2 | g5.2 bb5.2 e6.2 d6.1 bb5.1 g5.2 e5.2 bb4.2 e5.2 | a5.1 c#6.1 e6.1 c#6.1 a5.1 c#6.1 e6.1 g6.1 e6.4 c#6.4 | d6.1 c#6.1 bb5.1 a5.1 g5.1 f5.1 e5.1 c#5.1 a4.2 c#5.2 e5.2 a5.2')]),
 'ebene2': dict(tempo=150, stil='eis', teile=[
  ('Bm G D A Bm G Em F#', 'f#5.3 b5.3 f#5.2 d5.3 c#5.3 b4.2 | d5.3 g5.3 d5.2 b4.3 d5.3 g5.2 | f#5.3 a5.3 d6.2 c#6.3 a5.3 f#5.2 | e5.6 c#5.2 e5.4 a5.4 | f#5.3 b5.3 d6.2 c#6.3 b5.3 f#5.2 | g5.3 b5.3 d6.2 e6.3 d6.3 b5.2 | g5.3 e5.3 b5.2 g5.3 e5.3 g5.2 | a#5.6 c#6.2 f#5.8'),
  ('Bm A G D Em G F# F#', 'd6.6 c#6.2 b5.4 f#5.4 | c#6.6 b5.2 a5.4 e5.4 | b5.6 a5.2 g5.4 d5.4 | a5.4 f#5.4 d6.8 | e6.6 d6.2 b5.4 g5.4 | d6.6 c#6.2 b5.4 d6.4 | c#6.4 a#5.4 f#6.8 | e6.2 d6.2 c#6.2 a#5.2 c#6.4 f#5.4'),
  ('G A F#m Bm G A D F#', 'b5.2 d6.2 g6.4 f#6.2 d6.2 b5.4 | c#6.2 e6.2 a6.4 g6.2 e6.2 c#6.4 | a5.2 c#6.2 f#6.4 e6.2 c#6.2 a5.4 | b5.2 d6.2 f#6.4 d6.2 c#6.2 b5.4 | d6.4 g6.4 f#6.2 g6.2 d6.4 | e6.4 a6.4 g6.2 e6.2 c#6.4 | f#6.8 a6.4 f#6.4 | f#6.4 e6.2 c#6.2 a#5.4 c#6.4'),
  ('Em A D G C#dim F# Bm F#', 'g6.3 f#6.1 e6.4 b5.4 g5.4 | c#6.3 d6.1 e6.4 c#6.4 a5.4 | f#6.3 e6.1 d6.4 a5.4 f#5.4 | b5.3 c#6.1 d6.4 b5.4 g5.4 | e6.3 d6.1 c#6.4 g5.4 e5.4 | c#6.3 b5.1 a#5.4 c#6.4 e6.4 | d6.4 f#6.4 b6.8 | a#5.2 b5.2 c#6.2 d6.2 e6.2 c#6.2 a#5.2 f#5.2')]),
 'ebene3': dict(tempo=156, stil='glut', teile=[
  ('Em Em F G Em C Am B', 'e5.2 g5.1 e5.1 b5.2 a5.1 g5.1 f#5.2 g5.2 e5.4 | e5.2 g5.1 e5.1 b5.2 c6.1 b5.1 a5.2 g5.2 b5.4 | a5.2 c6.1 a5.1 f5.2 g5.1 a5.1 c6.4 a5.4 | b5.2 d6.1 b5.1 g5.2 a5.1 b5.1 d6.4 b5.4 | e6.4 b5.2 g5.2 e5.2 g5.2 b5.4 | e6.4 c6.2 g5.2 e5.2 g5.2 c6.4 | e6.2 c6.2 a5.4 c6.2 b5.2 a5.4 | d#6.4 b5.4 f#5.2 a5.2 b5.4'),
  ('Em G F Em C D B B', 'e5.2 g5.1 e5.1 b5.2 a5.1 g5.1 f#5.2 g5.2 e5.4 | d6.2 b5.1 d6.1 g6.2 f#6.1 d6.1 b5.4 d6.4 | c6.2 a5.1 c6.1 f6.2 e6.1 c6.1 a5.4 c6.4 | b5.2 g5.1 b5.1 e6.2 d6.1 b5.1 g5.4 e5.4 | c6.4 e6.4 g6.4 e6.4 | d6.4 f#6.4 a6.4 f#6.4 | b5.2 d#6.2 f#6.2 a6.2 g6.2 f#6.2 d#6.4 | b5.1 c6.1 d#6.1 e6.1 f#6.2 d#6.2 b5.8'),
  ('C D Em G Am D B B', 'e6.8 g5.4 c6.4 | f#6.8 a5.4 d6.4 | g6.6 f#6.2 e6.4 b5.4 | d6.8 b5.4 g5.4 | c6.6 d6.2 e6.4 a6.4 | f#6.6 e6.2 d6.4 a5.4 | d#6.8 f#6.8 | a6.4 g6.2 f#6.2 d#6.4 b5.4'),
  ('Am Dm G C F F#dim B B', 'c6.2 b5.1 a5.1 e6.2 c6.2 a5.2 e5.2 a5.2 c6.2 | d6.2 c6.1 b5.1 f6.2 d6.2 a5.2 f5.2 a5.2 d6.2 | b5.2 a5.1 g5.1 d6.2 b5.2 g5.2 d5.2 g5.2 b5.2 | c6.2 b5.1 g5.1 e6.2 c6.2 g5.2 e5.2 g5.2 c6.2 | a5.2 g5.1 f5.1 c6.2 a5.2 f5.2 c5.2 f5.2 a5.2 | c6.2 a5.1 f#5.1 a5.2 c6.2 f#6.2 c6.2 a5.2 f#5.2 | b5.1 d#6.1 f#6.1 d#6.1 b5.1 d#6.1 f#6.1 a6.1 f#6.4 d#6.4 | a5.2 f#5.2 d#5.2 f#5.2 b5.8')]),
 'mini': dict(tempo=156, stil='mini', teile=[
  ('Am F G Am Dm Am E E', 'a5.2 e5.2 a5.1 b5.1 c6.2 b5.2 a5.2 e5.4 | a5.2 f5.2 a5.1 b5.1 c6.2 d6.2 c6.2 a5.4 | b5.2 g5.2 b5.1 c6.1 d6.2 e6.2 d6.2 b5.4 | c6.4 b5.2 a5.2 e5.8 | d6.2 a5.2 d6.1 e6.1 f6.2 e6.2 d6.2 a5.4 | c6.2 a5.2 c6.1 d6.1 e6.2 d6.2 c6.2 a5.4 | b5.2 g#5.2 b5.2 d6.2 f6.2 e6.2 d6.2 b5.2 | g#5.4 b5.4 e6.8'),
  ('F G Em Am Dm Bdim E E', 'c6.6 a5.2 f6.8 | d6.6 b5.2 g6.8 | e6.6 d6.2 b5.4 g5.4 | c6.6 b5.2 a5.8 | f6.3 e6.3 d6.2 a5.4 d6.4 | f6.3 d6.3 b5.2 f5.4 b5.4 | e5.1 g#5.1 b5.1 d6.1 e6.1 d6.1 b5.1 g#5.1 e6.4 g#6.4 | f6.2 e6.2 d6.2 b5.2 g#5.4 b5.4')]),
 'boss1': dict(tempo=160, stil='orgel', teile=[
  ('Cm G Ab G Cm Fm G G', 'c6.1 b5.1 c6.4 g5.2 eb5.2 g5.2 c6.4 | d6.1 c6.1 d6.4 b5.2 g5.2 b5.2 d6.4 | eb6.1 d6.1 eb6.4 c6.2 ab5.2 c6.2 eb6.4 | d6.2 c6.2 b5.2 ab5.2 g5.8 | g5.2 c6.2 eb6.2 g6.2 f6.2 eb6.2 d6.2 c6.2 | ab5.2 c6.2 f6.2 ab6.2 g6.2 f6.2 eb6.2 c6.2 | b5.4 d6.4 g6.4 f6.2 d6.2 | ab6.1 g6.1 f6.1 eb6.1 d6.1 c6.1 b5.1 ab5.1 g5.8'),
  ('Cm Bb Ab G Fm Ddim G G', 'eb6.3 d6.3 c6.2 g5.8 | d6.3 c6.3 bb5.2 f5.8 | c6.3 bb5.3 ab5.2 eb5.4 ab5.4 | b5.4 d6.4 g5.8 | f6.3 eb6.3 c6.2 ab5.4 f5.4 | ab5.3 f5.3 d5.2 f5.4 ab5.4 | g5.2 b5.2 d6.2 f6.2 ab6.2 g6.2 f6.2 d6.2 | b5.4 g5.4 g6.8'),
  ('Ab Bb Gm Cm Ab Bb Eb G', 'c6.6 eb6.2 ab6.8 | d6.6 f6.2 bb6.8 | bb5.6 d6.2 g6.4 f6.4 | eb6.6 d6.2 c6.4 g5.4 | ab5.4 c6.4 eb6.4 ab6.4 | bb5.4 d6.4 f6.4 bb6.4 | g6.6 f6.2 eb6.4 bb5.4 | b5.2 d6.2 g6.4 f6.4 d6.4'),
  ('Fm Bb Eb Ab Ddim G Cm G', 'c6.1 ab5.1 f5.1 ab5.1 c6.1 f6.1 ab6.1 f6.1 c6.4 ab5.4 | d6.1 bb5.1 f5.1 bb5.1 d6.1 f6.1 bb6.1 f6.1 d6.4 bb5.4 | bb5.1 g5.1 eb5.1 g5.1 bb5.1 eb6.1 g6.1 eb6.1 bb5.4 g5.4 | c6.1 ab5.1 eb5.1 ab5.1 c6.1 eb6.1 ab6.1 eb6.1 c6.4 ab5.4 | f6.1 d6.1 ab5.1 d6.1 f6.1 d6.1 ab5.1 d6.1 f6.4 ab6.4 | g6.2 f6.2 d6.2 b5.2 g5.2 b5.2 d6.2 f6.2 | eb6.4 c6.4 g5.2 ab5.2 g5.4 | g5.1 ab5.1 b5.1 c6.1 d6.1 eb6.1 f6.1 g6.1 b5.4 d6.4')]),
 'boss2': dict(tempo=154, stil='kristall', teile=[
  ('Gm Eb F Gm Cm Gm D D', 'g5.3 bb5.3 d6.2 g6.4 f6.2 d6.2 | eb6.3 d6.3 bb5.2 g5.4 bb5.4 | c6.3 a5.3 f5.2 a5.4 c6.4 | bb5.6 a5.2 g5.8 | eb6.3 c6.3 g5.2 c6.4 eb6.4 | d6.3 bb5.3 g5.2 bb5.4 d6.4 | c6.2 a5.2 f#5.2 a5.2 c6.2 eb6.2 d6.2 c6.2 | a5.4 f#5.4 d6.8'),
  ('Gm F Eb Bb Cm Adim D D', 'g6.6 f#6.2 g6.4 d6.4 | f6.6 eb6.2 f6.4 c6.4 | eb6.6 d6.2 eb6.4 bb5.4 | d6.4 bb5.4 f5.8 | g5.2 c6.2 eb6.2 g6.2 eb6.4 c6.4 | a5.2 c6.2 eb6.2 a6.2 g6.4 eb6.4 | f#6.8 a6.4 f#6.4 | d6.2 eb6.1 d6.1 c6.2 a5.2 f#5.4 a5.4'),
  ('Eb F Dm Gm Eb F Bb D', 'bb5.4 eb6.4 g6.8 | c6.4 f6.4 a6.8 | a5.4 d6.4 f6.6 e6.2 | d6.6 c6.2 bb5.4 g5.4 | g6.4 f6.2 eb6.2 bb5.8 | a6.4 g6.2 f6.2 c6.8 | bb6.6 a6.2 f6.4 d6.4 | a5.2 c6.2 d6.2 f#6.2 a6.8'),
  ('Cm F Bb Eb Adim D Gm D', 'eb6.1 d6.1 c6.1 g5.1 eb6.1 d6.1 c6.1 g5.1 c6.2 eb6.2 g6.4 | c6.1 bb5.1 a5.1 f5.1 c6.1 bb5.1 a5.1 f5.1 a5.2 c6.2 f6.4 | d6.1 c6.1 bb5.1 f5.1 d6.1 c6.1 bb5.1 f5.1 bb5.2 d6.2 f6.4 | bb5.1 a5.1 g5.1 eb5.1 bb5.1 a5.1 g5.1 eb5.1 g5.2 bb5.2 eb6.4 | c6.1 bb5.1 a5.1 eb5.1 c6.1 bb5.1 a5.1 eb5.1 a5.2 c6.2 eb6.4 | d6.1 c6.1 a5.1 f#5.1 d6.1 c6.1 a5.1 f#5.1 a5.2 d6.2 f#6.4 | g6.4 d6.2 bb5.2 g5.8 | d5.1 eb5.1 f#5.1 g5.1 a5.1 bb5.1 c6.1 d6.1 f#6.4 a5.4')]),
 'boss3': dict(tempo=168, stil='metall', teile=[
  ('Fm Fm Gb Fm Db Eb C C', 'f5.2 ab5.1 f5.1 c6.1 b5.1 c6.2 ab5.2 f5.2 c5.4 | f5.2 ab5.1 f5.1 c6.1 b5.1 c6.2 eb6.2 c6.2 ab5.4 | gb5.2 bb5.1 gb5.1 db6.1 c6.1 db6.2 bb5.2 gb5.2 bb5.4 | c6.2 ab5.2 f5.2 ab5.2 c6.2 f6.2 c6.4 | f6.3 db6.3 ab5.2 f5.2 ab5.2 db6.4 | g6.3 eb6.3 bb5.2 g5.2 bb5.2 eb6.4 | e6.2 g6.2 c6.2 e6.2 g5.2 c6.2 e5.2 g5.2 | c6.1 db6.1 e6.1 f6.1 g6.2 e6.2 c6.8'),
  ('Fm Ab Gb Fm Bbm Db C C', 'ab6.4 f6.2 c6.2 ab5.4 c6.4 | eb6.4 c6.2 ab5.2 eb5.4 ab5.4 | db6.4 bb5.2 gb5.2 bb5.4 db6.4 | c6.6 bb5.2 ab5.4 f5.4 | db6.2 f6.2 bb6.4 ab6.2 f6.2 db6.4 | f6.2 ab6.2 db6.4 c6.2 ab5.2 f5.4 | g5.2 c6.2 e6.2 g6.2 bb6.2 g6.2 e6.4 | db6.1 c6.1 bb5.1 ab5.1 g5.1 f5.1 e5.1 db5.1 c5.4 c6.4'),
  ('Db Eb Cm Fm Db Eb Ab C', 'ab5.6 db6.2 f6.8 | bb5.6 eb6.2 g6.8 | g6.6 f6.2 eb6.4 c6.4 | ab6.6 g6.2 f6.4 c6.4 | f6.4 ab6.4 db6.4 f6.4 | g6.4 bb6.4 eb6.4 g6.4 | c7.6 bb6.2 ab6.4 eb6.4 | g6.4 e6.4 c6.4 bb5.4'),
  ('Bbm Eb Ab Db Gdim C Fm C', 'f6.2 db6.1 bb5.1 f5.2 bb5.2 db6.2 f6.2 bb6.4 | g6.2 eb6.1 bb5.1 g5.2 bb5.2 eb6.2 g6.2 bb6.4 | eb6.2 c6.1 ab5.1 eb5.2 ab5.2 c6.2 eb6.2 ab6.4 | f6.2 db6.1 ab5.1 f5.2 ab5.2 db6.2 f6.2 ab6.4 | bb5.2 g5.1 db5.1 g5.2 bb5.2 db6.2 g6.2 bb6.4 | c6.1 e6.1 g6.1 e6.1 c6.1 e6.1 g6.1 e6.1 bb6.4 g6.4 | f6.2 c6.2 ab5.2 f5.2 ab5.2 c6.2 f6.4 | e6.2 g6.2 e6.2 c6.2 bb5.2 g5.2 e5.4')]),
}
# Klang je Stil: Bassmuster, Klang von Lauf/Melodie/zweiter Stimme, Fläche, Anteil von Gitarre, Orgel, Chor, Glocken
STIL = {
 'lager':   dict(bass='ruhig', arp='glocke', lead='glocke', zwei=None, git=0, orgel=0, chor=.5, hall=2.6),
 'gruft':   dict(bass='oktave', arp='cemb', lead='lead', zwei='lead2', git=0, orgel=.5, chor=.45, hall=1.9),
 'eis':     dict(bass='sechz', arp='glocke', lead='lead', zwei='glocke', git=0, orgel=0, chor=.6, hall=2.3),
 'glut':    dict(bass='galopp', arp='arp', lead='lead', zwei='lead2', git=.8, orgel=0, chor=.3, hall=1.5),
 'mini':    dict(bass='sechz', arp='arp', lead='lead2', zwei='lead', git=.5, orgel=.3, chor=.2, hall=1.4),
 'orgel':   dict(bass='galopp', arp='cemb', lead='lead', zwei='lead2', git=.7, orgel=1, chor=.8, hall=2.2),
 'kristall':dict(bass='sechz', arp='glocke', lead='lead', zwei='lead2', git=.55, orgel=.3, chor=1, hall=2.4),
 'metall':  dict(bass='galopp', arp='arp', lead='lead', zwei='lead2', git=1.1, orgel=.45, chor=.7, hall=1.6),
}
BASS = { # (Schritt, Länge, Oktave, Stärke)
 'ruhig': [(0,7,0,1),(8,3,0,.7),(12,4,1,.6)], 'oktave': [(i, 1.7, (i//2)%2, 1 if i%4 == 0 else .8) for i in range(0, 16, 2)],
 'sechz': [(i, .85, 1 if i in (3,6,11,14) else 0, 1 if i%4 == 0 else .72) for i in range(16)],
 'galopp': [(4*b+s, l, 0, g) for b in range(4) for s, l, g in ((0,1.7,1),(2,.85,.75),(3,.85,.8))] }

def melodie(t):
    takte = [[(a, float(b)) for a, b in (w.rsplit('.', 1) for w in x.split())] for x in t.split('|')]
    for i, x in enumerate(takte): assert sum(d for _, d in x) == 16, (i, x)
    return takte
def unter(m, ak):   # zweite Stimme: der nächste Akkordton mindestens eine kleine Terz tiefer
    r, iv = ak; return next(q for q in range(m-3, m-13, -1) if (q-r) % 12 in iv)
def lage(ak, tief):  # Akkordtöne ab einer Grundhöhe
    r, iv = ak; return sorted(tief+(r+i-tief) % 12 for i in iv)

def baue(name):
    st = STUECKE[name]; T = STIL[st['stil']]; boss = name.startswith('boss'); ruhig = name == 'lager'; s16 = 60/st['tempo']/4
    akk = [akkord(a) for a, _ in st['teile'] for a in a.split()]; mel = [x for _, m in st['teile'] for x in melodie(m)]; N = int(round(len(akk)*16*s16*SR)); assert len(akk) == len(mel), name
    B = {k: Spur(N) for k in ('kick','drum','bass','fl','arp','git','drumb','lead','zwei','stab','git2','drumc','chorc','leadc','orgc')}; kicks = []
    letzter = None
    for b, ak in enumerate(akk):
        t0 = b*16*s16; teil = b//8; inT = b % 8; an = lambda s: t0+s*s16; r = ak[0]; tief = 28+(r-4) % 12; fuell = inT == 7
        # --- Spur a
        if ruhig:
            for s in (0, 10): kicks.append(an(s)); B['kick'].leg(an(s)*SR, TR['kick'], .5)
            for s in (4, 12): B['drum'].leg(an(s)*SR, TR['klatsch'], .3)
            for s in range(0, 16, 2): B['drum'].leg(an(s)*SR, TR['hat'], .22 if s % 4 else .12)
        else:
            schlag = [0,4,8,12] if teil != 2 or boss else [0,3,6,8,11,14]
            for s in schlag: kicks.append(an(s)); B['kick'].leg(an(s)*SR, TR['kick'], .95)
            for s in (4, 12): B['drum'].leg(an(s)*SR, TR['snare'], .8)
            for s in range(2, 16, 4): B['drum'].leg(an(s)*SR, TR['offen'], .5)
            for s in range(0, 16, 2): B['drum'].leg(an(s)*SR, TR['hat'], .42)
        for s, l, o, g in BASS[T['bass']]:
            note(B['bass'], 'bass', an(s), l*s16, tief+12*o, .55*g); 
            if not o: note(B['bass'], 'sub', an(s), l*s16, tief, .5*g)
        for i, m in enumerate(lage(ak, 53)): note(B['fl'], 'flaeche', t0, 15.6*s16, m, .3, seite=(i-1)*.4)
        if T['orgel'] and not boss:
            for m in lage(ak, 60): note(B['fl'], 'orgel', t0, 15.4*s16, m, .07*T['orgel'])
        tl = lage(ak, 60); leiter = tl+[x+12 for x in tl]+[tl[0]+24]; mu = [0,2,4,5,3,1,2,4] if teil % 2 else [0,1,2,3,4,3,2,1]
        for s in range(0, 16, 2 if ruhig else 1):
            q = leiter[(mu[(s//(2 if ruhig else 1)) % 8]+(2 if teil == 2 else 0)) % len(leiter)]; note(B['arp'], T['arp'], an(s), s16*(1.5 if ruhig else .8), q, (.34 if T['arp'] == 'glocke' else .26)*(1 if s % 4 == 0 else .72), seite=.55 if s % 2 else -.55)
        if T['git'] and not ruhig:
            for s, l in ([(0,1.6),(2,.8),(3,.8),(4,1.6),(6,.8),(7,.8),(8,1.6),(10,.8),(11,.8),(12,1.6),(14,1.6)] if teil != 2 else [(0,7.6),(8,7.6)]): note(B['git'], 'gitarre', an(s), l*s16, tief+12, .5, brillanz=.55 if l < 2 and s % 4 else 1)
        # --- Spur b: Melodie, zweite Stimme, Akkordstöße, volles Schlagzeug
        s = 0
        for n, d in mel[b]:
            if n != '-':
                m = midi(n); nah = letzter if letzter and abs(letzter-m) <= 5 and d > 1 else None; g = .55 if d >= 2 else .5
                if ruhig: note(B['lead'], 'glocke', an(s), d*s16*.95, m, .5); note(B['lead'], 'chor', an(s), d*s16*.95, m-12, .22)
                else:
                    note(B['lead'], T['lead'], an(s), d*s16*.93, m, g, von=nah)
                    if teil == 2 or boss and teil == 0: note(B['lead'], T['lead'], an(s), d*s16*.93, m-12, g*.5)
                    if teil == 3: note(B['zwei'], 'cemb' if T['arp'] != 'glocke' else 'glocke', an(s), d*s16*.9, m+(12 if m < 76 else 0), .4)
                    if teil in (1, 2): note(B['zwei'], T['zwei'], an(s), d*s16*.93, unter(m, ak), .36)
                    if boss: note(B['leadc'], 'orgel', an(s), d*s16*.95, m, .3); note(B['leadc'], 'lead2', an(s), d*s16*.93, unter(m, ak), .3); m < 84 and note(B['leadc'], 'cemb', an(s), d*s16*.9, m+12, .22)
                letzter = m
            else: letzter = None
            s += d
        if not ruhig:
            for s in ((0, 3, 6) if teil % 2 == 0 else (0, 6, 12)):
                for i, m in enumerate(lage(ak, 62)): note(B['stab'], 'stoss', an(s), 1.3*s16, m, .22, seite=(i-1)*.6)
            for s in range(16): B['drumb'].leg(an(s)*SR, TR['hat'], .3 if s % 2 else .16)
            for s in (4, 12): B['drumb'].leg(an(s)*SR, TR['klatsch'], .5)
            if inT in (0, 4): B['drumb'].leg(an(0)*SR, TR['becken'], .8 if inT == 0 else .45)
            if inT % 4 == 3 and not fuell: 
                for s in (13, 15): B['drumb'].leg(an(s)*SR, TR['snare'], .4)
            if fuell:
                for s, w in ((8,'snare'),(9,'snare'),(10,'tom1'),(11,'tom1'),(12,'tom2'),(13,'tom2'),(14,'tom3'),(15,'tom3')): B['drumb'].leg(an(s)*SR, TR[w], .7)
                B['drumb'].leg((an(16)-1.4)*SR, TR['sog'], .8)
        # --- Spur c: nur Bosse
        if boss:
            for s in range(16):
                if s % 4 or fuell: B['drumc'].leg(an(s)*SR, TR['kick'], .42 if s % 2 else .52)
            for s in (2, 6, 10, 14): B['drumc'].leg(an(s)*SR, TR['becken'], .16)
            if inT == 0: B['drumc'].leg(an(0)*SR, TR['becken'], .9)
            for i, m in enumerate(lage(ak, 60)+[tief+36]): note(B['chorc'], 'chor', t0, 15.7*s16, m, .34*T['chor'], seite=(i-1.5)*.5)
            for m in [tief+12, tief+24]+lage(ak, 55): note(B['orgc'], 'orgel', t0, 15.5*s16, m, .1+.1*T['orgel'])
            for s in range(0, 16, 2): note(B['git2'], 'gitarre', an(s), 1.7*s16, tief+24, .3)
        elif T['chor']:
            for i, m in enumerate(lage(ak, 65)): note(B['stab'], 'chor', t0, 15.7*s16, m, .16*T['chor'], seite=(i-1)*.7)
    X = {k: v.x for k, v in B.items()}
    duck = np.ones(N); t = zeit(.3); kurve = 1-.6*np.exp(-t/.085)                      # die Kick drückt den Rest kurz weg: das Pumpen im Synthwave
    for k in kicks: i = np.arange(int(k*SR), int(k*SR)+len(t)) % N; duck[i] = np.minimum(duck[i], kurve)
    halb = 1-(1-duck)*.35
    def verzerr(x, tr): return kreisfilt(kreisfilt(np.tanh(tr*kreisfilt(x, 'high', 110)), 'low', 4300, 4), 'high', 95)
    a8 = 3*s16; h = T['hall']
    git = verzerr(X['git'], 3.2)*.36*T['git']; git = np.stack([git[0], np.roll(git[1], int(.013*SR))])
    drum = X['kick']*.7+X['drum']*.9; drum = drum+hall(X['drum'], .9, .10)
    arp = X['arp']*(.62 if ruhig else .85 if T['arp'] == 'glocke' else 1.15); arp = arp+echo(arp, a8, .4); arp = arp+hall(arp, h, .22)
    fl = X['fl']*(.78 if not ruhig else .62); fl = fl+hall(fl, h, .35)
    a = drum+kreisfilt(np.tanh(1.5*X['bass']), 'low', 6000)*duck*(.52 if not ruhig else .42)+(fl+arp)*duck+git*halb
    lead = X['lead']*(.6 if not ruhig else .6); lead = lead+echo(lead, a8, .3); lead = lead+hall(lead, h, .24)
    zwei = X['zwei']*.5; zwei = zwei+echo(zwei, 2*s16, .25)+hall(zwei, h, .25); stab = X['stab']*.42; stab = (stab+hall(stab, h, .35))*duck
    aus = {'a':a, 'b':(X['drumb']*.5+hall(X['drumb'], .8, .06))+(lead+zwei)*halb+stab}
    if boss:
        c = X['leadc']*.36; c = c+echo(c, a8, .25)+hall(c, h, .3); ch = X['chorc']*.42; ch = ch+hall(ch, h, .45); g2 = verzerr(X['git2'], 3)*.15; o = X['orgc']*.36; o = o+hall(o, h, .4)
        aus['c'] = X['drumc']*.5+(c+ch+o)*halb+np.stack([np.roll(g2[0], int(.017*SR)), g2[1]])
    return aus, N/SR

def schreibe(name):
    spuren, l = baue(name); summe = sum(spuren.values()); summe_ab = spuren['a']+spuren['b']
    laut = np.sqrt((kreisfilt(summe_ab, 'high', 90)**2).mean()); f = .15/laut                      # alle Stücke gleich laut
    for k, x in spuren.items():
        y = f*x; y = np.where(np.abs(y) > .5, np.sign(y)*(.5+.45*np.tanh((np.abs(y)-.5)/.45)), y)   # weich begrenzen
        r = int(RAND*SR); y = np.concatenate([y[:, -r:], y, y[:, :r]], 1); ziel = os.path.join(ZIEL, f'{name}{k}.mp3')
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k','-metadata','title=Helgrind '+name,ziel], input=y.T.astype('<f4').tobytes(), check=True)
        print(name+k, f'{l:.4f} s', f'Spitze {np.abs(y).max():.2f}', f'{os.path.getsize(ziel)//1024} KB', flush=True)
    print(name, 'Summe Spitze', round(float(np.abs(f*summe).max()), 2), flush=True)

if __name__ == '__main__':
    os.makedirs(ZIEL, exist_ok=True)
    for n in sys.argv[1:] or STUECKE: schreibe(n)
