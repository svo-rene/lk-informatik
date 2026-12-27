// Module, die der Interpreter nicht mitbringt: heapq, bisect, queue, abc, hashlib und sqlite3. Der Python-Teil steht hier, das Rechnen übernimmt JavaScript.
import { Qa as anmelden, Sa as METHODEN, x as Liste, Q as Klasse } from '../../vendor/natter/chunk-PNNJHKQ2.js';
/*[p-sqlite*/ import { ladeSqlite } from '../../js/sqlite.js'; /*]*/

const HEAPQ = String.raw`
def heappush(heap, item):
    heap.append(item)
    i = len(heap) - 1
    while i > 0:
        e = (i - 1) // 2
        if not heap[i] < heap[e]:
            break
        heap[i], heap[e] = heap[e], heap[i]
        i = e

def _runter(heap, i):
    n = len(heap)
    while True:
        k = 2 * i + 1
        if k >= n:
            return
        if k + 1 < n and heap[k + 1] < heap[k]:
            k += 1
        if not heap[k] < heap[i]:
            return
        heap[i], heap[k] = heap[k], heap[i]
        i = k

def heappop(heap):
    letztes = heap.pop()
    if not heap:
        return letztes
    oben = heap[0]
    heap[0] = letztes
    _runter(heap, 0)
    return oben

def heapify(x):
    for i in range(len(x) // 2 - 1, -1, -1):
        _runter(x, i)

def heappushpop(heap, item):
    if heap and heap[0] < item:
        item, heap[0] = heap[0], item
        _runter(heap, 0)
    return item

def heapreplace(heap, item):
    oben = heap[0]
    heap[0] = item
    _runter(heap, 0)
    return oben

def nsmallest(n, iterable, key=None):
    return sorted(iterable, key=key)[:max(n, 0)]

def nlargest(n, iterable, key=None):
    return sorted(iterable, key=key, reverse=True)[:max(n, 0)]

def merge(*iterables, key=None, reverse=False):
    alle = []
    for it in iterables:
        alle.extend(it)
    return iter(sorted(alle, key=key, reverse=reverse))
`, BISECT = String.raw`
def bisect_left(a, x, lo=0, hi=None):
    if hi is None:
        hi = len(a)
    while lo < hi:
        m = (lo + hi) // 2
        if a[m] < x:
            lo = m + 1
        else:
            hi = m
    return lo

def bisect_right(a, x, lo=0, hi=None):
    if hi is None:
        hi = len(a)
    while lo < hi:
        m = (lo + hi) // 2
        if x < a[m]:
            hi = m
        else:
            lo = m + 1
    return lo

bisect = bisect_right

def insort_left(a, x):
    a.insert(bisect_left(a, x), x)

def insort_right(a, x):
    a.insert(bisect_right(a, x), x)

insort = insort_right
`, QUEUE = String.raw`
import heapq as _h

class Empty(Exception):
    pass

class Full(Exception):
    pass

class Queue:
    def __init__(self, maxsize=0):
        self.maxsize = maxsize
        self.queue = []
        self.unfinished_tasks = 0

    def _rein(self, item):
        self.queue.append(item)

    def _raus(self):
        return self.queue.pop(0)

    def qsize(self):
        return len(self.queue)

    def empty(self):
        return len(self.queue) == 0

    def full(self):
        return 0 < self.maxsize <= len(self.queue)

    def put(self, item, block=True, timeout=None):
        if self.full():
            if block and timeout is None:
                raise RuntimeError("Die Schlange ist voll. Hier würde das Programm für immer warten.")
            raise Full()
        self._rein(item)
        self.unfinished_tasks += 1

    def get(self, block=True, timeout=None):
        if not self.queue:
            if block and timeout is None:
                raise RuntimeError("Die Schlange ist leer. Hier würde das Programm für immer warten. Prüfe vorher mit empty().")
            raise Empty()
        return self._raus()

    def put_nowait(self, item):
        self.put(item, False)

    def get_nowait(self):
        return self.get(False)

    def task_done(self):
        if self.unfinished_tasks <= 0:
            raise ValueError("task_done() called too many times")
        self.unfinished_tasks -= 1

    def join(self):
        pass

class LifoQueue(Queue):
    def _raus(self):
        return self.queue.pop()

class PriorityQueue(Queue):
    def _rein(self, item):
        _h.heappush(self.queue, item)

    def _raus(self):
        return _h.heappop(self.queue)

SimpleQueue = Queue
`, ABC = String.raw`
import _labor as _l

def abstractmethod(f):
    if type(f).__name__ == "property":
        return f
    f.__isabstractmethod__ = True
    return f

class ABC:
    def __new__(cls, *args, **kwargs):
        fehlt = _l.abstrakt(cls)
        if fehlt:
            n = fehlt.count("'") // 2
            raise TypeError("Can't instantiate abstract class " + cls.__name__ + " without an implementation for abstract method" + ("s " if n > 1 else " ") + fehlt)
        return object.__new__(cls)
`, BYTES = String.raw`
import _labor as _l

class bytes:
    def __init__(self, werte=()):
        if isinstance(werte, int):
            werte = [0] * werte
        if isinstance(werte, str):
            raise TypeError("string argument without an encoding")
        self._w = [int(x) for x in werte]
        for x in self._w:
            if not 0 <= x < 256:
                raise ValueError("bytes must be in range(0, 256)")

    def __len__(self):
        return len(self._w)

    def __iter__(self):
        return iter(self._w)

    def __getitem__(self, i):
        w = self._w[i]
        return bytes(w) if isinstance(w, list) else w

    def __contains__(self, x):
        return x in self._w

    def __eq__(self, b):
        return isinstance(b, bytes) and self._w == b._w

    def __hash__(self):
        return hash(tuple(self._w))

    def __add__(self, b):
        return bytes(self._w + list(b))

    def __mul__(self, n):
        return bytes(self._w * n)

    def hex(self):
        return "".join([f"{x:02x}" for x in self._w])

    def decode(self, encoding="utf-8", errors="strict"):
        t = _l.decodiere(self.hex(), encoding)
        if t is None:
            raise UnicodeDecodeError("'" + encoding + "' codec can't decode the bytes")
        return t

    def __repr__(self):
        return _l.zeige(self.hex())
`, HASHLIB = String.raw`
import _labor as _l

algorithms_available = {"md5", "sha1", "sha224", "sha256", "sha384", "sha512"}
algorithms_guaranteed = algorithms_available

class _Hash:
    def __init__(self, name, data=None):
        self.name = name
        self._h = ""
        if data is not None:
            self.update(data)
        self.digest_size = {"md5": 16, "sha1": 20, "sha224": 28, "sha256": 32, "sha384": 48, "sha512": 64}[name]
        self.block_size = 128 if name in ("sha384", "sha512") else 64

    def update(self, data):
        if isinstance(data, str):
            raise TypeError("Strings must be encoded before hashing")
        self._h += data.hex()

    def hexdigest(self):
        return _l.streuwert(self.name, self._h)

    def digest(self):
        h = self.hexdigest()
        return bytes([int(h[i:i + 2], 16) for i in range(0, len(h), 2)])

    def copy(self):
        k = _Hash(self.name)
        k._h = self._h
        return k

def new(name, data=None):
    name = name.lower().replace("-", "")
    if name not in algorithms_available:
        raise ValueError("unsupported hash type " + name)
    return _Hash(name, data)

def md5(data=None):
    return _Hash("md5", data)

def sha1(data=None):
    return _Hash("sha1", data)

def sha224(data=None):
    return _Hash("sha224", data)

def sha256(data=None):
    return _Hash("sha256", data)

def sha384(data=None):
    return _Hash("sha384", data)

def sha512(data=None):
    return _Hash("sha512", data)
`;
const MODULE = { heapq: HEAPQ, bisect: BISECT, queue: QUEUE, abc: ABC, _bytes: BYTES, hashlib: HASHLIB };
/*[p-sqlite*/
MODULE.sqlite3 = String.raw`
import json as _j
import _labor as _l

sqlite_version = "3"
version = "2.6.0"
PARSE_DECLTYPES = 1
PARSE_COLNAMES = 2

class Warning(Exception):
    pass

class Error(Exception):
    pass

class DatabaseError(Error):
    pass

class OperationalError(DatabaseError):
    pass

class IntegrityError(DatabaseError):
    pass

class ProgrammingError(DatabaseError):
    pass

class InterfaceError(Error):
    pass

_ARTEN = {"I": IntegrityError, "P": ProgrammingError, "O": OperationalError}

def _ruf(was, nr, sql="", werte=None):
    r = _j.loads(_l.db(was, nr, sql, _j.dumps(werte)))
    if "fehler" in r:
        raise _ARTEN[r["art"]](r["fehler"])
    return r

def _wert(w):
    if isinstance(w, bool):
        return int(w)
    if w is None or isinstance(w, (int, float, str)):
        return w
    if hasattr(w, "isoformat"):
        return w.isoformat()
    if hasattr(w, "hex"):
        return {"hex": w.hex()}
    raise ProgrammingError("Error binding parameter: type '" + type(w).__name__ + "' is not supported")

def _werte(p):
    if isinstance(p, dict):
        return {k: _wert(p[k]) for k in p}
    if isinstance(p, str):
        return [c for c in p]
    if isinstance(p, (int, float)):
        raise ProgrammingError("parameters are of unsupported type")
    return [_wert(w) for w in p]

class Row:
    def __init__(self, cursor, zeile):
        self._n = [d[0] for d in cursor.description]
        self._z = zeile

    def keys(self):
        return list(self._n)

    def __getitem__(self, i):
        if isinstance(i, str):
            for k in range(len(self._n)):
                if self._n[k].lower() == i.lower():
                    return self._z[k]
            raise IndexError("No item with that key")
        return self._z[i]

    def __len__(self):
        return len(self._z)

    def __iter__(self):
        return iter(self._z)

    def __eq__(self, b):
        return isinstance(b, Row) and self._n == b._n and self._z == b._z

    def __repr__(self):
        return "<sqlite3.Row object>"

class Cursor:
    def __init__(self, con):
        self.connection = con
        self.description = None
        self.lastrowid = None
        self.rowcount = -1
        self.arraysize = 1
        self.row_factory = con.row_factory
        self._z = []
        self._i = 0
        self._zu = False

    def _pruef(self):
        if self._zu:
            raise ProgrammingError("Cannot operate on a closed cursor.")
        self.connection._pruef()

    def execute(self, sql, parameters=()):
        self._pruef()
        r = _ruf("execute", self.connection._nr, sql, _werte(parameters))
        self._nimm(r)
        return self

    def _nimm(self, r):
        self.description = tuple([(n, None, None, None, None, None, None) for n in r["spalten"]]) if r["spalten"] else None
        self._z = [tuple([(_bytes_aus(w) if isinstance(w, dict) else w) for w in z]) for z in r["zeilen"]]
        self._i = 0
        self.rowcount = r["anzahl"]
        if r["id"] is not None:
            self.lastrowid = r["id"]

    def executemany(self, sql, seq_of_parameters):
        self._pruef()
        n = 0
        for p in seq_of_parameters:
            r = _ruf("execute", self.connection._nr, sql, _werte(p))
            n += max(r["anzahl"], 0)
        self._z = []
        self.description = None
        self.rowcount = n
        return self

    def executescript(self, sql_script):
        self._pruef()
        _ruf("script", self.connection._nr, sql_script)
        return self

    def _zeile(self, z):
        f = self.row_factory or self.connection.row_factory
        return f(self, z) if f else z

    def fetchone(self):
        self._pruef()
        if self._i >= len(self._z):
            return None
        self._i += 1
        return self._zeile(self._z[self._i - 1])

    def fetchmany(self, size=None):
        n = self.arraysize if size is None else size
        r = []
        while len(r) < n:
            z = self.fetchone()
            if z is None:
                break
            r.append(z)
        return r

    def fetchall(self):
        self._pruef()
        r = [self._zeile(z) for z in self._z[self._i:]]
        self._i = len(self._z)
        return r

    def __iter__(self):
        return self

    def __next__(self):
        z = self.fetchone()
        if z is None:
            raise StopIteration
        return z

    def close(self):
        self._zu = True

def _bytes_aus(w):
    h = w["hex"]
    return bytes([int(h[i:i + 2], 16) for i in range(0, len(h), 2)])

class Connection:
    def __init__(self, database, isolation_level=""):
        self.row_factory = None
        self.isolation_level = isolation_level
        self._nr = _ruf("connect", 0, str(database), isolation_level is None)["nr"]
        self._zu = False

    def _pruef(self):
        if self._zu:
            raise ProgrammingError("Cannot operate on a closed database.")

    @property
    def in_transaction(self):
        self._pruef()
        return _ruf("offen", self._nr)["offen"]

    @property
    def total_changes(self):
        self._pruef()
        return _ruf("offen", self._nr)["summe"]

    def cursor(self):
        self._pruef()
        return Cursor(self)

    def execute(self, sql, parameters=()):
        return self.cursor().execute(sql, parameters)

    def executemany(self, sql, parameters):
        return self.cursor().executemany(sql, parameters)

    def executescript(self, sql_script):
        return self.cursor().executescript(sql_script)

    def commit(self):
        self._pruef()
        _ruf("commit", self._nr)

    def rollback(self):
        self._pruef()
        _ruf("rollback", self._nr)

    def close(self):
        if not self._zu:
            _ruf("close", self._nr)
            self._zu = True

    def __enter__(self):
        self._pruef()
        return self

    def __exit__(self, typ, wert, spur):
        if typ is None:
            self.commit()
        else:
            self.rollback()
        return False

def connect(database, timeout=5.0, detect_types=0, isolation_level="", check_same_thread=True, uri=False):
    return Connection(database, isolation_level)
`;
/*]*/
/** Für host.readModule: Quelltext eines dieser Module; eine eigene Datei mit gleichem Namen geht vor. */
export const liesModul = (name) => (Object.hasOwn(MODULE, name) ? { source: MODULE[name], file: name + '.py', package: false } : null);
export const EIGENE = new Set(Object.keys(MODULE).map((n) => n + '.py'));

