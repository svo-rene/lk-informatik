// random wie in Python: Mersenne-Twister. Mit gleichem Startwert kommen dieselben Zahlen wie in Thonny oder Colab.
const QUELLE = `import math as _m
_z = [STARTWERT]

class Random:
    def __init__(self, x=None):
        self.seed(x)

    def seed(self, a=None):
        self._g = None
        if a is None:
            _z[0] = (_z[0] * 1000003 + 12345) % 2305843009213693951
            a = _z[0]
        elif isinstance(a, str):
            n = 7
            for z in a:
                n = (n * 1000003 + ord(z)) % 2305843009213693951
            a = n
        elif isinstance(a, float):
            a = hash(a)
        a = abs(int(a))
        k = []
        while a:
            k.append(a & 4294967295)
            a >>= 32
        if not k:
            k = [0]
        s = [19650218] * 624
        for i in range(1, 624):
            v = s[i - 1]
            s[i] = (1812433253 * (v ^ (v >> 30)) + i) & 4294967295
        i = 1
        j = 0
        for _ in range(max(624, len(k))):
            v = s[i - 1]
            s[i] = ((s[i] ^ ((v ^ (v >> 30)) * 1664525)) + k[j] + j) & 4294967295
            i += 1
            j += 1
            if i >= 624:
                s[0] = s[623]
                i = 1
            if j >= len(k):
                j = 0
        for _ in range(623):
            v = s[i - 1]
            s[i] = ((s[i] ^ ((v ^ (v >> 30)) * 1566083941)) - i) & 4294967295
            i += 1
            if i >= 624:
                s[0] = s[623]
                i = 1
        s[0] = 2147483648
        self._s = s
        self._i = 624

    def _roh(self):
        s = self._s
        if self._i >= 624:
            for k in range(624):
                y = (s[k] & 2147483648) | (s[(k + 1) % 624] & 2147483647)
                s[k] = s[(k + 397) % 624] ^ (y >> 1) ^ (2567483615 if y & 1 else 0)
            self._i = 0
        y = s[self._i]
        self._i += 1
        y ^= y >> 11
        y ^= (y << 7) & 2636928640
        y ^= (y << 15) & 4022730752
        return y ^ (y >> 18)

    def random(self):
        a = self._roh() >> 5
        return (a * 67108864 + (self._roh() >> 6)) / 9007199254740992

    def getrandbits(self, k):
        if k < 0:
            raise ValueError("number of bits must be non-negative")
        r = 0
        i = 0
        while k > 0:
            r |= (self._roh() >> (32 - k if k < 32 else 0)) << i
            i += 32
            k -= 32
        return r

    def _unter(self, n):
        k = len(bin(n)) - 2
        r = self.getrandbits(k)
        while r >= n:
            r = self.getrandbits(k)
        return r

    def randrange(self, start, stop=None, step=1):
        if stop is None:
            start, stop = 0, start
        for x in (start, stop, step):
            if not isinstance(x, int):
                raise TypeError(f"'{type(x).__name__}' object cannot be interpreted as an integer")
        if step == 0:
            raise ValueError("zero step for randrange()")
        n = len(range(start, stop, step))
        if n <= 0:
            raise ValueError(f"empty range in randrange({start}, {stop})")
        return start + step * self._unter(n)

    def randint(self, a, b):
        for x in (a, b):
            if not isinstance(x, int):
                raise TypeError(f"'{type(x).__name__}' object cannot be interpreted as an integer")
        if b < a:
            raise ValueError(f"empty range in randrange({a}, {b + 1})")
        return a + self._unter(b - a + 1)

    def choice(self, seq):
        if len(seq) == 0:
            raise IndexError("Cannot choose from an empty sequence")
        return seq[self._unter(len(seq))]

    def shuffle(self, x):
        for i in range(len(x) - 1, 0, -1):
            j = self._unter(i + 1)
            x[i], x[j] = x[j], x[i]

    def sample(self, population, k):
        n = len(population)
        if not 0 <= k <= n:
            raise ValueError("Sample larger than population or is negative")
        erg = [None] * k
        groesse = 21
        if k > 5:
            p = 1
            while p < k * 3:
                p *= 4
            groesse += p
        if n <= groesse:
            pool = list(population)
            for i in range(k):
                j = self._unter(n - i)
                erg[i] = pool[j]
                pool[j] = pool[n - i - 1]
        else:
            schon = set()
            for i in range(k):
                j = self._unter(n)
                while j in schon:
                    j = self._unter(n)
                schon.add(j)
                erg[i] = population[j]
        return erg

    def choices(self, population, weights=None, cum_weights=None, k=1):
        n = len(population)
        if cum_weights is None:
            if weights is None:
                return [population[int(self.random() * n)] for _ in range(k)]
            cum_weights = []
            s = 0
            for w in weights:
                s += w
                cum_weights.append(s)
        if len(cum_weights) != n:
            raise ValueError("The number of weights does not match the population")
        ganz = cum_weights[-1] + 0.0
        if ganz <= 0.0:
            raise ValueError("Total of weights must be greater than zero")
        erg = []
        for _ in range(k):
            z = self.random() * ganz
            lo = 0
            hi = n - 1
            while lo < hi:
                m = (lo + hi) // 2
                if z < cum_weights[m]:
                    hi = m
                else:
                    lo = m + 1
            erg.append(population[lo])
        return erg

    def uniform(self, a, b):
        return a + (b - a) * self.random()

    def triangular(self, low=0.0, high=1.0, mode=None):
        u = self.random()
        c = 0.5 if mode is None else (mode - low) / (high - low)
        if u > c:
            u = 1.0 - u
            c = 1.0 - c
            low, high = high, low
        return low + (high - low) * _m.sqrt(u * c)

    def gauss(self, mu=0.0, sigma=1.0):
        z = self._g
        self._g = None
        if z is None:
            x = self.random() * 2 * _m.pi
            g = _m.sqrt(-2.0 * _m.log(1.0 - self.random()))
            z = _m.cos(x) * g
            self._g = _m.sin(x) * g
        return mu + z * sigma

    def normalvariate(self, mu=0.0, sigma=1.0):
        while True:
            u = self.random()
            v = 1.0 - self.random()
            z = 1.7155277699214135 * (u - 0.5) / v
            if z * z / 4.0 <= -_m.log(v):
                return mu + z * sigma

    def expovariate(self, lambd=1.0):
        return -_m.log(1.0 - self.random()) / lambd

    def getstate(self):
        return (3, tuple(self._s + [self._i]), self._g)

    def setstate(self, z):
        self._s = list(z[1][:624])
        self._i = z[1][624]
        self._g = z[2]

_r = Random()
seed = _r.seed
random = _r.random
getrandbits = _r.getrandbits
randrange = _r.randrange
randint = _r.randint
choice = _r.choice
choices = _r.choices
shuffle = _r.shuffle
sample = _r.sample
uniform = _r.uniform
triangular = _r.triangular
gauss = _r.gauss
normalvariate = _r.normalvariate
expovariate = _r.expovariate
getstate = _r.getstate
setstate = _r.setstate
`;
/** Nur mit festem Startwert nötig; sonst reicht der schnellere Generator des Interpreters. */
export const brauchtZufall = (dateien) => Object.entries(dateien).some(([n, t]) => /\.py$/.test(n) && typeof t === 'string' && /\brandom\b/.test(t) && /\b(seed|Random|getstate|setstate)\b/.test(t));
export const zufall = () => ({ source: QUELLE.replace('STARTWERT', () => Math.floor(Math.random() * 2 ** 50)), file: 'random.py', package: false });