// ---------------------------------------------------------------- Streuwerte
const M64 = (1n << 64n) - 1n, prim = (n) => { const l = []; for (let k = 2; l.length < n; k++) if (l.every((p) => k % p)) l.push(k); return l; };
/** Nachkommastellen einer Wurzel als ganze Zahl mit 64 Bit: So sind die Konstanten der SHA-Verfahren festgelegt. */
const wurzel = (p, k) => { const z = BigInt(p) << BigInt(64 * k); let a = 0n, b = 1n << 70n; while (a < b) { const m = (a + b + 1n) >> 1n; if (m ** BigInt(k) <= z) a = m; else b = m - 1n; } return a & M64; };
const P80 = prim(80); let K = null, START = null;
function fuelle(b, block, gross) { const n = b.length, l = new Uint8Array(Math.ceil((n + 1 + block / 8) / block) * block), v = new DataView(l.buffer); l.set(b); l[n] = 0x80; const bits = BigInt(n) * 8n; v.setBigUint64(l.length - 8, bits, !gross); return v; }
const r32 = (x, n) => (x << n) | (x >>> (32 - n)), hex = (l, st = 8) => l.map((x) => (typeof x === 'bigint' ? x : BigInt(x >>> 0)).toString(16).padStart(st, '0')).join('');
function sha2(name, b) {
  K ??= P80.map((p) => wurzel(p, 3)); START ??= { sha256: P80.slice(0, 8).map((p) => wurzel(p, 2) >> 32n), sha512: P80.slice(0, 8).map((p) => wurzel(p, 2)), sha384: P80.slice(8, 16).map((p) => wurzel(p, 2)), sha224: P80.slice(8, 16).map((p) => wurzel(p, 2) & 0xffffffffn) };
  const lang = name === 'sha512' || name === 'sha384', bit = lang ? 64n : 32n, maske = (1n << bit) - 1n, r = (x, n) => ((x >> n) | (x << (bit - n))) & maske, runden = lang ? 80 : 64, block = lang ? 128 : 64, v = fuelle(b, block, true), [a1, a2, a3, e1, e2, e3, s1, s2, s3, t1, t2, t3] = lang ? [28n, 34n, 39n, 14n, 18n, 41n, 1n, 8n, 7n, 19n, 61n, 6n] : [2n, 13n, 22n, 6n, 11n, 25n, 7n, 18n, 3n, 17n, 19n, 10n]; let h = [...START[name]];
  for (let o = 0; o < v.byteLength; o += block) { const w = []; for (let i = 0; i < 16; i++) w.push(lang ? v.getBigUint64(o + i * 8) : BigInt(v.getUint32(o + i * 4))); for (let i = 16; i < runden; i++) { const x = w[i - 15], y = w[i - 2]; w.push((w[i - 16] + (r(x, s1) ^ r(x, s2) ^ (x >> s3)) + w[i - 7] + (r(y, t1) ^ r(y, t2) ^ (y >> t3))) & maske); } let [A, B, C, D, E, F, G, H] = h; for (let i = 0; i < runden; i++) { const p = (H + (r(E, e1) ^ r(E, e2) ^ r(E, e3)) + ((E & F) ^ (~E & maske & G)) + (lang ? K[i] : K[i] >> 32n) + w[i]) & maske, q = ((r(A, a1) ^ r(A, a2) ^ r(A, a3)) + ((A & B) ^ (A & C) ^ (B & C))) & maske; [H, G, F, E, D, C, B, A] = [G, F, E, (D + p) & maske, C, B, A, (p + q) & maske]; } h = [A, B, C, D, E, F, G, H].map((x, i) => (x + h[i]) & maske); }
  return hex(h, lang ? 16 : 8).slice(0, { sha224: 56, sha256: 64, sha384: 96, sha512: 128 }[name]);
}
function sha1(b) { const v = fuelle(b, 64, true); let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]; for (let o = 0; o < v.byteLength; o += 64) { const w = []; for (let i = 0; i < 80; i++) w.push(i < 16 ? v.getInt32(o + i * 4) : r32(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1)); let [A, B, C, D, E] = h; for (let i = 0; i < 80; i++) { const [f, k] = i < 20 ? [(B & C) | (~B & D), 0x5a827999] : i < 40 ? [B ^ C ^ D, 0x6ed9eba1] : i < 60 ? [(B & C) | (B & D) | (C & D), 0x8f1bbcdc] : [B ^ C ^ D, 0xca62c1d6]; [E, D, C, B, A] = [D, C, r32(B, 30), A, (r32(A, 5) + f + E + k + w[i]) | 0]; } h = [A, B, C, D, E].map((x, i) => (x + h[i]) | 0); } return hex(h); }
function md5(b) { const v = fuelle(b, 64, false), S = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]]; let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]; for (let o = 0; o < v.byteLength; o += 64) { let [A, B, C, D] = h; for (let i = 0; i < 64; i++) { const q = i >> 4, f = [(B & C) | (~B & D), (D & B) | (~D & C), B ^ C ^ D, C ^ (B | ~D)][q], g = [i, 5 * i + 1, 3 * i + 5, 7 * i][q] % 16, t = (A + f + Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) + v.getInt32(o + g * 4, true)) | 0; [A, D, C, B] = [D, C, B, (B + r32(t, S[q][i % 4])) | 0]; } h = [A, B, C, D].map((x, i) => (x + h[i]) | 0); } const d = new DataView(new ArrayBuffer(16)); h.forEach((x, i) => d.setInt32(i * 4, x, true)); return hex([0, 1, 2, 3].map((i) => d.getInt32(i * 4))); }
const ausHex = (t) => Uint8Array.from(t.match(/../g) ?? [], (x) => parseInt(x, 16));
export const streuwert = (name, b) => (name === 'md5' ? md5(b) : name === 'sha1' ? sha1(b) : sha2(name, b));

// ---------------------------------------------------------------- Datenbank
/*[p-sqlite*/
let S = null; const offen = new WeakMap(), KOPF = 'data:application/x-sqlite3;base64,';
/** Vor dem Start: Benutzt das Programm sqlite3, muss SQLite geladen sein. */
export const vorbereiten = async (dateien, wasm) => { if (!S && Object.entries(dateien).some(([n, t]) => /\.py$/.test(n) && /^\s*(import|from)\s+[^#\n]*\bsqlite3\b/m.test(t))) S = await ladeSqlite(wasm); };
const zu64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, von64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
/** Als JSON; Kommazahlen behalten ihren Punkt, damit 5.0 in Python nicht zur 5 wird */
const alsJson = (w) => (w === null ? 'null' : typeof w === 'bigint' ? String(w) : typeof w === 'number' ? (Number.isInteger(w) && Math.abs(w) < 1e15 ? w + '.0' : String(w)) : w instanceof Uint8Array ? JSON.stringify({ hex: [...w].map((x) => x.toString(16).padStart(2, '0')).join('') }) : JSON.stringify(w));
/** Das Dateisystem des Programms entsteht erst, wenn es gebraucht wird */
const dateiVon = (vm, n) => (vm.fs ? vm.fs.files.get(n) : vm.opts.files?.[n]);
function datenbank(vm, was, nr, sql, werte) {
  let l = offen.get(vm); if (!l) offen.set(vm, l = []);
  if (was === 'connect') { const name = sql.replace(/\\/g, '/').replace(/^(\.\/|\/)+/, ''), alt = dateiVon(vm, name), d = { name: /^(:memory:)?$/.test(sql) ? null : name, frei: werte, tx: false, fk: 0 }; if (alt !== undefined && alt !== '' && !alt.startsWith(KOPF)) { d.db = null; } else { d.db = new S.Database(alt ? von64(alt.slice(KOPF.length)) : undefined); if (alt === undefined) sichern(vm, d); } l.push(d); return `{"nr":${l.length}}`; }
  const d = l[nr - 1]; if (!d.db) throw Object.assign(new Error('file is not a database'), { art: 'P' }); const { db } = d;
  if (was === 'offen') return JSON.stringify({ offen: d.tx, summe: db.exec('SELECT total_changes()')[0].values[0][0] });
  if (was === 'commit') { if (d.tx) db.run('COMMIT'); d.tx = false; sichern(vm, d); return '{}'; }
  if (was === 'rollback' || was === 'close') { if (d.tx) db.run('ROLLBACK'); d.tx = false; if (was === 'close') { sichern(vm, d); db.close(); } return '{}'; }
  if (was === 'script') { if (d.tx) db.run('COMMIT'); d.tx = false; db.exec(sql); sichern(vm, d); return '{}'; }
  const rein = sql.replace(/^(\s|--[^\n]*(\n|$)|\/\*[\s\S]*?\*\/)+/, ''), art = /^\w*/.exec(rein)[0].toUpperCase(), dml = ['INSERT', 'UPDATE', 'DELETE', 'REPLACE'].includes(art);
  if (!rein) return '{"spalten":[],"zeilen":[],"anzahl":-1,"id":null}'; const it = db.iterateStatements(sql), erst = it.next(), st = erst.value; if (erst.done) return '{"spalten":[],"zeilen":[],"anzahl":-1,"id":null}';
  try {
    if (it.getRemainingSQL().replace(/--[^\n]*|\/\*[\s\S]*?\*\/|[\s;]/g, '')) throw Object.assign(new Error('You can only execute one statement at a time.'), { art: 'P' });
    const wert = (w) => (w && typeof w === 'object' ? ausHex(w.hex) : w), namen = [...sql.replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*/g, '').matchAll(/[:@$](\w+)/g)].map((m) => m[0]);
    if (Array.isArray(werte)) { const n = namen.length ? new Set(namen).size : (sql.replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*/g, '').match(/\?/g) ?? []).length; if (n !== werte.length && !/\?\d/.test(sql)) throw Object.assign(new Error(`Incorrect number of bindings supplied. The current statement uses ${n}, and there are ${werte.length} supplied.`), { art: 'P' }); st.bind(werte.map(wert)); }
    else { for (const n of namen) if (!Object.hasOwn(werte, n.slice(1))) throw Object.assign(new Error(`You did not supply a value for binding parameter ${n}.`), { art: 'P' }); st.bind(Object.fromEntries(namen.map((n) => [n, wert(werte[n.slice(1)])]))); }
    if (dml && !d.tx && !d.frei) { db.run('BEGIN'); d.tx = true; }
    const zeilen = []; while (st.step()) { zeilen.push('[' + st.get(null, { useBigInt: true }).map(alsJson).join(',') + ']'); if (zeilen.length > 50000) throw new Error('too many rows'); }
    const spalten = st.getColumnNames(), anzahl = dml ? db.getRowsModified() : -1, id = art === 'INSERT' || art === 'REPLACE' ? db.exec('SELECT last_insert_rowid()')[0].values[0][0] : null;
    if (art === 'BEGIN') d.tx = true; if (art === 'COMMIT' || art === 'END' || (art === 'ROLLBACK' && !/\bTO\b/i.test(rein))) d.tx = false; if (art === 'PRAGMA' && /foreign_keys\s*=/i.test(rein)) d.fk = /=\s*(on|1|true|yes)/i.test(rein) ? 1 : 0;
    if (!d.tx && art !== 'SELECT' && art !== 'PRAGMA') { st.free(); sichern(vm, d); } return `{"spalten":${JSON.stringify(spalten)},"zeilen":[${zeilen.join(',')}],"anzahl":${anzahl},"id":${id}}`;
  } finally { try { st.free(); } catch { /* schon frei */ } }
}
/** Datei des Programms auf den Stand der Datenbank bringen */
function sichern(vm, d) { if (!d.name) return; const t = KOPF + zu64(d.db.export()); if (d.fk) d.db.run('PRAGMA foreign_keys = ON'); if (dateiVon(vm, d.name) === t) return; if (vm.fs) vm.fs.files.set(d.name, t); else (vm.opts.files ??= {})[d.name] = t; vm.host.fsChanged?.(d.name, t); }
/*]*/
export const istDatenbank = (v) => typeof v === 'string' && v.startsWith('data:application/x-sqlite3');

// ---------------------------------------------------------------- Anmelden
const bytesAus = (e, l) => e.vm.callSync(e.vm.importModule('_bytes', e.task).ns.get('bytes'), [l], null, e.task), KODIERT = { 'utf-8': 1, utf8: 1, ascii: 127, 'us-ascii': 127, 'latin-1': 255, latin1: 255, 'iso-8859-1': 255 };
METHODEN.str.encode = (e, t, a, k) => { const c = String(a[0] ?? k.encoding ?? 'utf-8').toLowerCase(), g = KODIERT[c]; if (!g) e.vm.callSync(e.vm.importModule('_kodierung', e.task).ns.get('unbekannt'), [c], null, e.task); const l = g === 1 ? [...new TextEncoder().encode(t)] : [...t].map((z) => z.codePointAt(0)); if (g > 1) { const i = l.findIndex((x) => x > g); if (i >= 0) e.vm.callSync(e.vm.importModule('_kodierung', e.task).ns.get('geht_nicht'), [c, [...t][i], i, g + 1], null, e.task); } return bytesAus(e, new Liste(l)); };
MODULE._kodierung = `def unbekannt(c):\n    raise LookupError("unknown encoding: " + c)\n\ndef geht_nicht(c, z, i, g):\n    raise UnicodeEncodeError("'" + c + "' codec can't encode character " + repr(z) + " in position " + str(i) + ": ordinal not in range(" + str(g) + ")")\n`;
const NATIV = {
  bytes: (e, a) => bytesAus(e, typeof a[0] === 'string' && a[1] ? new Liste([...METHODEN.str.encode(e, a[0], [a[1]], {}).dict.get('_w').items]) : a[0] ?? new Liste([])),
  '_labor.decodiere': (e, [h, c]) => { const g = KODIERT[String(c).toLowerCase()], b = ausHex(h); if (g > 1) return b.some((x) => x > g) ? null : String.fromCharCode(...b); try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b); } catch { return null; } },
  '_labor.zeige': (e, [h]) => { const t = [...ausHex(h)].map((x) => ({ 9: '\\t', 10: '\\n', 13: '\\r', 92: '\\\\' }[x] ?? (x > 31 && x < 127 ? String.fromCharCode(x) : '\\x' + x.toString(16).padStart(2, '0')))).join(''); return t.includes("'") && !t.includes('"') ? `b"${t}"` : `b'${t.replaceAll("'", "\\'")}'`; },
  '_labor.streuwert': (e, [n, h]) => streuwert(n, ausHex(h)),
  '_labor.abstrakt': (e, [k]) => { const da = new Map(); if (k instanceof Klasse) for (const c of [...k.mro].reverse()) for (const [n, f] of c.dict) { const g = f?.fget ?? f?.fn ?? f; da.set(n, !!g?.attrs?.get('__isabstractmethod__')); } return [...da].filter(([, v]) => v).map(([n]) => `'${n}'`).join(', '); },
  /*[p-sqlite*/ '_labor.db': (e, [was, nr, sql, werte]) => { if (!S) return '{"fehler":"SQLite ist noch nicht geladen. Starte das Programm noch einmal.","art":"O"}'; try { return datenbank(e.vm, was, nr, sql, JSON.parse(werte)); } catch (f) { return JSON.stringify({ fehler: f.message, art: f.art ?? (/constraint/i.test(f.message) ? 'I' : 'O') }); } }, /*]*/
};
anmelden({ natives: NATIV, modules: { _labor: ['decodiere', 'zeige', 'streuwert', 'abstrakt', /*[p-sqlite*/ 'db' /*]*/] } });
