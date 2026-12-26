import{b as s}from"./chunk-4UPNLIY3.js";var t=String.raw`
from types import GenericAlias as _GenericAlias


class _MapBase:
    """Behaviour shared by the dictionary-like classes below."""

    def __init__(self):
        self._d = {}

    def __len__(self):
        return len(self._d)

    def __iter__(self):
        return iter(list(self._d))

    def __contains__(self, key):
        return key in self._d

    def keys(self):
        return self._d.keys()

    def values(self):
        return self._d.values()

    def items(self):
        return self._d.items()

    def get(self, key, default=None):
        return self._d.get(key, default)

    def pop(self, key, *default):
        return self._d.pop(key, *default)

    def setdefault(self, key, default=None):
        return self._d.setdefault(key, default)

    def clear(self):
        self._d.clear()

    def copy(self):
        return self.__class__(self)

    def __delitem__(self, key):
        del self._d[key]

    def __setitem__(self, key, value):
        self._d[key] = value

    def __eq__(self, other):
        if isinstance(other, _MapBase):
            return self._d == other._d
        if isinstance(other, dict):
            return self._d == other
        return NotImplemented

    __hash__ = None

    def __bool__(self):
        return len(self._d) > 0


class defaultdict(_MapBase):
    __class_getitem__ = classmethod(_GenericAlias)

    def __init__(self, default_factory=None, *args):
        self._d = {}
        self.default_factory = default_factory
        if args:
            self.update(*args)

    def __getitem__(self, key):
        if key in self._d:
            return self._d[key]
        if self.default_factory is None:
            raise KeyError(key)
        value = self.default_factory()
        self._d[key] = value
        return value

    def update(self, other=(), **kw):
        if hasattr(other, "keys"):
            for k in other.keys():
                self._d[k] = other[k]
        else:
            for k, v in other:
                self._d[k] = v
        for k in kw:
            self._d[k] = kw[k]

    def copy(self):
        c = defaultdict(self.default_factory)
        c._d = dict(self._d)
        return c

    def __repr__(self):
        name = "None" if self.default_factory is None else repr(self.default_factory)
        return "defaultdict(" + name + ", " + repr(self._d) + ")"


class OrderedDict(_MapBase):
    __class_getitem__ = classmethod(_GenericAlias)

    def __init__(self, *args, **kw):
        self._d = {}
        self.update(*args, **kw)

    def __getitem__(self, key):
        return self._d[key]

    def update(self, other=(), **kw):
        if hasattr(other, "keys"):
            for k in other.keys():
                self._d[k] = other[k]
        else:
            for k, v in other:
                self._d[k] = v
        for k in kw:
            self._d[k] = kw[k]

    def move_to_end(self, key, last=True):
        value = self._d.pop(key)
        if last:
            self._d[key] = value
        else:
            rest = dict(self._d)
            self._d.clear()
            self._d[key] = value
            for k in rest:
                self._d[k] = rest[k]

    def popitem(self, last=True):
        if not self._d:
            raise KeyError("dictionary is empty")
        key = list(self._d)[-1 if last else 0]
        return key, self._d.pop(key)

    def __repr__(self):
        if not self._d:
            return "OrderedDict()"
        return "OrderedDict(" + repr(self._d) + ")"


class Counter(_MapBase):
    __class_getitem__ = classmethod(_GenericAlias)

    def __init__(self, iterable=None, **kw):
        self._d = {}
        self.update(iterable, **kw)

    def __getitem__(self, key):
        return self._d.get(key, 0)

    def __missing__(self, key):
        return 0

    def update(self, iterable=None, **kw):
        if iterable is not None:
            if hasattr(iterable, "keys"):
                for k in iterable.keys():
                    self._d[k] = self._d.get(k, 0) + iterable[k]
            else:
                for k in iterable:
                    self._d[k] = self._d.get(k, 0) + 1
        for k in kw:
            self._d[k] = self._d.get(k, 0) + kw[k]

    def subtract(self, iterable=None, **kw):
        if iterable is not None:
            if hasattr(iterable, "keys"):
                for k in iterable.keys():
                    self._d[k] = self._d.get(k, 0) - iterable[k]
            else:
                for k in iterable:
                    self._d[k] = self._d.get(k, 0) - 1
        for k in kw:
            self._d[k] = self._d.get(k, 0) - kw[k]

    def most_common(self, n=None):
        ranked = sorted(self._d.items(), key=lambda kv: -kv[1])
        return ranked if n is None else ranked[:n]

    def elements(self):
        for k in self._d:
            for _ in range(self._d[k]):
                yield k

    def total(self):
        return sum(self._d.values())

    def copy(self):
        return Counter(self._d)

    def __add__(self, other):
        r = Counter()
        for k in self._d:
            v = self._d[k] + other[k]
            if v > 0:
                r._d[k] = v
        for k in other.keys():
            if k not in self._d and other[k] > 0:
                r._d[k] = other[k]
        return r

    def __sub__(self, other):
        r = Counter()
        for k in self._d:
            v = self._d[k] - other[k]
            if v > 0:
                r._d[k] = v
        for k in other.keys():
            if k not in self._d and other[k] < 0:
                r._d[k] = -other[k]
        return r

    def __and__(self, other):
        r = Counter()
        for k in self._d:
            v = min(self._d[k], other[k])
            if v > 0:
                r._d[k] = v
        return r

    def __or__(self, other):
        r = Counter()
        for k in self._d:
            v = max(self._d[k], other[k])
            if v > 0:
                r._d[k] = v
        for k in other.keys():
            if k not in self._d and other[k] > 0:
                r._d[k] = other[k]
        return r

    def __repr__(self):
        if not self._d:
            return "Counter()"
        return "Counter(" + repr(dict(self.most_common())) + ")"


class deque:
    __class_getitem__ = classmethod(_GenericAlias)

    def __init__(self, iterable=(), maxlen=None):
        self.maxlen = maxlen
        self._items = []
        for x in iterable:
            self.append(x)

    def append(self, x):
        self._items.append(x)
        if self.maxlen is not None and len(self._items) > self.maxlen:
            self._items.pop(0)

    def appendleft(self, x):
        self._items.insert(0, x)
        if self.maxlen is not None and len(self._items) > self.maxlen:
            self._items.pop()

    def pop(self):
        if not self._items:
            raise IndexError("pop from an empty deque")
        return self._items.pop()

    def popleft(self):
        if not self._items:
            raise IndexError("pop from an empty deque")
        return self._items.pop(0)

    def extend(self, iterable):
        for x in list(iterable):
            self.append(x)

    def extendleft(self, iterable):
        for x in list(iterable):
            self.appendleft(x)

    def rotate(self, n=1):
        if self._items:
            n = n % len(self._items)
            if n:
                self._items = self._items[-n:] + self._items[:-n]

    def clear(self):
        self._items.clear()

    def count(self, x):
        return self._items.count(x)

    def index(self, x):
        return self._items.index(x)

    def remove(self, x):
        self._items.remove(x)

    def reverse(self):
        self._items.reverse()

    def copy(self):
        return deque(self._items, self.maxlen)

    def __len__(self):
        return len(self._items)

    def __iter__(self):
        return iter(list(self._items))

    def __reversed__(self):
        return iter(self._items[::-1])

    def __getitem__(self, i):
        return self._items[i]

    def __setitem__(self, i, v):
        self._items[i] = v

    def __delitem__(self, i):
        del self._items[i]

    def __contains__(self, x):
        return x in self._items

    def __bool__(self):
        return len(self._items) > 0

    def __eq__(self, other):
        return isinstance(other, deque) and self._items == other._items

    __hash__ = None

    def __repr__(self):
        if self.maxlen is None:
            return "deque(" + repr(self._items) + ")"
        return "deque(" + repr(self._items) + ", maxlen=" + str(self.maxlen) + ")"


def _nt_names(names):
    q = ["'" + n + "'" for n in names]
    if len(q) == 1:
        return q[0]
    if len(q) == 2:
        return q[0] + " and " + q[1]
    return ", ".join(q[:-1]) + ", and " + q[-1]


def _nt_tuple(x):
    # the values of a tuple or of a named tuple, else None
    if isinstance(x, tuple):
        return x
    if hasattr(type(x), "_fields") and hasattr(x, "_nt_values"):
        return x._nt_values
    return None


def namedtuple(typename, field_names, *, rename=False, defaults=None, module=None):
    # like CPython's collections.namedtuple; the class is not a subclass of tuple here (Natter has no
    # subclasses of built-in types), but it behaves like one: indexing, unpacking, comparing, hashing
    import keyword as _keyword
    if isinstance(field_names, str):
        field_names = field_names.replace(",", " ").split()
    field_names = list(map(str, field_names))
    typename = str(typename)
    if rename:
        seen = set()
        for index, name in enumerate(field_names):
            if (not name.isidentifier() or _keyword.iskeyword(name) or name.startswith("_") or name in seen):
                field_names[index] = "_" + str(index)
            seen.add(name)
    for name in [typename] + field_names:
        if type(name) is not str:
            raise TypeError("Type names and field names must be strings")
        if not name.isidentifier():
            raise ValueError("Type names and field names must be valid identifiers: " + repr(name))
        if _keyword.iskeyword(name):
            raise ValueError("Type names and field names cannot be a keyword: " + repr(name))
    seen = set()
    for name in field_names:
        if name.startswith("_") and not rename:
            raise ValueError("Field names cannot start with an underscore: " + repr(name))
        if name in seen:
            raise ValueError("Encountered duplicate field name: " + repr(name))
        seen.add(name)
    field_defaults = {}
    if defaults is not None:
        defaults = tuple(defaults)
        if len(defaults) > len(field_names):
            raise TypeError("Got more default values than field names")
        field_defaults = dict(reversed(list(zip(reversed(field_names), reversed(defaults)))))
    fields = tuple(field_names)
    n = len(fields)
    qualname = typename + ".__new__"

    class _Tuple:
        _fields = fields
        _field_defaults = field_defaults
        __natter_tuple__ = True  # isinstance(p, tuple) is true, as for CPython's named tuples
        __match_args__ = fields

        def __new__(_cls, *args, **kwargs):
            values = list(args[:n])
            for k in kwargs:
                if k in fields:
                    if fields.index(k) < len(args):
                        raise TypeError(qualname + "() got multiple values for argument '" + k + "'")
                else:
                    raise TypeError(qualname + "() got an unexpected keyword argument '" + k + "'")
            if len(args) > n:
                top = n + 1
                low = top - len(field_defaults)
                sig = ("from " + str(low) + " to " + str(top)) if low != top else str(top)
                raise TypeError(qualname + "() takes " + sig + " positional argument" + ("s" if low != top or top != 1 else "") + " but " + str(len(args) + 1) + " were given")
            missing = []
            for name in fields[len(args):]:
                if name in kwargs:
                    values.append(kwargs[name])
                elif name in field_defaults:
                    values.append(field_defaults[name])
                else:
                    missing.append(name)
            if missing:
                raise TypeError(qualname + "() missing " + str(len(missing)) + " required positional argument" + ("s" if len(missing) != 1 else "") + ": " + _nt_names(missing))
            self = object.__new__(_cls)
            object.__setattr__(self, "_nt_values", tuple(values))
            return self

        @classmethod
        def _make(cls, iterable):
            values = tuple(iterable)
            if len(values) != n:
                raise TypeError("Expected " + str(n) + " arguments, got " + str(len(values)))
            self = object.__new__(cls)
            object.__setattr__(self, "_nt_values", values)
            return self

        def _replace(self, **kwds):
            result = self._make(kwds.pop(name) if name in kwds else value for name, value in zip(fields, self._nt_values))
            if kwds:
                raise TypeError("Got unexpected field names: " + repr(list(kwds)))
            return result

        def _asdict(self):
            return dict(zip(fields, self._nt_values))

        def __getnewargs__(self):
            return self._nt_values

        def __repr__(self):
            return self.__class__.__name__ + "(" + ", ".join(f + "=" + repr(v) for f, v in zip(fields, self._nt_values)) + ")"

        def __setattr__(self, name, value):
            if name in fields:
                raise AttributeError("can't set attribute")
            raise AttributeError("'" + type(self).__name__ + "' object has no attribute '" + name + "' and no __dict__ for setting new attributes")

        def __delattr__(self, name):
            if name in fields:
                raise AttributeError("can't delete attribute")
            raise AttributeError("'" + type(self).__name__ + "' object has no attribute '" + name + "'")

        def __iter__(self):
            return iter(self._nt_values)

        def __reversed__(self):
            return reversed(self._nt_values)

        def __len__(self):
            return n

        def __contains__(self, x):
            return x in self._nt_values

        def __getitem__(self, i):
            return self._nt_values[i]

        def count(self, x):
            return self._nt_values.count(x)

        def index(self, x, *args):
            return self._nt_values.index(x, *args)

        def __add__(self, other):
            o = _nt_tuple(other)
            if o is None:
                return NotImplemented
            return self._nt_values + o

        def __radd__(self, other):
            o = _nt_tuple(other)
            if o is None:
                return NotImplemented
            return o + self._nt_values

        def __mul__(self, k):
            return self._nt_values * k

        __rmul__ = __mul__

        def __eq__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values == o

        def __ne__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values != o

        def __lt__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values < o

        def __le__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values <= o

        def __gt__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values > o

        def __ge__(self, other):
            o = _nt_tuple(other)
            return NotImplemented if o is None else self._nt_values >= o

        def __hash__(self):
            return hash(self._nt_values)

    for i, name in enumerate(fields):
        setattr(_Tuple, name, property(lambda self, i=i: self._nt_values[i]))
    _Tuple.__name__ = typename
    _Tuple.__qualname__ = typename
    _Tuple.__module__ = "__main__" if module is None else module
    _Tuple.__new__.__qualname__ = qualname
    return _Tuple
`;var r=String.raw`
def reduce(function, iterable, *initial):
    it = iter(iterable)
    if initial:
        value = initial[0]
    else:
        try:
            value = next(it)
        except StopIteration:
            raise TypeError("reduce() of empty iterable with no initial value")
    for x in it:
        value = function(value, x)
    return value


class partial:
    def __init__(self, func, *args, **keywords):
        self.func = func
        self.args = args
        self.keywords = keywords

    def __call__(self, *args, **keywords):
        kw = dict(self.keywords)
        for k in keywords:
            kw[k] = keywords[k]
        return self.func(*self.args, *args, **kw)


def lru_cache(maxsize=128, typed=False):
    if callable(maxsize):
        return _cached(maxsize, None)

    def decorate(func):
        return _cached(func, maxsize)

    return decorate


def cache(func):
    return _cached(func, None)


class _cached:
    def __init__(self, func, maxsize):
        self.func = func
        self.maxsize = maxsize
        self._store = {}
        self.hits = 0
        self.misses = 0

    def __call__(self, *args, **kw):
        key = args + tuple(sorted(kw.items())) if kw else args
        if key in self._store:
            self.hits += 1
            value = self._store.pop(key)
            self._store[key] = value
            return value
        self.misses += 1
        value = self.func(*args, **kw)
        self._store[key] = value
        if self.maxsize is not None and len(self._store) > self.maxsize:
            oldest = list(self._store)[0]
            del self._store[oldest]
        return value

    def cache_clear(self):
        self._store.clear()
        self.hits = 0
        self.misses = 0

    def cache_info(self):
        return _CacheInfo(self.hits, self.misses, self.maxsize, len(self._store))


class _CacheInfo:
    def __init__(self, hits, misses, maxsize, currsize):
        self.hits = hits
        self.misses = misses
        self.maxsize = maxsize
        self.currsize = currsize

    def __repr__(self):
        return "CacheInfo(hits=" + str(self.hits) + ", misses=" + str(self.misses) + ", maxsize=" + str(self.maxsize) + ", currsize=" + str(self.currsize) + ")"


def wraps(wrapped):
    def decorate(wrapper):
        return wrapper

    return decorate


def cmp_to_key(mycmp):
    class K:
        def __init__(self, obj):
            self.obj = obj

        def __lt__(self, other):
            return mycmp(self.obj, other.obj) < 0

        def __gt__(self, other):
            return mycmp(self.obj, other.obj) > 0

        def __eq__(self, other):
            return mycmp(self.obj, other.obj) == 0

        __hash__ = None

    return K


def total_ordering(cls):
    def has(name):
        return hasattr(cls, name)

    if has("__lt__"):
        if not has("__gt__"):
            cls.__gt__ = lambda self, other: not (self < other) and self != other
        if not has("__le__"):
            cls.__le__ = lambda self, other: self < other or self == other
        if not has("__ge__"):
            cls.__ge__ = lambda self, other: not (self < other)
    elif has("__gt__"):
        if not has("__lt__"):
            cls.__lt__ = lambda self, other: not (self > other) and self != other
        if not has("__ge__"):
            cls.__ge__ = lambda self, other: self > other or self == other
        if not has("__le__"):
            cls.__le__ = lambda self, other: not (self > other)
    return cls
`;var n=String.raw`
def count(start=0, step=1):
    n = start
    while True:
        yield n
        n += step


def cycle(iterable):
    saved = []
    for x in iterable:
        yield x
        saved.append(x)
    while saved:
        for x in saved:
            yield x


def repeat(obj, times=None):
    if times is None:
        while True:
            yield obj
    else:
        for _ in range(times):
            yield obj


class chain:
    def __init__(self, *iterables):
        self._source = self._gen(iterables)

    @staticmethod
    def _gen(iterables):
        for it in iterables:
            for x in it:
                yield x

    @classmethod
    def from_iterable(cls, iterables):
        c = cls()
        c._source = cls._gen(iterables)
        return c

    def __iter__(self):
        return self

    def __next__(self):
        return next(self._source)


def islice(iterable, *args):
    s = slice(*args)
    start = 0 if s.start is None else s.start
    stop = s.stop
    step = 1 if s.step is None else s.step
    if start < 0 or (stop is not None and stop < 0) or step <= 0:
        raise ValueError("Indices for islice() must be None or an integer: 0 <= x <= sys.maxsize.")
    i = 0
    nxt = start
    for x in iterable:
        if stop is not None and i >= stop:
            return
        if i == nxt:
            yield x
            nxt += step
        i += 1


def takewhile(predicate, iterable):
    for x in iterable:
        if predicate(x):
            yield x
        else:
            return


def dropwhile(predicate, iterable):
    dropping = True
    for x in iterable:
        if dropping and predicate(x):
            continue
        dropping = False
        yield x


def filterfalse(predicate, iterable):
    for x in iterable:
        if not (bool(x) if predicate is None else predicate(x)):
            yield x


def starmap(function, iterable):
    for args in iterable:
        yield function(*args)


def compress(data, selectors):
    for d, s in zip(data, selectors):
        if s:
            yield d


def accumulate(iterable, func=None, initial=None):
    total = initial
    first = initial is None
    if initial is not None:
        yield total
    for x in iterable:
        if first:
            total = x
            first = False
        else:
            total = total + x if func is None else func(total, x)
        yield total


def zip_longest(*iterables, fillvalue=None):
    lists = [list(it) for it in iterables]
    n = max([len(l) for l in lists]) if lists else 0
    for i in range(n):
        yield tuple(l[i] if i < len(l) else fillvalue for l in lists)


def pairwise(iterable):
    items = list(iterable)
    for i in range(len(items) - 1):
        yield (items[i], items[i + 1])


def product(*iterables, repeat=1):
    pools = [tuple(p) for p in iterables] * repeat
    result = [[]]
    for pool in pools:
        result = [r + [x] for r in result for x in pool]
    for r in result:
        yield tuple(r)


def permutations(iterable, r=None):
    pool = tuple(iterable)
    n = len(pool)
    r = n if r is None else r
    if r > n:
        return
    indices = list(range(n))
    cycles = list(range(n, n - r, -1))
    yield tuple(pool[i] for i in indices[:r])
    while n:
        for i in reversed(range(r)):
            cycles[i] -= 1
            if cycles[i] == 0:
                indices[i:] = indices[i + 1:] + indices[i:i + 1]
                cycles[i] = n - i
            else:
                j = cycles[i]
                indices[i], indices[-j] = indices[-j], indices[i]
                yield tuple(pool[i] for i in indices[:r])
                break
        else:
            return


def combinations(iterable, r):
    pool = tuple(iterable)
    n = len(pool)
    if r > n:
        return
    indices = list(range(r))
    yield tuple(pool[i] for i in indices)
    while True:
        for i in reversed(range(r)):
            if indices[i] != i + n - r:
                break
        else:
            return
        indices[i] += 1
        for j in range(i + 1, r):
            indices[j] = indices[j - 1] + 1
        yield tuple(pool[i] for i in indices)


def combinations_with_replacement(iterable, r):
    pool = tuple(iterable)
    n = len(pool)
    if not n and r:
        return
    indices = [0] * r
    yield tuple(pool[i] for i in indices)
    while True:
        for i in reversed(range(r)):
            if indices[i] != n - 1:
                break
        else:
            return
        indices[i:] = [indices[i] + 1] * (r - i)
        yield tuple(pool[i] for i in indices)


def groupby(iterable, key=None):
    items = list(iterable)
    i = 0
    while i < len(items):
        k = items[i] if key is None else key(items[i])
        group = []
        while i < len(items) and (items[i] if key is None else key(items[i])) == k:
            group.append(items[i])
            i += 1
        yield k, iter(group)


def tee(iterable, n=2):
    items = list(iterable)
    return tuple(iter(items) for _ in range(n))
`;var i=String.raw`
import math


class StatisticsError(ValueError):
    pass


def _fsum(values):
    """Sum of floats without rounding errors piling up (Shewchuk), like math.fsum."""
    partials = []
    for x in values:
        x = float(x)
        i = 0
        for y in partials:
            if abs(x) < abs(y):
                x, y = y, x
            hi = x + y
            lo = y - (hi - x)
            if lo:
                partials[i] = lo
                i += 1
            x = hi
        partials[i:] = [x]
    total = 0.0
    for p in reversed(partials):
        total = total + p
    return total


def _all_int(data):
    for x in data:
        if not isinstance(x, int):
            return False
    return True


def mean(data):
    data = list(data)
    n = len(data)
    if n < 1:
        raise StatisticsError("mean requires at least one data point")
    if _all_int(data):
        s = sum(data)
        return s // n if s % n == 0 else s / n
    return _fsum(data) / n


def fmean(data, weights=None):
    data = list(data)
    if not data:
        raise StatisticsError("fmean requires at least one data point")
    if weights is None:
        return _fsum(data) / len(data)
    return _fsum([x * w for x, w in zip(data, weights)]) / _fsum(weights)


def median(data):
    data = sorted(data)
    n = len(data)
    if n == 0:
        raise StatisticsError("no median for empty data")
    if n % 2 == 1:
        return data[n // 2]
    i = n // 2
    return (data[i - 1] + data[i]) / 2


def median_low(data):
    data = sorted(data)
    n = len(data)
    if n == 0:
        raise StatisticsError("no median for empty data")
    return data[(n - 1) // 2]


def median_high(data):
    data = sorted(data)
    n = len(data)
    if n == 0:
        raise StatisticsError("no median for empty data")
    return data[n // 2]


def multimode(data):
    counts = {}
    for x in data:
        counts[x] = counts.get(x, 0) + 1
    if not counts:
        return []
    best = max(counts.values())
    return [k for k in counts if counts[k] == best]


def mode(data):
    modes = multimode(data)
    if not modes:
        raise StatisticsError("no mode for empty data")
    return modes[0]


def _ss(data):
    m = mean(data)
    return _fsum([(x - m) ** 2 for x in data])


def _frac(num, den):
    g = math.gcd(num, den)
    num //= g
    den //= g
    return num // den if den == 1 else num / den


def _int_ss(data):
    """n times the sum of squared deviations, exactly (data are ints)."""
    n = len(data)
    s = sum(data)
    return n * sum(x * x for x in data) - s * s


def pvariance(data, mu=None):
    data = list(data)
    n = len(data)
    if n < 1:
        raise StatisticsError("pvariance requires at least one data point")
    if mu is None:
        if _all_int(data):
            return _frac(_int_ss(data), n * n)
        return _ss(data) / n
    return _fsum([(x - mu) ** 2 for x in data]) / n


def variance(data, xbar=None):
    data = list(data)
    n = len(data)
    if n < 2:
        raise StatisticsError("variance requires at least two data points")
    if xbar is None:
        if _all_int(data):
            return _frac(_int_ss(data), n * (n - 1))
        return _ss(data) / (n - 1)
    return _fsum([(x - xbar) ** 2 for x in data]) / (n - 1)


def pstdev(data, mu=None):
    return math.sqrt(pvariance(data, mu))


def stdev(data, xbar=None):
    return math.sqrt(variance(data, xbar))
`;var a=String.raw`
ascii_lowercase = "abcdefghijklmnopqrstuvwxyz"
ascii_uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
ascii_letters = ascii_lowercase + ascii_uppercase
digits = "0123456789"
hexdigits = "0123456789abcdefABCDEF"
octdigits = "01234567"
punctuation = "!" + chr(34) + "#$%&'()*+,-./:;<=>?@[" + chr(92) + "]^_" + chr(96) + "{|}~"
whitespace = " " + chr(9) + chr(10) + chr(13) + chr(11) + chr(12)
printable = digits + ascii_letters + punctuation + whitespace


def capwords(s, sep=None):
    return (" " if sep is None else sep).join(w.capitalize() for w in s.split(sep))
`;var l=String.raw`
from _json import dumps as _dumps, loads as _loads


def dumps(obj, *, skipkeys=False, ensure_ascii=True, indent=None, separators=None, default=None, sort_keys=False):
    item = key = None
    if separators is not None:
        item, key = separators
    return _dumps(obj, indent, sort_keys, ensure_ascii, item, key, default)


class JSONDecodeError(ValueError):
    def __init__(self, msg, doc, pos):
        before = doc[:pos]
        self.msg = msg
        self.doc = doc
        self.pos = pos
        self.lineno = before.count(chr(10)) + 1
        self.colno = pos - before.rfind(chr(10))
        ValueError.__init__(self, "%s: line %d column %d (char %d)" % (msg, self.lineno, self.colno, pos))


def loads(s, **kw):
    r = _loads(s)
    if not r[0]:
        raise JSONDecodeError(r[1], s, r[2])
    return r[1]


def dump(obj, fp, **kw):
    fp.write(dumps(obj, **kw))


def load(fp, **kw):
    return loads(fp.read(), **kw)


JSONDecodeError.__module__ = "json.decoder"
`;var o=String.raw`
argv = [""]
maxsize = 9223372036854775807
version = "3.13.0 (Natter)"
version_info = (3, 13, 0, "final", 0)
platform = "browser"
byteorder = "little"
path = []
modules = {}


class _Stream:
    def __init__(self, err):
        self._err = err

    def write(self, text):
        if self._err:
            _write_err(text)
        else:
            print(text, end="")
        return len(text)

    def flush(self):
        pass

    def readline(self):
        return input() + chr(10)


from _sys import write_err as _write_err

stdout = _Stream(False)
stderr = _Stream(True)
stdin = _Stream(False)


def exit(code=None):
    raise SystemExit(code)


def getrecursionlimit():
    return 1000


def setrecursionlimit(n):
    pass


def getsizeof(obj):
    return 64
`;var f=String.raw`
from _time import time, time_ns, perf_counter, monotonic, process_time, sleep
import _calendar

timezone = 0
altzone = 0
daylight = 0
tzname = ("UTC", "UTC")


def _fields(t):
    secs = int(t // 1)
    days, rest = divmod(secs, 86400)
    y, m, d = _calendar.ord_to_ymd(days + 719163)
    return (y, m, d, rest // 3600, rest % 3600 // 60, rest % 60, _calendar.weekday(y, m, d), _calendar.yearday(y, m, d), 0)


def gmtime(secs=None):
    return _fields(time() if secs is None else secs)


def localtime(secs=None):
    from _time import tz_offset
    t = time() if secs is None else secs
    return _fields(t + tz_offset())


def mktime(t):
    days = _calendar.ymd_to_ord(t[0], t[1], t[2]) - 719163
    from _time import tz_offset
    return float(days * 86400 + t[3] * 3600 + t[4] * 60 + t[5] - tz_offset())


def strftime(fmt, t=None):
    if t is None:
        t = localtime()
    return _calendar.strftime(fmt, t[0], t[1], t[2], t[3], t[4], t[5], 0, "UTC")


def asctime(t=None):
    return strftime("%a %b %e %H:%M:%S %Y", t)


def ctime(secs=None):
    return asctime(localtime(secs))
`;var _=String.raw`
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
_DIM = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
_DBM = [0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]


def is_leap(y):
    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)


def days_in_month(y, m):
    if m == 2 and is_leap(y):
        return 29
    return _DIM[m]


def days_before_year(y):
    y = y - 1
    return y * 365 + y // 4 - y // 100 + y // 400


def days_before_month(y, m):
    return _DBM[m] + (1 if m > 2 and is_leap(y) else 0)


def ymd_to_ord(y, m, d):
    """Day number: 0001-01-01 is day 1."""
    return days_before_year(y) + days_before_month(y, m) + d


def ord_to_ymd(n):
    n -= 1
    n400, n = divmod(n, 146097)
    year = n400 * 400 + 1
    n100, n = divmod(n, 36524)
    n4, n = divmod(n, 1461)
    n1, n = divmod(n, 365)
    year += n100 * 100 + n4 * 4 + n1
    if n1 == 4 or n100 == 4:
        return year - 1, 12, 31
    leap = n1 == 3 and (n4 != 24 or n100 == 3)
    month = (n + 50) >> 5
    preceding = _DBM[month] + (1 if month > 2 and leap else 0)
    if preceding > n:
        month -= 1
        preceding -= _DIM[month] + (1 if month == 2 and leap else 0)
    return year, month, n - preceding + 1


def weekday(y, m, d):
    """Monday is 0."""
    return (ymd_to_ord(y, m, d) + 6) % 7


def yearday(y, m, d):
    return days_before_month(y, m) + d


def week_number(y, m, d, first_weekday):
    """%U (first_weekday 6: Sunday) and %W (0: Monday)."""
    yd = yearday(y, m, d) - 1
    wd = (weekday(y, m, d) - first_weekday) % 7
    return (yd + 7 - wd) // 7


def iso_calendar(y, m, d):
    ordinal = ymd_to_ord(y, m, d)
    wd = weekday(y, m, d)
    thursday = ordinal - wd + 3
    ty, _, _ = ord_to_ymd(thursday)
    week = (thursday - ymd_to_ord(ty, 1, 1)) // 7 + 1
    return ty, week, wd + 1


def _pad(n, width, fill="0"):
    s = str(n)
    return fill * (width - len(s)) + s


def strftime(fmt, y, m, d, hh, mi, ss, us, tzname="", utcoffset=None):
    out = []
    i = 0
    n = len(fmt)
    while i < n:
        c = fmt[i]
        if c != "%" or i + 1 >= n:
            out.append(c)
            i += 1
            continue
        i += 1
        code = fmt[i]
        strip = False
        if code == "-" and i + 1 < n:
            strip = True
            i += 1
            code = fmt[i]
        i += 1
        wd = weekday(y, m, d)
        if code == "Y":
            s = str(y)
        elif code == "y":
            s = _pad(y % 100, 2)
        elif code == "m":
            s = _pad(m, 2)
        elif code == "d":
            s = _pad(d, 2)
        elif code == "e":
            s = _pad(d, 2, " ")
        elif code == "H":
            s = _pad(hh, 2)
        elif code == "I":
            s = _pad(hh % 12 or 12, 2)
        elif code == "M":
            s = _pad(mi, 2)
        elif code == "S":
            s = _pad(ss, 2)
        elif code == "f":
            s = _pad(us, 6)
        elif code == "j":
            s = _pad(yearday(y, m, d), 3)
        elif code == "a":
            s = DAYS[wd][:3]
        elif code == "A":
            s = DAYS[wd]
        elif code == "b" or code == "h":
            s = MONTHS[m - 1][:3]
        elif code == "B":
            s = MONTHS[m - 1]
        elif code == "p":
            s = "AM" if hh < 12 else "PM"
        elif code == "w":
            s = str((wd + 1) % 7)
        elif code == "u":
            s = str(wd + 1)
        elif code == "U":
            s = _pad(week_number(y, m, d, 6), 2)
        elif code == "W":
            s = _pad(week_number(y, m, d, 0), 2)
        elif code == "V":
            s = _pad(iso_calendar(y, m, d)[1], 2)
        elif code == "G":
            s = str(iso_calendar(y, m, d)[0])
        elif code == "Z":
            s = tzname
        elif code == "z":
            if utcoffset is None:
                s = ""
            else:
                sign = "-" if utcoffset < 0 else "+"
                total = abs(utcoffset)
                s = sign + _pad(total // 3600, 2) + _pad(total % 3600 // 60, 2)
        elif code == "c":
            s = DAYS[wd][:3] + " " + MONTHS[m - 1][:3] + " " + _pad(d, 2, " ") + " " + _pad(hh, 2) + ":" + _pad(mi, 2) + ":" + _pad(ss, 2) + " " + str(y)
        elif code == "x":
            s = _pad(m, 2) + "/" + _pad(d, 2) + "/" + _pad(y % 100, 2)
        elif code == "X":
            s = _pad(hh, 2) + ":" + _pad(mi, 2) + ":" + _pad(ss, 2)
        elif code == "D":
            s = _pad(m, 2) + "/" + _pad(d, 2) + "/" + _pad(y % 100, 2)
        elif code == "F":
            s = str(y) + "-" + _pad(m, 2) + "-" + _pad(d, 2)
        elif code == "T":
            s = _pad(hh, 2) + ":" + _pad(mi, 2) + ":" + _pad(ss, 2)
        elif code == "R":
            s = _pad(hh, 2) + ":" + _pad(mi, 2)
        elif code == "n":
            s = chr(10)
        elif code == "t":
            s = chr(9)
        elif code == "%":
            s = "%"
        else:
            s = "%" + code
        if strip:
            s = s.lstrip("0 ") or "0"
        out.append(s)
    return "".join(out)


def strptime(text, fmt):
    """Returns (y, m, d, hh, mi, ss, us, offset or None)."""
    y, mo, d, hh, mi, ss, us = 1900, 1, 1, 0, 0, 0, 0
    pm = None
    offset = None
    pos = 0
    i = 0
    n = len(fmt)

    def number(maxlen):
        nonlocal pos
        start = pos
        while pos < len(text) and pos - start < maxlen and text[pos].isdigit():
            pos += 1
        if pos == start:
            raise ValueError("time data " + repr(text) + " does not match format " + repr(fmt))
        return int(text[start:pos])

    def name(options):
        nonlocal pos
        for k in range(len(options)):
            for option in (options[k], options[k][:3]):
                if text[pos:pos + len(option)].lower() == option.lower():
                    pos += len(option)
                    return k
        raise ValueError("time data " + repr(text) + " does not match format " + repr(fmt))

    while i < n:
        c = fmt[i]
        if c != "%":
            if c.isspace():
                while pos < len(text) and text[pos].isspace():
                    pos += 1
            elif pos < len(text) and text[pos] == c:
                pos += 1
            else:
                raise ValueError("time data " + repr(text) + " does not match format " + repr(fmt))
            i += 1
            continue
        i += 1
        code = fmt[i]
        i += 1
        if code == "Y":
            y = number(4)
        elif code == "y":
            v = number(2)
            y = 2000 + v if v < 69 else 1900 + v
        elif code == "m":
            mo = number(2)
        elif code == "d":
            d = number(2)
        elif code == "H":
            hh = number(2)
        elif code == "I":
            hh = number(2)
        elif code == "M":
            mi = number(2)
        elif code == "S":
            ss = number(2)
        elif code == "f":
            start = pos
            v = number(6)
            us = v * 10 ** (6 - (pos - start))
        elif code == "j":
            yd = number(3)
            mo = 1
            d = yd
        elif code == "b" or code == "B":
            mo = name(MONTHS) + 1
        elif code == "a" or code == "A":
            name(DAYS)
        elif code == "p":
            word = text[pos:pos + 2].upper()
            if word == "AM":
                pm = False
            elif word == "PM":
                pm = True
            else:
                raise ValueError("time data " + repr(text) + " does not match format " + repr(fmt))
            pos += 2
        elif code == "z":
            if text[pos:pos + 1] == "Z":
                offset = 0
                pos += 1
            else:
                sign = -1 if text[pos:pos + 1] == "-" else 1
                pos += 1
                h = number(2)
                if text[pos:pos + 1] == ":":
                    pos += 1
                m2 = number(2)
                offset = sign * (h * 3600 + m2 * 60)
        elif code == "%":
            if text[pos:pos + 1] != "%":
                raise ValueError("time data " + repr(text) + " does not match format " + repr(fmt))
            pos += 1
        else:
            raise ValueError("'" + code + "' is a bad directive in format " + repr(fmt))
    if pos != len(text):
        raise ValueError("unconverted data remains: " + text[pos:])
    if pm is not None:
        hh = hh % 12 + (12 if pm else 0)
    if "j" in fmt and "%j" in fmt:
        yy, mm, dd = ord_to_ymd(ymd_to_ord(y, 1, 1) + d - 1)
        return yy, mm, dd, hh, mi, ss, us, offset
    return y, mo, d, hh, mi, ss, us, offset
`;var d=String.raw`
import _calendar
from _time import time as _now, tz_offset as _tz_offset

MINYEAR = 1
MAXYEAR = 9999


def _check_int(name, v):
    if not isinstance(v, int):
        raise TypeError("'" + type(v).__name__ + "' object cannot be interpreted as an integer")
    return v


class timedelta:
    def __init__(self, days=0, seconds=0, microseconds=0, milliseconds=0, minutes=0, hours=0, weeks=0):
        total = round((((weeks * 7 + days) * 24 + hours) * 60 + minutes) * 60 * 1000000 + seconds * 1000000 + milliseconds * 1000 + microseconds)
        d, rest = divmod(total, 86400000000)
        s, us = divmod(rest, 1000000)
        if abs(d) > 999999999:
            raise OverflowError("days=" + str(d) + "; must have magnitude <= 999999999")
        self.days = d
        self.seconds = s
        self.microseconds = us

    def _us(self):
        return (self.days * 86400 + self.seconds) * 1000000 + self.microseconds

    @staticmethod
    def _from_us(us):
        return timedelta(microseconds=us)

    def total_seconds(self):
        return self._us() / 1000000

    def __add__(self, other):
        if isinstance(other, timedelta):
            return timedelta._from_us(self._us() + other._us())
        return NotImplemented

    __radd__ = __add__

    def __sub__(self, other):
        if isinstance(other, timedelta):
            return timedelta._from_us(self._us() - other._us())
        return NotImplemented

    def __neg__(self):
        return timedelta._from_us(-self._us())

    def __pos__(self):
        return self

    def __abs__(self):
        return -self if self.days < 0 else self

    def __mul__(self, k):
        if isinstance(k, int):
            return timedelta._from_us(self._us() * k)
        if isinstance(k, float):
            return timedelta._from_us(round(self._us() * k))
        return NotImplemented

    __rmul__ = __mul__

    def __truediv__(self, other):
        if isinstance(other, timedelta):
            return self._us() / other._us()
        if isinstance(other, (int, float)):
            if other == 0:
                raise ZeroDivisionError("division by zero")
            return timedelta._from_us(round(self._us() / other))
        return NotImplemented

    def __floordiv__(self, other):
        if isinstance(other, timedelta):
            return self._us() // other._us()
        if isinstance(other, int):
            return timedelta._from_us(self._us() // other)
        return NotImplemented

    def __mod__(self, other):
        if isinstance(other, timedelta):
            return timedelta._from_us(self._us() % other._us())
        return NotImplemented

    def __eq__(self, other):
        if isinstance(other, timedelta):
            return self._us() == other._us()
        return NotImplemented

    def __lt__(self, other):
        if isinstance(other, timedelta):
            return self._us() < other._us()
        return NotImplemented

    def __le__(self, other):
        if isinstance(other, timedelta):
            return self._us() <= other._us()
        return NotImplemented

    def __gt__(self, other):
        if isinstance(other, timedelta):
            return self._us() > other._us()
        return NotImplemented

    def __ge__(self, other):
        if isinstance(other, timedelta):
            return self._us() >= other._us()
        return NotImplemented

    def __hash__(self):
        return hash(self._us())

    def __bool__(self):
        return self._us() != 0

    def __str__(self):
        mm, ss = divmod(self.seconds, 60)
        hh, mm = divmod(mm, 60)
        s = "%d:%02d:%02d" % (hh, mm, ss)
        if self.days:
            s = ("%d day%s, " % (self.days, "" if abs(self.days) == 1 else "s")) + s
        if self.microseconds:
            s += ".%06d" % self.microseconds
        return s

    def __repr__(self):
        parts = []
        if self.days:
            parts.append("days=%d" % self.days)
        if self.seconds:
            parts.append("seconds=%d" % self.seconds)
        if self.microseconds:
            parts.append("microseconds=%d" % self.microseconds)
        if not parts:
            parts.append("0")
        return "datetime.timedelta(" + ", ".join(parts) + ")"


timedelta.min = timedelta(-999999999)
timedelta.max = timedelta(days=999999999, hours=23, minutes=59, seconds=59, microseconds=999999)
timedelta.resolution = timedelta(microseconds=1)


class tzinfo:
    def utcoffset(self, dt):
        raise NotImplementedError("a tzinfo subclass must implement utcoffset()")

    def tzname(self, dt):
        raise NotImplementedError("a tzinfo subclass must implement tzname()")


class timezone(tzinfo):
    def __init__(self, offset, name=None):
        if not isinstance(offset, timedelta):
            raise TypeError("timezone() argument 1 must be datetime.timedelta, not " + type(offset).__name__)
        self._offset = offset
        self._name = name

    def utcoffset(self, dt):
        return self._offset

    def tzname(self, dt):
        if self._name is not None:
            return self._name
        secs = self._offset._us() // 1000000
        if secs == 0:
            return "UTC"
        sign = "-" if secs < 0 else "+"
        secs = abs(secs)
        return "UTC" + sign + "%02d:%02d" % (secs // 3600, secs % 3600 // 60)

    def __eq__(self, other):
        if isinstance(other, timezone):
            return self._offset == other._offset
        return NotImplemented

    def __hash__(self):
        return hash(self._offset)

    def __str__(self):
        return self.tzname(None)

    def __repr__(self):
        if self._name is None:
            if self._offset._us() == 0:
                return "datetime.timezone.utc"
            return "datetime.timezone(" + repr(self._offset) + ")"
        return "datetime.timezone(" + repr(self._offset) + ", " + repr(self._name) + ")"


timezone.utc = timezone(timedelta(0))


def _offset_text(td, sep):
    secs = td._us() // 1000000
    sign = "-" if secs < 0 else "+"
    secs = abs(secs)
    s = sign + "%02d%s%02d" % (secs // 3600, sep, secs % 3600 // 60)
    if secs % 60:
        s += sep + "%02d" % (secs % 60)
    return s


class date:
    def __init__(self, year, month, day):
        _check_int("year", year)
        _check_int("month", month)
        _check_int("day", day)
        if not 1 <= year <= 9999:
            raise ValueError("year " + str(year) + " is out of range")
        if not 1 <= month <= 12:
            raise ValueError("month must be in 1..12")
        if not 1 <= day <= _calendar.days_in_month(year, month):
            raise ValueError("day is out of range for month")
        self.year = year
        self.month = month
        self.day = day

    @classmethod
    def today(cls):
        return datetime.now().date()

    @classmethod
    def fromordinal(cls, n):
        y, m, d = _calendar.ord_to_ymd(n)
        return cls(y, m, d)

    @classmethod
    def fromtimestamp(cls, ts):
        return datetime.fromtimestamp(ts).date()

    @classmethod
    def fromisoformat(cls, text):
        try:
            return cls(int(text[0:4]), int(text[5:7]), int(text[8:10])) if len(text) == 10 and text[4] == "-" and text[7] == "-" else cls._bad(text)
        except ValueError:
            raise ValueError("Invalid isoformat string: " + repr(text))

    @classmethod
    def _bad(cls, text):
        raise ValueError("Invalid isoformat string: " + repr(text))

    def toordinal(self):
        return _calendar.ymd_to_ord(self.year, self.month, self.day)

    def weekday(self):
        return _calendar.weekday(self.year, self.month, self.day)

    def isoweekday(self):
        return self.weekday() + 1

    def isocalendar(self):
        return _calendar.iso_calendar(self.year, self.month, self.day)

    def isoformat(self):
        return "%04d-%02d-%02d" % (self.year, self.month, self.day)

    __str__ = isoformat

    def ctime(self):
        return self.strftime("%a %b %e 00:00:00 %Y")

    def strftime(self, fmt):
        return _calendar.strftime(fmt, self.year, self.month, self.day, 0, 0, 0, 0)

    def __format__(self, spec):
        return self.strftime(spec) if spec else str(self)

    def replace(self, year=None, month=None, day=None):
        return date(self.year if year is None else year, self.month if month is None else month, self.day if day is None else day)

    def timetuple(self):
        return (self.year, self.month, self.day, 0, 0, 0, self.weekday(), _calendar.yearday(self.year, self.month, self.day), -1)

    def __repr__(self):
        return "datetime.date(%d, %d, %d)" % (self.year, self.month, self.day)

    def __add__(self, other):
        if isinstance(other, timedelta):
            return date.fromordinal(self.toordinal() + other.days)
        return NotImplemented

    __radd__ = __add__

    def __sub__(self, other):
        if isinstance(other, timedelta):
            return date.fromordinal(self.toordinal() - other.days)
        if isinstance(other, date):
            return timedelta(days=self.toordinal() - other.toordinal())
        return NotImplemented

    def _key(self):
        return (self.year, self.month, self.day)

    def __eq__(self, other):
        if isinstance(other, date) and not isinstance(other, datetime):
            return self._key() == other._key()
        return NotImplemented

    def __lt__(self, other):
        if isinstance(other, date) and not isinstance(other, datetime):
            return self._key() < other._key()
        return NotImplemented

    def __le__(self, other):
        if isinstance(other, date) and not isinstance(other, datetime):
            return self._key() <= other._key()
        return NotImplemented

    def __gt__(self, other):
        if isinstance(other, date) and not isinstance(other, datetime):
            return self._key() > other._key()
        return NotImplemented

    def __ge__(self, other):
        if isinstance(other, date) and not isinstance(other, datetime):
            return self._key() >= other._key()
        return NotImplemented

    def __hash__(self):
        return hash(self._key())


date.min = date(1, 1, 1)
date.max = date(9999, 12, 31)
date.resolution = timedelta(days=1)


class time:
    def __init__(self, hour=0, minute=0, second=0, microsecond=0, tzinfo=None):
        if not 0 <= hour <= 23:
            raise ValueError("hour must be in 0..23")
        if not 0 <= minute <= 59:
            raise ValueError("minute must be in 0..59")
        if not 0 <= second <= 59:
            raise ValueError("second must be in 0..59")
        if not 0 <= microsecond <= 999999:
            raise ValueError("microsecond must be in 0..999999")
        self.hour = hour
        self.minute = minute
        self.second = second
        self.microsecond = microsecond
        self.tzinfo = tzinfo

    def isoformat(self, timespec="auto"):
        s = "%02d:%02d:%02d" % (self.hour, self.minute, self.second)
        if timespec == "minutes":
            s = "%02d:%02d" % (self.hour, self.minute)
        elif timespec == "hours":
            s = "%02d" % self.hour
        elif timespec == "milliseconds":
            s += ".%03d" % (self.microsecond // 1000)
        elif timespec == "microseconds" or (timespec == "auto" and self.microsecond):
            s += ".%06d" % self.microsecond
        if self.tzinfo is not None:
            s += _offset_text(self.tzinfo.utcoffset(None), ":")
        return s

    __str__ = isoformat

    def strftime(self, fmt):
        return _calendar.strftime(fmt, 1900, 1, 1, self.hour, self.minute, self.second, self.microsecond)

    def __format__(self, spec):
        return self.strftime(spec) if spec else str(self)

    def replace(self, hour=None, minute=None, second=None, microsecond=None):
        return time(self.hour if hour is None else hour, self.minute if minute is None else minute, self.second if second is None else second, self.microsecond if microsecond is None else microsecond, self.tzinfo)

    def _key(self):
        return (self.hour, self.minute, self.second, self.microsecond)

    def __eq__(self, other):
        if isinstance(other, time):
            return self._key() == other._key()
        return NotImplemented

    def __lt__(self, other):
        if isinstance(other, time):
            return self._key() < other._key()
        return NotImplemented

    def __le__(self, other):
        if isinstance(other, time):
            return self._key() <= other._key()
        return NotImplemented

    def __gt__(self, other):
        if isinstance(other, time):
            return self._key() > other._key()
        return NotImplemented

    def __ge__(self, other):
        if isinstance(other, time):
            return self._key() >= other._key()
        return NotImplemented

    def __hash__(self):
        return hash(self._key())

    def __repr__(self):
        parts = [self.hour, self.minute]
        if self.second or self.microsecond:
            parts.append(self.second)
        if self.microsecond:
            parts.append(self.microsecond)
        return "datetime.time(" + ", ".join([str(p) for p in parts]) + ")"


class datetime(date):
    def __init__(self, year, month, day, hour=0, minute=0, second=0, microsecond=0, tzinfo=None):
        date.__init__(self, year, month, day)
        if not 0 <= hour <= 23:
            raise ValueError("hour must be in 0..23")
        if not 0 <= minute <= 59:
            raise ValueError("minute must be in 0..59")
        if not 0 <= second <= 59:
            raise ValueError("second must be in 0..59")
        if not 0 <= microsecond <= 999999:
            raise ValueError("microsecond must be in 0..999999")
        self.hour = hour
        self.minute = minute
        self.second = second
        self.microsecond = microsecond
        self.tzinfo = tzinfo

    @classmethod
    def now(cls, tz=None):
        t = _now()
        if tz is None:
            t += _tz_offset()
        else:
            t += tz.utcoffset(None)._us() / 1000000
        return cls._from_seconds(t, tz)

    @classmethod
    def utcnow(cls):
        return cls._from_seconds(_now(), None)

    @classmethod
    def today(cls):
        return cls.now()

    @classmethod
    def fromtimestamp(cls, ts, tz=None):
        if tz is None:
            return cls._from_seconds(ts + _tz_offset(), None)
        return cls._from_seconds(ts + tz.utcoffset(None)._us() / 1000000, tz)

    @classmethod
    def utcfromtimestamp(cls, ts):
        return cls._from_seconds(ts, None)

    @classmethod
    def _from_seconds(cls, t, tz):
        us_total = round(t * 1000000)
        days, rest = divmod(us_total, 86400000000)
        secs, us = divmod(rest, 1000000)
        y, m, d = _calendar.ord_to_ymd(days + 719163)
        return cls(y, m, d, secs // 3600, secs % 3600 // 60, secs % 60, us, tz)

    @classmethod
    def combine(cls, d, t, tzinfo=None):
        return cls(d.year, d.month, d.day, t.hour, t.minute, t.second, t.microsecond, tzinfo if tzinfo is not None else t.tzinfo)

    @classmethod
    def fromordinal(cls, n):
        y, m, d = _calendar.ord_to_ymd(n)
        return cls(y, m, d)

    @classmethod
    def strptime(cls, text, fmt):
        y, mo, d, hh, mi, ss, us, off = _calendar.strptime(text, fmt)
        tz = None if off is None else timezone(timedelta(seconds=off))
        return cls(y, mo, d, hh, mi, ss, us, tz)

    @classmethod
    def fromisoformat(cls, text):
        try:
            if len(text) < 10:
                raise ValueError()
            y, mo, d = int(text[0:4]), int(text[5:7]), int(text[8:10])
            hh = mi = ss = us = 0
            tz = None
            rest = text[11:] if len(text) > 10 else ""
            if len(text) > 10 and text[10] not in "T ":
                raise ValueError()
            if rest.endswith("Z"):
                tz = timezone.utc
                rest = rest[:-1]
            else:
                for sign in "+-":
                    k = rest.find(sign)
                    if k > 0:
                        tzs = rest[k + 1:]
                        secs = int(tzs[0:2]) * 3600 + int(tzs[3:5] if ":" in tzs else tzs[2:4] or 0) * 60
                        tz = timezone(timedelta(seconds=secs if sign == "+" else -secs))
                        rest = rest[:k]
                        break
            if rest:
                hh = int(rest[0:2])
                if len(rest) > 2:
                    mi = int(rest[3:5])
                if len(rest) > 5:
                    ss = int(rest[6:8])
                if len(rest) > 8:
                    frac = rest[9:]
                    us = int((frac + "000000")[:6])
            return cls(y, mo, d, hh, mi, ss, us, tz)
        except (ValueError, IndexError):
            raise ValueError("Invalid isoformat string: " + repr(text))

    def date(self):
        return date(self.year, self.month, self.day)

    def time(self):
        return time(self.hour, self.minute, self.second, self.microsecond)

    def timestamp(self):
        days = self.toordinal() - 719163
        secs = days * 86400 + self.hour * 3600 + self.minute * 60 + self.second + self.microsecond / 1000000
        if self.tzinfo is not None:
            return secs - self.tzinfo.utcoffset(self)._us() / 1000000
        return secs - _tz_offset()

    def utcoffset(self):
        return None if self.tzinfo is None else self.tzinfo.utcoffset(self)

    def tzname(self):
        return None if self.tzinfo is None else self.tzinfo.tzname(self)

    def astimezone(self, tz=None):
        if tz is None:
            tz = timezone.utc
        if self.tzinfo is None:
            utc = self - timedelta(seconds=-_tz_offset())
        else:
            utc = self - self.tzinfo.utcoffset(self)
        return (utc + tz.utcoffset(None)).replace(tzinfo=tz)

    def replace(self, year=None, month=None, day=None, hour=None, minute=None, second=None, microsecond=None, tzinfo=True):
        return datetime(self.year if year is None else year, self.month if month is None else month, self.day if day is None else day,
                        self.hour if hour is None else hour, self.minute if minute is None else minute,
                        self.second if second is None else second, self.microsecond if microsecond is None else microsecond,
                        self.tzinfo if tzinfo is True else tzinfo)

    def isoformat(self, sep="T", timespec="auto"):
        s = date.isoformat(self) + sep + time(self.hour, self.minute, self.second, self.microsecond).isoformat(timespec)
        if self.tzinfo is not None:
            s += _offset_text(self.tzinfo.utcoffset(self), ":")
        return s

    def __str__(self):
        return self.isoformat(" ")

    def ctime(self):
        return self.strftime("%a %b %e %H:%M:%S %Y")

    def strftime(self, fmt):
        off = None if self.tzinfo is None else self.tzinfo.utcoffset(self)._us() // 1000000
        name = "" if self.tzinfo is None else self.tzinfo.tzname(self)
        return _calendar.strftime(fmt, self.year, self.month, self.day, self.hour, self.minute, self.second, self.microsecond, name, off)

    def timetuple(self):
        return (self.year, self.month, self.day, self.hour, self.minute, self.second, self.weekday(), _calendar.yearday(self.year, self.month, self.day), -1)

    def __repr__(self):
        parts = [self.year, self.month, self.day, self.hour, self.minute]
        if self.second or self.microsecond:
            parts.append(self.second)
        if self.microsecond:
            parts.append(self.microsecond)
        s = "datetime.datetime(" + ", ".join([str(p) for p in parts])
        if self.tzinfo is not None:
            s += ", tzinfo=" + repr(self.tzinfo)
        return s + ")"

    def _us(self):
        us = ((self.toordinal() * 24 + self.hour) * 60 + self.minute) * 60 * 1000000 + self.second * 1000000 + self.microsecond
        if self.tzinfo is not None:
            us -= self.tzinfo.utcoffset(self)._us()
        return us

    def __add__(self, other):
        if isinstance(other, timedelta):
            total = (((self.toordinal() * 24 + self.hour) * 60 + self.minute) * 60 + self.second) * 1000000 + self.microsecond + other._us()
            days, rest = divmod(total, 86400000000)
            secs, us = divmod(rest, 1000000)
            y, m, d = _calendar.ord_to_ymd(days)
            return datetime(y, m, d, secs // 3600, secs % 3600 // 60, secs % 60, us, self.tzinfo)
        return NotImplemented

    __radd__ = __add__

    def __sub__(self, other):
        if isinstance(other, timedelta):
            return self + (-other)
        if isinstance(other, datetime):
            if (self.tzinfo is None) != (other.tzinfo is None):
                raise TypeError("can't subtract offset-naive and offset-aware datetimes")
            return timedelta(microseconds=self._us() - other._us())
        return NotImplemented

    def _cmp_ok(self, other):
        if (self.tzinfo is None) != (other.tzinfo is None):
            raise TypeError("can't compare offset-naive and offset-aware datetimes")

    def __eq__(self, other):
        if isinstance(other, datetime):
            if (self.tzinfo is None) != (other.tzinfo is None):
                return False
            return self._us() == other._us()
        return NotImplemented

    def __lt__(self, other):
        if isinstance(other, datetime):
            self._cmp_ok(other)
            return self._us() < other._us()
        return NotImplemented

    def __le__(self, other):
        if isinstance(other, datetime):
            self._cmp_ok(other)
            return self._us() <= other._us()
        return NotImplemented

    def __gt__(self, other):
        if isinstance(other, datetime):
            self._cmp_ok(other)
            return self._us() > other._us()
        return NotImplemented

    def __ge__(self, other):
        if isinstance(other, datetime):
            self._cmp_ok(other)
            return self._us() >= other._us()
        return NotImplemented

    def __hash__(self):
        return hash(self._us())


datetime.min = datetime(1, 1, 1)
datetime.max = datetime(9999, 12, 31, 23, 59, 59, 999999)
`;var c=String.raw`
import _re

I = IGNORECASE = 2
L = LOCALE = 4
M = MULTILINE = 8
S = DOTALL = 16
U = UNICODE = 32
X = VERBOSE = 64
A = ASCII = 256
NOFLAG = 0


class PatternError(Exception):
    def __init__(self, msg, pattern=None, pos=None):
        Exception.__init__(self, msg)
        self.msg = msg
        self.pattern = pattern
        self.pos = pos


error = PatternError


def _flags(flags):
    return int(flags)


class Match:
    def __init__(self, pattern, string, spans, pos, endpos):
        self.re = pattern
        self.string = string
        self._spans = spans
        self.pos = pos
        self.endpos = endpos
        self.lastindex = None
        best = 0
        for g in range(1, len(spans) // 2):
            if spans[2 * g] >= 0 and spans[2 * g + 1] >= best:
                best = spans[2 * g + 1]
                self.lastindex = g
        self.lastgroup = None
        for name, k in pattern.groupindex.items():
            if k == self.lastindex:
                self.lastgroup = name

    def _index(self, g):
        if isinstance(g, str):
            if g not in self.re.groupindex:
                raise IndexError("no such group")
            return self.re.groupindex[g]
        if not isinstance(g, int) or g < 0 or g > self.re.groups:
            raise IndexError("no such group")
        return g

    def group(self, *groups):
        if not groups:
            groups = (0,)
        out = []
        for g in groups:
            k = self._index(g)
            a, b = self._spans[2 * k], self._spans[2 * k + 1]
            out.append(None if a < 0 else self.string[a:b])
        return out[0] if len(out) == 1 else tuple(out)

    def __getitem__(self, g):
        return self.group(g)

    def groups(self, default=None):
        out = []
        for k in range(1, self.re.groups + 1):
            v = self.group(k)
            out.append(default if v is None else v)
        return tuple(out)

    def groupdict(self, default=None):
        out = {}
        for name in self.re.groupindex:
            v = self.group(name)
            out[name] = default if v is None else v
        return out

    def start(self, g=0):
        return self._spans[2 * self._index(g)]

    def end(self, g=0):
        return self._spans[2 * self._index(g) + 1]

    def span(self, g=0):
        k = self._index(g)
        return (self._spans[2 * k], self._spans[2 * k + 1])

    def expand(self, template):
        return _expand(template, self)

    def __bool__(self):
        return True

    def __repr__(self):
        return "<re.Match object; span=%r, match=%r>" % (self.span(), self.group())


def _expand(template, m):
    if "\\" not in template:
        return template
    out = []
    i = 0
    n = len(template)
    while i < n:
        c = template[i]
        if c != "\\" or i + 1 >= n:
            out.append(c)
            i += 1
            continue
        i += 1
        c = template[i]
        if c == "g":
            j = template.find(">", i)
            if template[i + 1:i + 2] != "<" or j < 0:
                raise error("missing < at position " + str(i + 1))
            name = template[i + 2:j]
            ref = int(name) if name.isdigit() else name
            try:
                v = m.group(ref)
            except IndexError:
                raise error("unknown group name '" + name + "'" if not name.isdigit() else "invalid group reference " + name)
            out.append(v or "")
            i = j + 1
        elif c.isdigit():
            j = i + 1
            if j < n and template[j].isdigit() and c != "0":
                j += 1
            ref = int(template[i:j])
            if c == "0":
                out.append(chr(0))
            else:
                try:
                    v = m.group(ref)
                except IndexError:
                    raise error("invalid group reference " + str(ref))
                out.append(v or "")
            i = j
        elif c == "n":
            out.append(chr(10)); i += 1
        elif c == "t":
            out.append(chr(9)); i += 1
        elif c == "r":
            out.append(chr(13)); i += 1
        elif c == "\\":
            out.append("\\"); i += 1
        elif c.isalpha():
            raise error("bad escape \\" + c + " at position " + str(i - 1))
        else:
            out.append("\\" + c); i += 1
    return "".join(out)


class Pattern:
    def __init__(self, pattern, flags):
        info = _re.info(pattern, flags)
        if info[0] is None:
            raise error(info[1], pattern)
        self.pattern = pattern
        self.flags = flags
        self.groups = info[0]
        d = {}
        names = info[1]
        for k in range(0, len(names), 2):
            d[names[k]] = names[k + 1]
        self.groupindex = d

    def _run(self, string, pos, endpos, mode):
        if not isinstance(string, str):
            raise TypeError("expected string or bytes-like object, got '" + type(string).__name__ + "'")
        n = len(string)
        if pos < 0:
            pos = 0
        if pos > n:
            pos = n
        if endpos is None or endpos > n:
            end = None
        else:
            end = max(endpos, 0)
        spans = _re.run(self.pattern, self.flags, string, pos, end, mode)
        if spans is None:
            return None
        return Match(self, string, spans, pos, n if end is None else end)

    def search(self, string, pos=0, endpos=None):
        return self._run(string, pos, endpos, 0)

    def match(self, string, pos=0, endpos=None):
        return self._run(string, pos, endpos, 1)

    def fullmatch(self, string, pos=0, endpos=None):
        return self._run(string, pos, endpos, 2)

    def finditer(self, string, pos=0, endpos=None):
        pos0 = pos
        n = len(string)
        while pos <= n:
            m = self._run(string, pos, endpos, 0)
            if m is None:
                return
            yield m
            a, b = m.span()
            pos = b if b > a else b + 1

    def findall(self, string, pos=0, endpos=None):
        out = []
        for m in self.finditer(string, pos, endpos):
            if self.groups == 0:
                out.append(m.group())
            elif self.groups == 1:
                out.append(m.group(1) or "")
            else:
                out.append(m.groups(""))
        return out

    def subn(self, repl, string, count=0):
        out = []
        last = 0
        k = 0
        for m in self.finditer(string):
            if count and k >= count:
                break
            a, b = m.span()
            out.append(string[last:a])
            out.append(repl(m) if callable(repl) else _expand(repl, m))
            last = b
            k += 1
        out.append(string[last:])
        return ("".join(out), k)

    def sub(self, repl, string, count=0):
        return self.subn(repl, string, count)[0]

    def split(self, string, maxsplit=0):
        out = []
        last = 0
        k = 0
        for m in self.finditer(string):
            if maxsplit and k >= maxsplit:
                break
            a, b = m.span()
            if a == b and (a == 0 or a == len(string)) and False:
                continue
            out.append(string[last:a])
            if self.groups:
                out.extend(m.groups())
            last = b
            k += 1
        out.append(string[last:])
        return out

    def __repr__(self):
        f = ""
        names = [("re.IGNORECASE", 2), ("re.MULTILINE", 8), ("re.DOTALL", 16), ("re.VERBOSE", 64), ("re.ASCII", 256)]
        parts = [n for n, v in names if self.flags & v]
        if parts:
            f = ", " + "|".join(parts)
        return "re.compile(" + repr(self.pattern) + f + ")"


_cache = {}


def compile(pattern, flags=0):
    if isinstance(pattern, Pattern):
        return pattern
    if not isinstance(pattern, str):
        raise TypeError("first argument must be string or compiled pattern")
    key = (pattern, int(flags))
    p = _cache.get(key)
    if p is None:
        if len(_cache) > 100:
            _cache.clear()
        p = Pattern(pattern, int(flags))
        _cache[key] = p
    return p


def search(pattern, string, flags=0):
    return compile(pattern, flags).search(string)


def match(pattern, string, flags=0):
    return compile(pattern, flags).match(string)


def fullmatch(pattern, string, flags=0):
    return compile(pattern, flags).fullmatch(string)


def findall(pattern, string, flags=0):
    return compile(pattern, flags).findall(string)


def finditer(pattern, string, flags=0):
    return compile(pattern, flags).finditer(string)


def sub(pattern, repl, string, count=0, flags=0):
    return compile(pattern, flags).sub(repl, string, count)


def subn(pattern, repl, string, count=0, flags=0):
    return compile(pattern, flags).subn(repl, string, count)


def split(pattern, string, maxsplit=0, flags=0):
    return compile(pattern, flags).split(string, maxsplit)


def escape(pattern):
    special = "()[]{}?*+-|^$\\.&~# " + chr(9) + chr(10) + chr(13) + chr(11) + chr(12)
    return "".join(["\\" + c if c in special else c for c in pattern])


def purge():
    _cache.clear()
`;var u=String.raw`
def _split_words(text):
    chunks = []
    cur = ""
    ws = None
    for c in text:
        is_ws = c in " " + chr(9) + chr(10)
        if ws is None or is_ws == ws:
            cur += c
        else:
            chunks.append(cur)
            cur = c
        ws = is_ws
    if cur:
        chunks.append(cur)
    out = []
    for ch in chunks:
        if ch[0] not in " " + chr(9) + chr(10) and "-" in ch.strip("-") and not ch.startswith("-"):
            parts = ch.split("-")
            for k in range(len(parts) - 1):
                out.append(parts[k] + "-")
            if parts[-1]:
                out.append(parts[-1])
        else:
            out.append(ch)
    return out


def wrap(text, width=70, initial_indent="", subsequent_indent="", expand_tabs=True, replace_whitespace=True,
         fix_sentence_endings=False, break_long_words=True, drop_whitespace=True, break_on_hyphens=True,
         tabsize=8, max_lines=None, placeholder=" [...]"):
    if expand_tabs:
        text = text.expandtabs(tabsize)
    if replace_whitespace:
        text = "".join([" " if c in chr(9) + chr(10) + chr(11) + chr(12) + chr(13) else c for c in text])
    chunks = _split_words(text) if break_on_hyphens else [w for w in _split_keep(text)]
    chunks.reverse()
    lines = []
    while chunks:
        cur = []
        cur_len = 0
        indent = subsequent_indent if lines else initial_indent
        w = width - len(indent)
        if drop_whitespace and chunks[-1].strip() == "" and lines:
            del chunks[-1]
        while chunks:
            l = len(chunks[-1])
            if cur_len + l <= w:
                cur.append(chunks.pop())
                cur_len += l
            else:
                break
        if chunks and len(chunks[-1]) > w:
            space_left = w - cur_len if w >= 1 else 1
            if break_long_words:
                end = space_left
                chunk = chunks[-1]
                if break_on_hyphens and len(chunk) > space_left:
                    hyphen = chunk.rfind("-", 0, space_left)
                    if hyphen > 0 and any([c != "-" for c in chunk[:hyphen]]):
                        end = hyphen + 1
                cur.append(chunk[:end])
                chunks[-1] = chunk[end:]
            elif not cur:
                cur.append(chunks.pop())
            cur_len = sum([len(x) for x in cur])
        while drop_whitespace and cur and cur[-1].strip() == "":
            cur_len -= len(cur[-1])
            del cur[-1]
        if cur:
            if max_lines is None or len(lines) + 1 < max_lines or ((not chunks or drop_whitespace and len(chunks) == 1 and not chunks[0].strip()) and cur_len <= w):
                lines.append(indent + "".join(cur))
            else:
                done = False
                while cur:
                    if cur[-1].strip() and cur_len + len(placeholder) <= w:
                        cur.append(placeholder)
                        lines.append(indent + "".join(cur))
                        done = True
                        break
                    cur_len -= len(cur[-1])
                    del cur[-1]
                if not done:
                    if lines:
                        prev_line = lines[-1].rstrip()
                        if len(prev_line) + len(placeholder) <= width:
                            lines[-1] = prev_line + placeholder
                            break
                    lines.append(indent + placeholder.lstrip())
                break
    return lines


def _split_keep(text):
    out = []
    cur = ""
    ws = None
    for c in text:
        is_ws = c == " "
        if ws is None or is_ws == ws:
            cur += c
        else:
            out.append(cur)
            cur = c
        ws = is_ws
    if cur:
        out.append(cur)
    return out


def fill(text, width=70, **kw):
    return chr(10).join(wrap(text, width, **kw))


def shorten(text, width, **kw):
    kw.setdefault("placeholder", " [...]")
    text = " ".join(text.strip().split())
    lines = wrap(text, width, max_lines=1, **kw)
    return lines[0] if lines else ""


def dedent(text):
    lines = text.split(chr(10))
    margin = None
    for line in lines:
        if line.strip() == "":
            continue
        indent = line[:len(line) - len(line.lstrip(" " + chr(9)))]
        if margin is None:
            margin = indent
        elif indent.startswith(margin):
            pass
        elif margin.startswith(indent):
            margin = indent
        else:
            k = 0
            while k < len(margin) and k < len(indent) and margin[k] == indent[k]:
                k += 1
            margin = margin[:k]
    out = []
    for line in lines:
        if line.strip() == "":
            out.append("")
        elif margin:
            out.append(line[len(margin):])
        else:
            out.append(line)
    return chr(10).join(out)


def indent(text, prefix, predicate=None):
    out = []
    for line in text.splitlines(True):
        ok = predicate(line) if predicate else line.strip() != ""
        out.append(prefix + line if ok else line)
    return "".join(out)


class TextWrapper:
    def __init__(self, width=70, **kw):
        self.width = width
        self.kw = kw

    def wrap(self, text):
        return wrap(text, self.width, **self.kw)

    def fill(self, text):
        return fill(text, self.width, **self.kw)
`;var p=String.raw`
import re


def _sorted_items(d):
    try:
        return sorted(d.items())
    except TypeError:
        return sorted(d.items(), key=lambda kv: (type(kv[0]).__name__, repr(kv[0])))


def _sorted_set(s):
    try:
        return sorted(s)
    except TypeError:
        return sorted(s, key=lambda v: (type(v).__name__, repr(v)))


def _safe_repr(obj, sort_dicts, context=None):
    t = type(obj)
    if context is None:
        context = set()
    if t is str:
        return repr(obj)
    if t is dict:
        if not obj:
            return "{}"
        if id(obj) in context:
            return "{...}"
        context.add(id(obj))
        items = _sorted_items(obj) if sort_dicts else obj.items()
        parts = [_safe_repr(k, sort_dicts, context) + ": " + _safe_repr(v, sort_dicts, context) for k, v in items]
        context.discard(id(obj))
        return "{" + ", ".join(parts) + "}"
    if t is list or t is tuple:
        if not obj:
            return "[]" if t is list else "()"
        if id(obj) in context:
            return "[...]" if t is list else "(...)"
        context.add(id(obj))
        parts = [_safe_repr(v, sort_dicts, context) for v in obj]
        context.discard(id(obj))
        if t is list:
            return "[" + ", ".join(parts) + "]"
        return "(" + parts[0] + ",)" if len(parts) == 1 else "(" + ", ".join(parts) + ")"
    return repr(obj)


class PrettyPrinter:
    def __init__(self, indent=1, width=80, depth=None, stream=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
        self._indent_per_level = indent
        self._width = width
        self._depth = depth
        self._stream = stream
        self._compact = compact
        self._sort_dicts = sort_dicts

    def pprint(self, obj):
        text = self.pformat(obj)
        if self._stream is None:
            print(text)
        else:
            self._stream.write(text + chr(10))

    def pformat(self, obj):
        out = []
        self._format(obj, out, 0, 0, set(), 0)
        return "".join(out)

    def isreadable(self, obj):
        return True

    def isrecursive(self, obj):
        return False

    def _repr(self, obj):
        return _safe_repr(obj, self._sort_dicts)

    def _format(self, obj, out, indent, allowance, context, level):
        rep = self._repr(obj)
        max_width = self._width - indent - allowance
        if len(rep) > max_width:
            t = type(obj)
            if t is dict or t is list or t is tuple or t is set or t is frozenset or t is str:
                if id(obj) in context:
                    out.append(rep)
                    return
                context.add(id(obj))
                level += 1
                if t is dict:
                    self._pprint_dict(obj, out, indent, allowance, context, level)
                elif t is list:
                    out.append("[")
                    self._format_items(obj, out, indent, allowance + 1, context, level)
                    out.append("]")
                elif t is tuple:
                    out.append("(")
                    end = ",)" if len(obj) == 1 else ")"
                    self._format_items(obj, out, indent, allowance + len(end), context, level)
                    out.append(end)
                elif t is str:
                    self._pprint_str(obj, out, indent, allowance, context, level)
                else:
                    self._pprint_set(obj, out, indent, allowance, context, level)
                context.discard(id(obj))
                return
        out.append(rep)

    def _pprint_dict(self, obj, out, indent, allowance, context, level):
        out.append("{")
        if self._indent_per_level > 1:
            out.append((self._indent_per_level - 1) * " ")
        if len(obj):
            items = _sorted_items(obj) if self._sort_dicts else list(obj.items())
            indent += self._indent_per_level
            delimnl = "," + chr(10) + " " * indent
            last_index = len(items) - 1
            for i in range(len(items)):
                key, ent = items[i]
                last = i == last_index
                rep = self._repr(key)
                out.append(rep)
                out.append(": ")
                self._format(ent, out, indent + len(rep) + 2, allowance + 1 if last else 1, context, level)
                if not last:
                    out.append(delimnl)
        out.append("}")

    def _pprint_set(self, obj, out, indent, allowance, context, level):
        if not len(obj):
            out.append(repr(obj))
            return
        if type(obj) is set:
            out.append("{")
            end = "}"
        else:
            out.append("frozenset({")
            end = "})"
            indent += len("frozenset") + 1
        self._format_items(_sorted_set(obj), out, indent, allowance + len(end), context, level)
        out.append(end)

    def _format_items(self, items, out, indent, allowance, context, level):
        indent += self._indent_per_level
        if self._indent_per_level > 1:
            out.append((self._indent_per_level - 1) * " ")
        delimnl = "," + chr(10) + " " * indent
        delim = ""
        width = max_width = self._width - indent + 1
        items = list(items)
        n = len(items)
        for k in range(n):
            ent = items[k]
            last = k == n - 1
            if last:
                max_width -= allowance
                width -= allowance
            if self._compact:
                rep = self._repr(ent)
                w = len(rep) + 2
                if width < w:
                    width = max_width
                    if delim:
                        delim = delimnl
                if width >= w:
                    width -= w
                    out.append(delim)
                    delim = ", "
                    out.append(rep)
                    continue
            out.append(delim)
            delim = delimnl
            self._format(ent, out, indent, allowance if last else 1, context, level)

    def _pprint_str(self, obj, out, indent, allowance, context, level):
        if not len(obj):
            out.append(repr(obj))
            return
        chunks = []
        lines = obj.splitlines(True)
        if level == 1:
            indent += 1
            allowance += 1
        max_width1 = max_width = self._width - indent
        rep = ""
        for i in range(len(lines)):
            line = lines[i]
            rep = repr(line)
            if i == len(lines) - 1:
                max_width1 -= allowance
            if len(rep) <= max_width1:
                chunks.append(rep)
            else:
                parts = re.findall(r"\S*\s*", line)
                parts.pop()
                max_width2 = max_width
                current = ""
                for j in range(len(parts)):
                    part = parts[j]
                    candidate = current + part
                    if j == len(parts) - 1 and i == len(lines) - 1:
                        max_width2 -= allowance
                    if len(repr(candidate)) > max_width2:
                        if current:
                            chunks.append(repr(current))
                        current = part
                    else:
                        current = candidate
                if current:
                    chunks.append(repr(current))
        if len(chunks) == 1:
            out.append(rep)
            return
        if level == 1:
            out.append("(")
        for i in range(len(chunks)):
            if i > 0:
                out.append(chr(10) + " " * indent)
            out.append(chunks[i])
        if level == 1:
            out.append(")")


def pformat(obj, indent=1, width=80, depth=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
    return PrettyPrinter(indent=indent, width=width, depth=depth, compact=compact, sort_dicts=sort_dicts).pformat(obj)


def pprint(obj, stream=None, indent=1, width=80, depth=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
    PrettyPrinter(indent=indent, width=width, depth=depth, stream=stream, compact=compact, sort_dicts=sort_dicts).pprint(obj)


def pp(obj, *args, sort_dicts=False, **kw):
    pprint(obj, *args, sort_dicts=sort_dicts, **kw)


def saferepr(obj):
    return _safe_repr(obj, True)


def isreadable(obj):
    return True


def isrecursive(obj):
    return False
`;var T=["forward","fd","back","bk","backward","right","rt","left","lt","goto","setpos","setposition","setx","sety","setheading","seth","home","circle","dot","stamp","clearstamp","clearstamps","speed","pos","position","xcor","ycor","heading","towards","distance","degrees","radians","penup","pu","up","pendown","pd","down","isdown","pensize","width","pen","color","pencolor","fillcolor","filling","begin_fill","end_fill","reset","clear","write","showturtle","st","hideturtle","ht","isvisible","shape","shapesize","turtlesize","resizemode","clone","undo","setundobuffer","undobufferentries","onclick","onrelease","ondrag","begin_poly","end_poly","get_poly","getscreen","teleport","shearfactor","tilt","settiltangle","tiltangle","getturtle","getpen","tracer","delay","xcor","screensize"],S=["bgcolor","bgpic","title","setup","window_width","window_height","tracer","update","delay","exitonclick","mainloop","done","bye","mode","colormode","listen","onkey","onkeypress","onkeyrelease","onscreenclick","ontimer","textinput","numinput","screensize","setworldcoordinates","register_shape","addshape","getshapes","turtles","clearscreen","resetscreen","onclick","onkeyrelease","bye","cv","getcanvas"],I=T.filter(e=>!["getscreen","getturtle","getpen","onclick","tracer","delay","screensize","reset","clear"].includes(e)),z=S.filter(e=>!["turtles","clearscreen","resetscreen","cv","getcanvas","onclick"].includes(e)),m=new Set,h=e=>!m.has(e)&&m.add(e),q=[...I.filter(h).map(e=>`def ${e}(*args, **kw):
    return _turtle().${e}(*args, **kw)
`),...z.filter(h).map(e=>`def ${e}(*args, **kw):
    return Screen().${e}(*args, **kw)
`)].join(`
`),g=String.raw`
import math
import _turtle_host as _host

class TurtleGraphicsError(Exception):
    pass


class Terminator(Exception):
    pass


_COLORS = set("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split())
_SHAPES = ["arrow", "turtle", "circle", "square", "triangle", "classic"]


class Vec2D:
    """A pair of numbers (x, y) with vector arithmetic; behaves like a tuple."""

    def __init__(self, x, y):
        self._v = (x, y)

    def __iter__(self):
        return iter(self._v)

    def __getitem__(self, i):
        return self._v[i]

    def __len__(self):
        return 2

    def __eq__(self, other):
        try:
            return self._v == tuple(other)
        except TypeError:
            return False

    def __hash__(self):
        return hash(self._v)

    def __add__(self, other):
        return Vec2D(self._v[0] + other[0], self._v[1] + other[1])

    def __sub__(self, other):
        return Vec2D(self._v[0] - other[0], self._v[1] - other[1])

    def __mul__(self, other):
        if isinstance(other, Vec2D):
            return self._v[0] * other[0] + self._v[1] * other[1]
        return Vec2D(self._v[0] * other, self._v[1] * other)

    def __rmul__(self, other):
        if isinstance(other, (int, float)):
            return Vec2D(self._v[0] * other, self._v[1] * other)
        return NotImplemented

    def __neg__(self):
        return Vec2D(-self._v[0], -self._v[1])

    def __abs__(self):
        return math.hypot(self._v[0], self._v[1])

    def rotate(self, angle):
        perp = Vec2D(-self._v[1], self._v[0])
        angle = math.radians(angle)
        c, s = math.cos(angle), math.sin(angle)
        return Vec2D(self._v[0] * c + perp[0] * s, self._v[1] * c + perp[1] * s)

    def __repr__(self):
        return "(%.2f,%.2f)" % self._v


def _vec(x, y=None):
    if y is not None:
        return Vec2D(x, y)
    if isinstance(x, Vec2D):
        return x
    if isinstance(x, TNavigator):
        return x._position
    return Vec2D(x[0], x[1])


class TNavigator:
    """Position and heading; the same arithmetic as turtle.TNavigator in CPython."""

    def __init__(self, mode="standard"):
        self._angleOffset = 0
        self._angleOrient = 1
        self._mode = mode
        self.undobuffer = None
        self._fullcircle = 360.0
        self._degreesPerAU = 1.0
        self._setmode(mode)
        self._position = Vec2D(0.0, 0.0)
        self._orient = Vec2D(1.0, 0.0) if mode in ("standard", "world") else Vec2D(0.0, 1.0)

    def _setmode(self, mode=None):
        if mode is None:
            return self._mode
        if mode not in ["standard", "logo", "world"]:
            return
        self._mode = mode
        if mode in ["standard", "world"]:
            self._angleOffset = 0
            self._angleOrient = 1
        else:
            self._angleOffset = self._fullcircle / 4.0
            self._angleOrient = -1

    def _setDegreesPerAU(self, fullcircle):
        self._fullcircle = fullcircle
        self._degreesPerAU = 360 / fullcircle
        if self._mode == "standard":
            self._angleOffset = 0
        else:
            self._angleOffset = fullcircle / 4.0

    def degrees(self, fullcircle=360.0):
        self._setDegreesPerAU(fullcircle)

    def radians(self):
        self._setDegreesPerAU(math.tau)

    def _go(self, distance):
        self._goto(self._position + self._orient * distance)

    def _rotate(self, angle):
        angle *= self._degreesPerAU
        self._orient = self._orient.rotate(angle)

    def _goto(self, end):
        self._position = end

    def forward(self, distance):
        self._go(distance)

    def back(self, distance):
        self._go(-distance)

    def right(self, angle):
        self._rotate(-angle)

    def left(self, angle):
        self._rotate(angle)

    def pos(self):
        return self._position

    def xcor(self):
        return self._position[0]

    def ycor(self):
        return self._position[1]

    def goto(self, x, y=None):
        self._goto(_vec(x, y))

    def home(self):
        self.goto(0, 0)
        self.setheading(0)

    def setx(self, x):
        self._goto(Vec2D(x, self._position[1]))

    def sety(self, y):
        self._goto(Vec2D(self._position[0], y))

    def distance(self, x, y=None):
        return abs(_vec(x, y) - self._position)

    def towards(self, x, y=None):
        x, y = _vec(x, y) - self._position
        result = round(math.degrees(math.atan2(y, x)), 10) % 360.0
        result /= self._degreesPerAU
        return (self._angleOffset + self._angleOrient * result) % self._fullcircle

    def heading(self):
        x, y = self._orient
        result = round(math.degrees(math.atan2(y, x)), 10) % 360.0
        result /= self._degreesPerAU
        return (self._angleOffset + self._angleOrient * result) % self._fullcircle

    def setheading(self, to_angle):
        angle = (to_angle - self.heading()) * self._angleOrient
        full = self._fullcircle
        angle = (angle + full / 2.0) % full - full / 2.0
        self._rotate(angle)

    def circle(self, radius, extent=None, steps=None):
        speed = self.speed()
        if extent is None:
            extent = self._fullcircle
        if steps is None:
            frac = abs(extent) / self._fullcircle
            steps = 1 + int(min(11 + abs(radius) / 6.0, 59.0) * frac)
        w = 1.0 * extent / steps
        w2 = 0.5 * w
        l = 2.0 * radius * math.sin(math.radians(w2) * self._degreesPerAU)
        if radius < 0:
            l, w, w2 = -l, -w, -w2
        self._rotate(w2)
        self._circling = True
        for i in range(steps):
            self._go(l)
            self._rotate(w)
        self._circling = False
        self._rotate(-w2)

    def speed(self, s=0):
        return 0

    fd = forward
    bk = back
    backward = back
    rt = right
    lt = left
    position = pos
    setpos = goto
    setposition = goto
    seth = setheading


def _color(c, mode):
    """A colour argument as text for the host: a name or #rrggbb."""
    if isinstance(c, str):
        if c in _COLORS or c == "":
            return c
        if len(c) == 7 and c[0] == "#":
            try:
                int(c[1:], 16)
                return c
            except ValueError:
                pass
        raise TurtleGraphicsError("bad color string: " + c)
    if isinstance(c, tuple) or isinstance(c, list) or isinstance(c, Vec2D):
        if len(c) != 3:
            raise TurtleGraphicsError("bad color arguments: " + str(tuple(c)))
        r, g, b = c
        out = "#"
        for v in (r, g, b):
            if isinstance(v, bool) or not isinstance(v, (int, float)):
                raise TurtleGraphicsError("bad color sequence: " + str(tuple(c)))
            if v < 0 or v > mode:
                raise TurtleGraphicsError("bad color sequence: " + str(tuple(c)))
            n = int(round(v * 255 / mode)) if mode != 255 else int(v)
            out += "%02x" % n
        return out
    raise TurtleGraphicsError("bad color arguments: " + str(c))


class _ScreenState:
    def __init__(self):
        self.bg = "white"
        self.tracing = 1
        self.delay_ms = 10
        self.colormode = 255
        self.width = 960
        self.height = 810
        self.title = "Python Turtle Graphics"
        self.turtles = []
        self.key_handlers = {}
        self.keyrelease_handlers = {}
        self.click_handler = None
        self.timers = []
        self.listening = False
        self.running = False
        self.exit_on_click = False


_state = _ScreenState()
_next_id = [1]


def _emit(kind, *args):
    """Tell the host and wait as long as it wants (animation)."""
    return _host.cmd(kind, args)


class Turtle(TNavigator):
    def __init__(self, shape="classic", undobuffersize=1000, visible=True):
        TNavigator.__init__(self)
        self._id = _next_id[0]
        _next_id[0] += 1
        self._pencolor = "black"
        self._fillcolor = "black"
        self._pensize = 1
        self._pendown = True
        self._shown = bool(visible)
        self._speed = 3
        self._shape = shape
        self._filling = False
        self._fillpath = None
        self._shapesize = (1.0, 1.0, 1)
        self._resizemode = "noresize"
        self._tilt = 0.0
        self._poly = None
        self._circling = False
        self._stamps = []
        self._screen = None
        _state.turtles.append(self)
        _emit("new", self._id, shape, self._pencolor, self._fillcolor)

    # movement: every step goes through _goto and _rotate
    def _wait_args(self):
        return 0 if (self._speed == 0 or _state.tracing == 0) else self._speed

    def _goto(self, end):
        start = self._position
        self._position = end
        if self._filling and self._fillpath is not None:
            self._fillpath.append((end[0], end[1]))
        if self._poly is not None:
            self._poly.append((end[0], end[1]))
        if self._circling:
            sp = 0 if self._speed == 0 else self._speed
        else:
            sp = self._wait_args()
        _emit("move", self._id, start[0], start[1], end[0], end[1], self._pendown, self._pencolor, self._pensize, sp)

    def _rotate(self, angle):
        before = self.heading()
        TNavigator._rotate(self, angle)
        if not self._circling:
            _emit("turn", self._id, before, self.heading(), self._wait_args())

    def teleport(self, x=None, y=None, fill_gap=False):
        nx = x if x is not None else self._position[0]
        ny = y if y is not None else self._position[1]
        was = self._pendown
        self._pendown = False
        self._goto(Vec2D(nx, ny))
        self._pendown = was

    def speed(self, speed=None):
        names = {"fastest": 0, "fast": 10, "normal": 6, "slow": 3, "slowest": 1}
        if speed is None:
            return self._speed
        if isinstance(speed, str):
            speed = names.get(speed, None)
            if speed is None:
                return
        if speed > 10 or speed < 0.5:
            speed = 0
        self._speed = int(round(speed))
        _emit("speed", self._id, self._speed)

    def penup(self):
        self._pendown = False

    def pendown(self):
        self._pendown = True

    def isdown(self):
        return self._pendown

    def pensize(self, width=None):
        if width is None:
            return self._pensize
        self._pensize = width
        _emit("pen", self._id, self._pencolor, self._fillcolor, self._pensize)

    def pen(self, pen=None, **pendict):
        if pen is None and not pendict:
            return {"shown": self._shown, "pendown": self._pendown, "pencolor": self._pencolor, "fillcolor": self._fillcolor,
                    "pensize": self._pensize, "speed": self._speed, "resizemode": self._resizemode, "stretchfactor": self._shapesize[:2],
                    "outline": self._shapesize[2], "tilt": self._tilt}
        p = {}
        if pen:
            p.update(pen)
        p.update(pendict)
        if "pendown" in p:
            self._pendown = p["pendown"]
        if "pencolor" in p:
            self.pencolor(p["pencolor"])
        if "fillcolor" in p:
            self.fillcolor(p["fillcolor"])
        if "pensize" in p:
            self.pensize(p["pensize"])
        if "speed" in p:
            self.speed(p["speed"])
        if "shown" in p:
            self._shown = p["shown"]
            _emit("visible", self._id, self._shown)

    def _col(self, args):
        if len(args) == 1:
            return _color(args[0], _state.colormode)
        if len(args) == 3:
            return _color(tuple(args), _state.colormode)
        raise TurtleGraphicsError("bad color arguments: " + str(args))

    def pencolor(self, *args):
        if not args:
            return self._pencolor
        self._pencolor = self._col(args)
        _emit("pen", self._id, self._pencolor, self._fillcolor, self._pensize)

    def fillcolor(self, *args):
        if not args:
            return self._fillcolor
        self._fillcolor = self._col(args)
        _emit("pen", self._id, self._pencolor, self._fillcolor, self._pensize)

    def color(self, *args):
        if not args:
            return (self._pencolor, self._fillcolor)
        if len(args) == 2:
            self._pencolor = self._col((args[0],))
            self._fillcolor = self._col((args[1],))
        else:
            self._pencolor = self._fillcolor = self._col(args)
        _emit("pen", self._id, self._pencolor, self._fillcolor, self._pensize)

    def filling(self):
        return self._filling

    def begin_fill(self):
        if not self._filling:
            self._filling = True
            self._fillpath = [(self._position[0], self._position[1])]
            _emit("begin_fill", self._id)

    def end_fill(self):
        if self._filling:
            if len(self._fillpath) > 2:
                _emit("fill", self._id, self._fillpath, self._fillcolor)
            self._filling = False
            self._fillpath = None

    def dot(self, size=None, *color):
        if size is None:
            size = max(self._pensize + 4, 2 * self._pensize)
        c = self._col(color) if color else self._pencolor
        _emit("dot", self._id, self._position[0], self._position[1], size, c)

    def stamp(self):
        _emit("stamp", self._id, self._position[0], self._position[1], self.heading(), self._shape, self._pencolor, self._fillcolor)
        self._stamps.append(len(self._stamps) + 1)
        return len(self._stamps)

    def clearstamp(self, stampid):
        _emit("clearstamp", self._id, stampid)

    def clearstamps(self, n=None):
        _emit("clearstamps", self._id, n)

    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        if align not in ("left", "center", "right"):
            raise TurtleGraphicsError("bad align argument " + str(align))
        _emit("write", self._id, self._position[0], self._position[1], str(arg), align, tuple(font), self._pencolor)

    def showturtle(self):
        self._shown = True
        _emit("visible", self._id, True)

    def hideturtle(self):
        self._shown = False
        _emit("visible", self._id, False)

    def isvisible(self):
        return self._shown

    def shape(self, name=None):
        if name is None:
            return self._shape
        if name not in _SHAPES and name not in _state_shapes:
            raise TurtleGraphicsError("There is no shape named " + name)
        self._shape = name
        _emit("shape", self._id, name)

    def shapesize(self, stretch_wid=None, stretch_len=None, outline=None):
        if stretch_wid is None and stretch_len is None and outline is None:
            return self._shapesize
        w = stretch_wid if stretch_wid is not None else self._shapesize[0]
        l = stretch_len if stretch_len is not None else (stretch_wid if stretch_wid is not None else self._shapesize[1])
        o = outline if outline is not None else self._shapesize[2]
        self._shapesize = (w, l, o)
        _emit("shapesize", self._id, w, l, o)

    turtlesize = shapesize
    pu = penup
    up = penup
    pd = pendown
    down = pendown
    width = pensize
    st = showturtle
    ht = hideturtle

    def resizemode(self, rmode=None):
        if rmode is None:
            return self._resizemode
        self._resizemode = rmode

    def shearfactor(self, shear=None):
        return 0.0

    def tilt(self, angle):
        self._tilt += angle

    def settiltangle(self, angle):
        self._tilt = angle

    def tiltangle(self, angle=None):
        return self._tilt

    def clear(self):
        _emit("clear", self._id)

    def reset(self):
        self._position = Vec2D(0.0, 0.0)
        self._orient = Vec2D(1.0, 0.0) if self._mode in ("standard", "world") else Vec2D(0.0, 1.0)
        self._pencolor = "black"
        self._fillcolor = "black"
        self._pensize = 1
        self._pendown = True
        self._shown = True
        self._speed = 3
        self._filling = False
        self._fillpath = None
        _emit("reset", self._id)

    def clone(self):
        c = Turtle(self._shape)
        c._position = self._position
        c._orient = self._orient
        c._pencolor = self._pencolor
        c._fillcolor = self._fillcolor
        c._pensize = self._pensize
        c._pendown = self._pendown
        c._speed = self._speed
        _emit("pen", c._id, c._pencolor, c._fillcolor, c._pensize)
        _emit("move", c._id, 0.0, 0.0, c._position[0], c._position[1], False, c._pencolor, c._pensize, 0)
        return c

    def undo(self):
        pass

    def setundobuffer(self, size):
        pass

    def undobufferentries(self):
        return 0

    def begin_poly(self):
        self._poly = [(self._position[0], self._position[1])]

    def end_poly(self):
        self._polyfinal = self._poly
        self._poly = None

    def get_poly(self):
        return tuple(getattr(self, "_polyfinal", ()))

    def getscreen(self):
        return Screen()

    def getturtle(self):
        return self

    getpen = getturtle

    def onclick(self, fun, btn=1, add=None):
        _state.click_handler = None if fun is None else (lambda x, y: fun(x, y))

    def onrelease(self, fun, btn=1, add=None):
        pass

    def ondrag(self, fun, btn=1, add=None):
        pass

    def tracer(self, n=None, delay=None):
        return Screen().tracer(n, delay)

    def delay(self, delay=None):
        return Screen().delay(delay)

    def screensize(self, *args):
        return Screen().screensize(*args)

    def __repr__(self):
        return "<turtle.Turtle object>"


_state_shapes = {}
RawTurtle = Turtle
Pen = Turtle
RawPen = Turtle


class Shape:
    def __init__(self, type_, data=None):
        self._type = type_
        self._data = data

    def addcomponent(self, poly, fill, outline=None):
        pass


class Screen:
    _instance = None

    def __new__(cls):
        if Screen._instance is None:
            Screen._instance = object.__new__(cls)
        return Screen._instance

    def bgcolor(self, *args):
        if not args:
            return _state.bg
        _state.bg = _color(args[0] if len(args) == 1 else tuple(args), _state.colormode)
        _emit("bgcolor", _state.bg)

    def bgpic(self, picname=None):
        _emit("bgpic", picname)

    def title(self, titlestring):
        _state.title = titlestring
        _emit("title", titlestring)

    def setup(self, width=0.5, height=0.75, startx=None, starty=None):
        if isinstance(width, float) and width <= 1:
            width = int(960 * width)
        if isinstance(height, float) and height <= 1:
            height = int(810 * height)
        _state.width = width
        _state.height = height
        _emit("setup", width, height)

    def screensize(self, canvwidth=None, canvheight=None, bg=None):
        if canvwidth is None:
            return (_state.width, _state.height)
        _emit("setup", canvwidth, canvheight)

    def window_width(self):
        return _state.width

    def window_height(self):
        return _state.height

    def tracer(self, n=None, delay=None):
        if n is None:
            return _state.tracing
        _state.tracing = n
        if delay is not None:
            _state.delay_ms = delay
        _emit("tracer", n, _state.delay_ms)

    def delay(self, delay=None):
        if delay is None:
            return _state.delay_ms
        _state.delay_ms = delay

    def update(self):
        _emit("update")

    def mode(self, mode=None):
        if mode is None:
            return "standard"
        _emit("mode", mode)

    def colormode(self, cmode=None):
        if cmode is None:
            return _state.colormode
        if cmode not in (1, 1.0, 255):
            raise TurtleGraphicsError("colormode must be 1.0 or 255")
        _state.colormode = int(cmode) if cmode == 255 else 1

    def register_shape(self, name, shape=None):
        _state_shapes[name] = shape

    addshape = register_shape

    def getshapes(self):
        return sorted(_SHAPES + list(_state_shapes))

    def turtles(self):
        return list(_state.turtles)

    def clearscreen(self):
        _emit("clearscreen")

    clear = clearscreen

    def resetscreen(self):
        for t in _state.turtles:
            t.reset()

    reset = resetscreen

    def listen(self, xdummy=None, ydummy=None):
        _state.listening = True

    def onkey(self, fun, key):
        if fun is None:
            _state.keyrelease_handlers.pop(key, None)
        else:
            _state.keyrelease_handlers[key] = fun

    onkeyrelease = onkey

    def onkeypress(self, fun, key=None):
        k = "" if key is None else key
        if fun is None:
            _state.key_handlers.pop(k, None)
        else:
            _state.key_handlers[k] = fun

    def onscreenclick(self, fun, btn=1, add=None):
        _state.click_handler = fun

    onclick = onscreenclick

    def ontimer(self, fun, t=0):
        _state.timers.append((t, fun))

    def textinput(self, title, prompt):
        return _host.ask("text", title, prompt)

    def numinput(self, title, prompt, default=None, minval=None, maxval=None):
        v = _host.ask("num", title, prompt)
        if v is None:
            return None
        try:
            v = float(v)
        except ValueError:
            return None
        if (minval is not None and v < minval) or (maxval is not None and v > maxval):
            return None
        return v

    def mainloop(self):
        """Wait for events (keys, clicks, timers) until the host ends the program."""
        _state.running = True
        timers = _state.timers
        _state.timers = []
        for t, fun in timers:
            _host.timer(t, fun)
        while True:
            ev = _host.next_event()
            if ev is None:
                break
            kind = ev[0]
            if kind == "key":
                f = _state.key_handlers.get(ev[1]) or _state.key_handlers.get("")
                if f is not None:
                    f()
            elif kind == "keyrelease":
                f = _state.keyrelease_handlers.get(ev[1])
                if f is not None:
                    f()
            elif kind == "click" and _state.exit_on_click:
                break
            elif kind == "click" and _state.click_handler is not None:
                _state.click_handler(ev[1], ev[2])
            elif kind == "timer":
                ev[1]()
                for t, fun in _state.timers:
                    _host.timer(t, fun)
                _state.timers = []
        _state.running = False

    done = mainloop

    def exitonclick(self):
        _state.click_handler = None
        _state.exit_on_click = True
        self.mainloop()

    def bye(self):
        _emit("bye")

    def setworldcoordinates(self, llx, lly, urx, ury):
        _emit("world", llx, lly, urx, ury)

    def cv(self):
        return None

    getcanvas = cv


_default_turtle = []


def _turtle():
    if not _default_turtle:
        _default_turtle.append(Turtle())
    return _default_turtle[0]


def getscreen():
    return Screen()


def getturtle():
    return _turtle()


getpen = getturtle


def reset():
    _turtle().reset()


def clear():
    _turtle().clear()


def tracer(n=None, delay=None):
    return Screen().tracer(n, delay)


def delay(d=None):
    return Screen().delay(d)


def screensize(*args):
    return Screen().screensize(*args)


def onclick(fun, btn=1, add=None):
    _turtle().onclick(fun, btn, add)


def turtles():
    return Screen().turtles()


def clearscreen():
    Screen().clearscreen()


def resetscreen():
    Screen().resetscreen()


${q}

class ScrolledCanvas:
    pass
`;var y=String.raw`
import _fs


class UnsupportedOperation(OSError, ValueError):
    pass


class TextFile:
    def __init__(self, path, mode, encoding=None):
        self.name = path
        self.mode = mode
        self.encoding = encoding or "UTF-8"
        self.closed = False
        plus = "+" in mode
        kind = mode.replace("+", "").replace("t", "")
        if kind not in ("r", "w", "a", "x"):
            raise ValueError("invalid mode: " + repr(mode))
        self._read = kind == "r" or plus
        self._write = kind != "r" or plus
        self._append = kind == "a"
        if kind == "r":
            self._buf = _fs.read(path).replace(chr(13) + chr(10), chr(10))
        elif kind == "w":
            self._buf = ""
            _fs.write(path, "")
        elif kind == "x":
            if _fs.exists(path):
                raise FileExistsError("[Errno 17] File exists: " + repr(path))
            self._buf = ""
            _fs.write(path, "")
        else:
            self._buf = _fs.read(path) if _fs.isfile(path) else ""
            if not _fs.isfile(path):
                _fs.write(path, "")
        self._pos = len(self._buf) if kind == "a" else 0

    def _check(self):
        if self.closed:
            raise ValueError("I/O operation on closed file.")

    def read(self, size=-1):
        self._check()
        if not self._read:
            raise UnsupportedOperation("not readable")
        if size is None or size < 0:
            out = self._buf[self._pos:]
        else:
            out = self._buf[self._pos:self._pos + size]
        self._pos += len(out)
        return out

    def readline(self, size=-1):
        self._check()
        if not self._read:
            raise UnsupportedOperation("not readable")
        i = self._buf.find(chr(10), self._pos)
        end = len(self._buf) if i < 0 else i + 1
        if size is not None and size >= 0:
            end = min(end, self._pos + size)
        out = self._buf[self._pos:end]
        self._pos = end
        return out

    def readlines(self, hint=-1):
        out = []
        while True:
            line = self.readline()
            if line == "":
                return out
            out.append(line)

    def __iter__(self):
        self._check()
        return self

    def __next__(self):
        line = self.readline()
        if line == "":
            raise StopIteration
        return line

    def write(self, text):
        self._check()
        if not self._write:
            raise UnsupportedOperation("not writable")
        if not isinstance(text, str):
            raise TypeError("write() argument must be str, not " + type(text).__name__)
        if self._append:
            self._pos = len(self._buf)
        self._buf = self._buf[:self._pos] + text + self._buf[self._pos + len(text):]
        self._pos += len(text)
        _fs.write(self.name, self._buf)
        return len(text)

    def writelines(self, lines):
        for line in lines:
            self.write(line)

    def seek(self, offset, whence=0):
        self._check()
        if whence == 0:
            self._pos = offset
        elif whence == 1:
            self._pos += offset
        else:
            self._pos = len(self._buf) + offset
        if self._pos < 0:
            raise ValueError("negative seek value " + str(self._pos))
        return self._pos

    def tell(self):
        self._check()
        return self._pos

    def truncate(self, size=None):
        self._check()
        if not self._write:
            raise UnsupportedOperation("File not open for writing")
        if size is None:
            size = self._pos
        self._buf = self._buf[:size]
        _fs.write(self.name, self._buf)
        return size

    def flush(self):
        self._check()

    def readable(self):
        return self._read

    def writable(self):
        return self._write

    def seekable(self):
        return True

    def close(self):
        self.closed = True

    def __enter__(self):
        self._check()
        return self

    def __exit__(self, exc_type, exc, tb):
        self.close()
        return False

    def __repr__(self):
        return "<_io.TextIOWrapper name=" + repr(self.name) + " mode=" + repr(self.mode) + " encoding='UTF-8'>"


def open(file, mode="r", buffering=-1, encoding=None, errors=None, newline=None, closefd=True, opener=None):
    if not isinstance(file, str):
        raise TypeError("expected str, bytes or os.PathLike object, not " + type(file).__name__)
    if "b" in mode:
        raise ValueError("binary files are not supported here, use text mode")
    return TextFile(file, mode, encoding)
`;var b=String.raw`
import _fs
import posixpath as path

sep = "/"
linesep = chr(10)
name = "posix"
curdir = "."
pardir = ".."
environ = {}


def getcwd():
    return "/"


def listdir(p="."):
    return _fs.listdir(p)


def remove(p):
    _fs.remove(p)


unlink = remove


def mkdir(p, mode=511):
    _fs.mkdir(p, False)


def makedirs(p, mode=511, exist_ok=False):
    if _fs.isdir(p):
        if exist_ok:
            return
        raise FileExistsError("[Errno 17] File exists: " + repr(p))
    _fs.mkdir(p, True)


def rmdir(p):
    _fs.rmdir(p)


def rename(a, b):
    _fs.rename(a, b)


def getenv(key, default=None):
    return environ.get(key, default)


def walk(top):
    names = listdir(top)
    dirs = [n for n in names if path.isdir(path.join(top, n))]
    files = [n for n in names if not path.isdir(path.join(top, n))]
    yield top, dirs, files
    for d in dirs:
        for item in walk(path.join(top, d)):
            yield item
`;var k=String.raw`
import _fs

sep = "/"
curdir = "."
pardir = ".."


def exists(p):
    return _fs.exists(p)


def isfile(p):
    return _fs.isfile(p)


def isdir(p):
    return _fs.isdir(p)


def join(a, *parts):
    out = a
    for p in parts:
        if p.startswith("/"):
            out = p
        elif out == "" or out.endswith("/"):
            out += p
        else:
            out += "/" + p
    return out


def split(p):
    i = p.rfind("/") + 1
    head, tail = p[:i], p[i:]
    if head and head != "/" * len(head):
        head = head.rstrip("/")
    return (head, tail)


def basename(p):
    return p[p.rfind("/") + 1:]


def dirname(p):
    return split(p)[0]


def splitext(p):
    sep_i = p.rfind("/")
    dot = p.rfind(".")
    if dot > sep_i:
        k = sep_i + 1
        while k < dot and p[k] == ".":
            k += 1
        if k < dot:
            return (p[:dot], p[dot:])
    return (p, "")


def normpath(p):
    if p == "":
        return "."
    absolute = p.startswith("/")
    out = []
    for part in p.split("/"):
        if part == "" or part == ".":
            continue
        if part == ".." and out and out[-1] != "..":
            out.pop()
        elif part == ".." and absolute:
            continue
        else:
            out.append(part)
    s = "/".join(out)
    if absolute:
        return "/" + s
    return s or "."


def abspath(p):
    return normpath(p if p.startswith("/") else "/" + p)


def isabs(p):
    return p.startswith("/")


def getsize(p):
    return len(_fs.read(p))
`;var w=String.raw`
import _http
import json as _json


class RequestException(IOError):
    def __init__(self, *args, **kwargs):
        self.response = kwargs.pop("response", None)
        self.request = kwargs.pop("request", None)
        IOError.__init__(self, *args)


class ConnectionError(RequestException):
    pass


class Timeout(RequestException):
    pass


class ConnectTimeout(ConnectionError, Timeout):
    pass


class ReadTimeout(Timeout):
    pass


class HTTPError(RequestException):
    pass


class InvalidURL(RequestException, ValueError):
    pass


class MissingSchema(RequestException, ValueError):
    pass


class JSONDecodeError(RequestException, _json.JSONDecodeError):
    def __init__(self, msg, doc, pos):
        _json.JSONDecodeError.__init__(self, msg, doc, pos)


class _Exceptions:
    RequestException = RequestException
    ConnectionError = ConnectionError
    Timeout = Timeout
    ConnectTimeout = ConnectTimeout
    ReadTimeout = ReadTimeout
    HTTPError = HTTPError
    InvalidURL = InvalidURL
    MissingSchema = MissingSchema
    JSONDecodeError = JSONDecodeError


exceptions = _Exceptions


class _Codes:
    ok = 200
    created = 201
    accepted = 202
    no_content = 204
    moved_permanently = 301
    found = 302
    not_modified = 304
    bad_request = 400
    unauthorized = 401
    forbidden = 403
    not_found = 404
    too_many_requests = 429
    internal_server_error = 500
    bad_gateway = 502
    service_unavailable = 503


codes = _Codes


def _quote(s, safe=""):
    out = []
    for ch in str(s):
        if ch.isalnum() and ord(ch) < 128 or ch in "-._~" or ch in safe:
            out.append(ch)
        else:
            for b in _utf8(ch):
                out.append("%" + "0123456789ABCDEF"[b // 16] + "0123456789ABCDEF"[b % 16])
    return "".join(out)


def _utf8(ch):
    c = ord(ch)
    if c < 0x80:
        return [c]
    if c < 0x800:
        return [0xC0 | (c >> 6), 0x80 | (c & 0x3F)]
    if c < 0x10000:
        return [0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)]
    return [0xF0 | (c >> 18), 0x80 | ((c >> 12) & 0x3F), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)]


def _urlencode(data):
    items = data.items() if isinstance(data, dict) else data
    parts = []
    for k, v in items:
        if isinstance(v, (list, tuple)):
            for x in v:
                parts.append(_quote(k) + "=" + _quote(x))
        else:
            parts.append(_quote(k) + "=" + _quote(v))
    return "&".join(parts)


class Response:
    def __init__(self, status, reason, headers, text, url):
        self.status_code = status
        self.reason = reason
        self.headers = headers
        self.text = text
        self.url = url
        self.encoding = "utf-8"
        self.history = []

    @property
    def ok(self):
        return self.status_code < 400

    @property
    def content(self):
        raise NotImplementedError("binary content is not available here, use .text")

    def json(self, **kw):
        try:
            return _json.loads(self.text, **kw)
        except _json.JSONDecodeError as e:
            raise JSONDecodeError(e.msg, e.doc, e.pos)

    def raise_for_status(self):
        if 400 <= self.status_code < 500:
            raise HTTPError(str(self.status_code) + " Client Error: " + self.reason + " for url: " + self.url, response=self)
        if 500 <= self.status_code < 600:
            raise HTTPError(str(self.status_code) + " Server Error: " + self.reason + " for url: " + self.url, response=self)

    def iter_lines(self):
        return iter(self.text.splitlines())

    def __bool__(self):
        return self.ok

    def __repr__(self):
        return "<Response [" + str(self.status_code) + "]>"


def request(method, url, params=None, data=None, headers=None, json=None, timeout=None, auth=None, allow_redirects=True, **kw):
    if not isinstance(url, str):
        raise InvalidURL("Invalid URL " + repr(url))
    if not (url.startswith("http://") or url.startswith("https://")):
        raise MissingSchema("Invalid URL " + repr(url) + ": No scheme supplied. Perhaps you meant https://" + url + "?")
    h = {}
    if headers:
        h.update(headers)
    if params:
        url += ("&" if "?" in url else "?") + _urlencode(params)
    body = None
    if json is not None:
        body = _json.dumps(json)
        h.setdefault("Content-Type", "application/json")
    elif data is not None:
        if isinstance(data, (dict, list, tuple)):
            body = _urlencode(data)
            h.setdefault("Content-Type", "application/x-www-form-urlencoded")
        else:
            body = str(data)
    if auth is not None:
        h["Authorization"] = "Basic " + _b64(auth[0] + ":" + auth[1])
    r = _http.request(method.upper(), url, h, body, timeout)
    if r[0] == "error":
        kind = r[1]
        if kind == "cors":
            raise ConnectionError("The browser blocked the answer of " + url + ". Web pages may only read answers from servers that allow it (CORS), and this server does not. Use a source that allows access from web pages, or run the program on your own computer.")
        if kind == "timeout":
            raise Timeout("The request to " + url + " took longer than " + str(timeout) + " seconds.")
        if kind == "blocked":
            raise ConnectionError("Requests to " + url + " are not allowed here.")
        raise ConnectionError("Could not reach " + url + ". " + r[2])
    return Response(r[1], r[2], r[3], r[4], r[5] or url)


def _b64(s):
    table = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    data = []
    for ch in s:
        data.extend(_utf8(ch))
    out = []
    for i in range(0, len(data), 3):
        chunk = data[i:i + 3]
        n = (chunk[0] << 16) | ((chunk[1] if len(chunk) > 1 else 0) << 8) | (chunk[2] if len(chunk) > 2 else 0)
        out.append(table[(n >> 18) & 63] + table[(n >> 12) & 63] + (table[(n >> 6) & 63] if len(chunk) > 1 else "=") + (table[n & 63] if len(chunk) > 2 else "="))
    return "".join(out)


def get(url, params=None, **kw):
    return request("GET", url, params=params, **kw)


def post(url, data=None, json=None, **kw):
    return request("POST", url, data=data, json=json, **kw)


def put(url, data=None, **kw):
    return request("PUT", url, data=data, **kw)


def patch(url, data=None, **kw):
    return request("PATCH", url, data=data, **kw)


def delete(url, **kw):
    return request("DELETE", url, **kw)


def head(url, **kw):
    return request("HEAD", url, **kw)


class Session:
    def __init__(self):
        self.headers = {}
        self.params = {}

    def request(self, method, url, **kw):
        h = dict(self.headers)
        h.update(kw.pop("headers", None) or {})
        p = dict(self.params)
        p.update(kw.pop("params", None) or {})
        return request(method, url, params=p, headers=h, **kw)

    def get(self, url, **kw):
        return self.request("GET", url, **kw)

    def post(self, url, **kw):
        return self.request("POST", url, **kw)

    def close(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False
`;var N=String.raw`
import collections as _collections
from types import GenericAlias as _GenericAlias

TYPE_CHECKING = False
_NoneType = type(None)


class _OrMixin:
    # List[int] | None, T | None … make a typing.Union, as in CPython
    def __or__(self, other):
        return Union[self, other]

    def __ror__(self, other):
        return Union[other, self]


def _type_repr(obj):
    if isinstance(obj, type):
        r = repr(obj)
        return r[8:-2]
    if type(obj).__name__ == "function":
        return obj.__name__
    if isinstance(obj, list):
        return "[" + ", ".join([_type_repr(a) for a in obj]) + "]"
    return repr(obj)


class _EllipsisHint:
    # Natter's ... is None, so Callable[..., int] and Tuple[int, ...] arrive with None in that place
    def __repr__(self):
        return "..."


_ELLIPSIS = _EllipsisHint()


class ForwardRef(_OrMixin):
    def __init__(self, arg):
        if not isinstance(arg, str):
            raise TypeError("Forward reference must be a string -- got " + repr(arg))
        self.__forward_arg__ = arg

    def __repr__(self):
        return "ForwardRef(" + repr(self.__forward_arg__) + ")"

    def __eq__(self, other):
        return isinstance(other, ForwardRef) and self.__forward_arg__ == other.__forward_arg__

    def __hash__(self):
        return hash(self.__forward_arg__)


def _hint(arg):
    if arg is None:
        return _NoneType
    if isinstance(arg, str):
        return ForwardRef(arg)
    return arg


def _as_tuple(params):
    if isinstance(params, tuple):
        return params
    return (params,)


def _has_typevar(args):
    for a in args:
        if isinstance(a, TypeVar):
            return True
        if isinstance(a, _Alias) and _has_typevar(a.__args__):
            return True
        if isinstance(a, list) and _has_typevar(a):
            return True
    return False


def _subst(a, table):
    if isinstance(a, TypeVar):
        return table.get(a, a)
    if isinstance(a, list):
        return [_subst(x, table) for x in a]
    if isinstance(a, _Alias) and _has_typevar(a.__args__):
        return a._with([_subst(x, table) for x in a.__args__])
    return a


def _typevars(args):
    out = []
    for a in args:
        if isinstance(a, TypeVar):
            if a not in out:
                out.append(a)
        elif isinstance(a, _Alias):
            for t in _typevars(a.__args__):
                if t not in out:
                    out.append(t)
        elif isinstance(a, list):
            for t in _typevars(a):
                if t not in out:
                    out.append(t)
    return out


# ------------------------------------------------------------------ checks for isinstance() (collections.abc)

_ITERATORS = ("iterator", "generator", "map", "filter", "zip", "enumerate", "reversed")
_COLLECTIONS = ("list", "tuple", "dict", "set", "frozenset", "str", "range", "dict_keys", "dict_values", "dict_items")


def _methods(cls, names):
    for n in names:
        if not hasattr(cls, n):
            return False
    return True


def _builtin(t):
    return repr(t).startswith("<class '") and not repr(t).startswith("<class '__main__.")


def _abc(builtins, methods):
    def check(cls):
        if _builtin(cls):
            return cls.__name__ in builtins
        return bool(methods) and _methods(cls, methods)
    return check


def _hashable(cls):
    return cls.__name__ not in ("list", "dict", "set", "dict_keys", "dict_values", "dict_items") or not _builtin(cls)


_CHECKS = {
    "Iterable": _abc(_COLLECTIONS + _ITERATORS, ("__iter__",)),
    "Iterator": _abc(_ITERATORS, ("__iter__", "__next__")),
    "Generator": _abc(("generator",), ("__iter__", "__next__", "send", "throw")),
    "Sized": _abc(_COLLECTIONS, ("__len__",)),
    "Container": _abc(_COLLECTIONS, ("__contains__",)),
    "Collection": _abc(_COLLECTIONS, ("__len__", "__iter__", "__contains__")),
    "Reversible": _abc(("list", "tuple", "dict", "str", "range", "dict_keys", "dict_values", "dict_items"), ("__reversed__", "__iter__")),
    "Sequence": _abc(("list", "tuple", "str", "range"), ()),
    "MutableSequence": _abc(("list",), ()),
    "Mapping": _abc(("dict",), ()),
    "MutableMapping": _abc(("dict",), ()),
    "AbstractSet": _abc(("set", "frozenset", "dict_keys", "dict_items"), ()),
    "MutableSet": _abc(("set",), ()),
    "Hashable": _hashable,
}

_ABSTRACT = {
    "Callable": "'__call__'",
    "Iterable": "'__iter__'",
    "Iterator": "'__next__'",
    "Generator": "'send', 'throw'",
    "Sequence": "'__getitem__', '__len__'",
    "MutableSequence": "'__delitem__', '__getitem__', '__len__', '__setitem__', 'insert'",
    "Mapping": "'__getitem__', '__iter__', '__len__'",
    "MutableMapping": "'__delitem__', '__getitem__', '__iter__', '__len__', '__setitem__'",
    "Collection": "'__contains__', '__iter__', '__len__'",
    "Hashable": "'__hash__'",
    "Sized": "'__len__'",
    "Reversible": "'__iter__', '__reversed__'",
    "Container": "'__contains__'",
    "AbstractSet": "'__contains__', '__iter__', '__len__'",
    "MutableSet": "'__contains__', '__iter__', '__len__', 'add', 'discard'",
}
_ABC_NAMES = {"AbstractSet": "Set"}


# ------------------------------------------------------------------ the special forms and aliases

class _Alias(_OrMixin):
    # List, Dict, Iterable …: bare (args None) or subscripted (List[int])
    def __init__(self, name, origin, args=None, nparams=-1, inst=None, check=None):
        self._name = name
        self.__origin__ = origin
        self._args = args
        self._nparams = nparams
        self._inst = inst
        self._check = check
        self.__args__ = () if args is None else tuple(args)

    def _with(self, args):
        return _Alias(self._name, self.__origin__, args, self._nparams, self._inst, self._check)

    def __getitem__(self, params):
        if self._args is not None:
            vars = _typevars(self.__args__)
            if not vars:
                raise TypeError(repr(self) + " is not a generic class")
            params = _as_tuple(params)
            if len(params) != len(vars):
                raise TypeError("Too " + ("many" if len(params) > len(vars) else "few") + " arguments for " + repr(self) + "; actual " + str(len(params)) + ", expected " + str(len(vars)))
            table = {}
            for i in range(len(vars)):
                table[vars[i]] = _hint(params[i])
            return self._with([_subst(a, table) for a in self.__args__])
        if self._name == "Callable":
            if not isinstance(params, tuple) or len(params) != 2:
                raise TypeError("Callable must be used as Callable[[arg, ...], result].")
            args, result = params
            if args is None:
                return _Alias(self._name, self.__origin__, [_ELLIPSIS, _hint(result)], -1, self._inst, self._check)
            if not isinstance(args, list):
                raise TypeError("Callable[args, result]: args must be a list. Got " + _type_repr(args))
            return _Alias(self._name, self.__origin__, [[_hint(a) for a in args], _hint(result)], -1, self._inst, self._check)
        if self._name == "Tuple" and params == ():
            return self._with([()])
        params = _as_tuple(params)
        if self._name == "Tuple" and len(params) == 2 and params[1] is None:
            return self._with([_hint(params[0]), _ELLIPSIS])
        if self._nparams >= 0 and len(params) != self._nparams:
            raise TypeError("Too " + ("many" if len(params) > self._nparams else "few") + " arguments for " + repr(self) + "; actual " + str(len(params)) + ", expected " + str(self._nparams))
        return self._with([_hint(a) for a in params])

    @property
    def __parameters__(self):
        return tuple(_typevars(self.__args__))

    def __repr__(self):
        if self._args is None:
            return "typing." + self._name
        if self._name == "Callable":
            return "typing.Callable[" + _type_repr(self._args[0]) + ", " + _type_repr(self._args[1]) + "]"
        if self._name == "Tuple" and self._args == [()]:
            return "typing.Tuple[()]"
        return "typing." + self._name + "[" + ", ".join([_type_repr(a) for a in self._args]) + "]"

    def __eq__(self, other):
        if not isinstance(other, _Alias):
            return NotImplemented
        return self._name == other._name and self.__args__ == other.__args__

    def __hash__(self):
        return hash((self._name, self.__args__))

    def __call__(self, *args, **kwargs):
        if self._inst is not None:
            return self._inst(*args, **kwargs)
        if self._name in _ABSTRACT:
            plural = "s" if "," in _ABSTRACT[self._name] else ""
            raise TypeError("Can't instantiate abstract class " + _ABC_NAMES.get(self._name, self._name) + " without an implementation for abstract method" + plural + " " + _ABSTRACT[self._name])
        raise TypeError("Type " + self._name + " cannot be instantiated; use " + self.__origin__.__name__ + "() instead")

    def _test(self, cls):
        if self._check is not None:
            return self._check(cls)
        return issubclass(cls, self.__origin__)

    def __instancecheck__(self, obj):
        if self._args is not None:
            raise TypeError("Subscripted generics cannot be used with class and instance checks")
        if self._name == "Callable":
            return callable(obj)
        if self._name == "Hashable":
            try:
                hash(obj)
                return True
            except TypeError:
                return False
        return isinstance(obj, self.__origin__) if self._check is None else self._test(type(obj))

    def __subclasscheck__(self, cls):
        if self._args is not None:
            raise TypeError("Subscripted generics cannot be used with class and instance checks")
        if not isinstance(cls, type):
            raise TypeError("issubclass() arg 1 must be a class")
        return self._test(cls)


class _UnionAlias(_OrMixin):
    def __init__(self, args):
        self.__args__ = args
        self.__origin__ = Union

    def __repr__(self):
        a = self.__args__
        if len(a) == 2 and _NoneType in a:
            other = a[0] if a[1] is _NoneType else a[1]
            return "typing.Optional[" + _type_repr(other) + "]"
        return "typing.Union[" + ", ".join([_type_repr(x) for x in a]) + "]"

    def __eq__(self, other):
        if not isinstance(other, _UnionAlias) and type(other).__name__ != "UnionType":
            return NotImplemented
        return set(self.__args__) == set(other.__args__)

    def __hash__(self):
        return hash(frozenset(self.__args__))

    def __getitem__(self, params):
        vars = _typevars(self.__args__)
        if not vars:
            raise TypeError(repr(self) + " is not a generic class")
        params = _as_tuple(params)
        table = {}
        for i in range(len(vars)):
            table[vars[i]] = _hint(params[i])
        return Union[tuple([_subst(a, table) for a in self.__args__])]

    def __call__(self, *args, **kwargs):
        raise TypeError("Cannot instantiate typing.Union")

    def __instancecheck__(self, obj):
        for a in self.__args__:
            if isinstance(a, _Alias) and a._args is not None or not isinstance(a, (type, _Alias, _UnionAlias)):
                raise TypeError("Subscripted generics cannot be used with class and instance checks")
        for a in self.__args__:
            if isinstance(obj, a):
                return True
        return False

    def __subclasscheck__(self, cls):
        for a in self.__args__:
            if issubclass(cls, a):
                return True
        return False


class _SpecialForm(_OrMixin):
    # Any, Union, Optional, Literal, ClassVar …
    def __init__(self, name, getitem=None):
        self._name = name
        self._getitem = getitem

    def __repr__(self):
        return "typing." + self._name

    def __getitem__(self, params):
        if self._getitem is None:
            raise TypeError(repr(self) + " is not subscriptable")
        return self._getitem(self, params)

    def __call__(self, *args, **kwargs):
        if self._name == "Any":
            raise TypeError("Any cannot be instantiated")
        raise TypeError("Cannot instantiate typing." + self._name)

    def __instancecheck__(self, obj):
        raise TypeError("typing." + self._name + " cannot be used with isinstance()")

    def __subclasscheck__(self, cls):
        if self._name == "Any":
            return False
        raise TypeError("typing." + self._name + " cannot be used with issubclass()")


class _Generic(_OrMixin):
    # Literal['a', 1], ClassVar[int], Annotated[int, 'x'] …: printed with repr() of the arguments
    def __init__(self, name, args, text):
        self._name = name
        self.__args__ = args
        self._text = text

    def __repr__(self):
        return "typing." + self._name + "[" + self._text + "]"

    def __eq__(self, other):
        if not isinstance(other, _Generic):
            return NotImplemented
        return self._name == other._name and self.__args__ == other.__args__

    def __hash__(self):
        return hash((self._name, self.__args__))

    def __call__(self, *args, **kwargs):
        raise TypeError("Cannot instantiate typing." + self._name)

    def __instancecheck__(self, obj):
        raise TypeError("Subscripted generics cannot be used with class and instance checks")


def _union(form, params):
    if params == ():
        raise TypeError("Cannot take a Union of no types.")
    args = []
    for p in _as_tuple(params):
        p = _hint(p)
        if isinstance(p, _UnionAlias) or type(p).__name__ == "UnionType":
            more = p.__args__
        else:
            more = (p,)
        for a in more:
            if a not in args:
                args.append(a)
    if len(args) == 1:
        return args[0]
    return _UnionAlias(tuple(args))


def _optional(form, params):
    if isinstance(params, tuple):
        raise TypeError("typing.Optional requires a single type. Got " + repr(params) + ".")
    return _union(form, (params, None))


def _literal(form, params):
    args = _as_tuple(params)
    return _Generic("Literal", args, ", ".join([repr(a) for a in args]))


def _one(form, params):
    if isinstance(params, tuple):
        raise TypeError(repr(form) + " accepts only single type.")
    p = _hint(params)
    return _Generic(form._name, (p,), _type_repr(p))


def _annotated(form, params):
    if not isinstance(params, tuple) or len(params) < 2:
        raise TypeError("Annotated[...] should be used with at least two arguments (a type and an annotation).")
    t = _hint(params[0])
    return _Generic("Annotated", params, _type_repr(t) + ", " + ", ".join([repr(a) for a in params[1:]]))


Any = _SpecialForm("Any")
NoReturn = _SpecialForm("NoReturn")
Never = _SpecialForm("Never")
Self = _SpecialForm("Self")
LiteralString = _SpecialForm("LiteralString")
TypeAlias = _SpecialForm("TypeAlias")
Union = _SpecialForm("Union", _union)
Optional = _SpecialForm("Optional", _optional)
Literal = _SpecialForm("Literal", _literal)
ClassVar = _SpecialForm("ClassVar", _one)
Final = _SpecialForm("Final", _one)
Annotated = _SpecialForm("Annotated", _annotated)
Required = _SpecialForm("Required", _one)
NotRequired = _SpecialForm("NotRequired", _one)
ReadOnly = _SpecialForm("ReadOnly", _one)

List = _Alias("List", list, nparams=1)
Dict = _Alias("Dict", dict, nparams=2)
Set = _Alias("Set", set, nparams=1)
FrozenSet = _Alias("FrozenSet", frozenset, nparams=1)
Tuple = _Alias("Tuple", tuple)
Type = _Alias("Type", type, nparams=1)
Callable = _Alias("Callable", None, check=callable)
Deque = _Alias("Deque", _collections.deque, nparams=1, inst=_collections.deque)
DefaultDict = _Alias("DefaultDict", _collections.defaultdict, nparams=2, inst=_collections.defaultdict)
OrderedDict = _Alias("OrderedDict", _collections.OrderedDict, nparams=2, inst=_collections.OrderedDict)
Counter = _Alias("Counter", _collections.Counter, nparams=1, inst=_collections.Counter)
ChainMap = _Alias("ChainMap", None, nparams=2)
Text = str

Iterable = _Alias("Iterable", None, nparams=1, check=_CHECKS["Iterable"])
Iterator = _Alias("Iterator", None, nparams=1, check=_CHECKS["Iterator"])
Sized = _Alias("Sized", None, nparams=0, check=_CHECKS["Sized"])
Container = _Alias("Container", None, nparams=1, check=_CHECKS["Container"])
Collection = _Alias("Collection", None, nparams=1, check=_CHECKS["Collection"])
Reversible = _Alias("Reversible", None, nparams=1, check=_CHECKS["Reversible"])
Sequence = _Alias("Sequence", None, nparams=1, check=_CHECKS["Sequence"])
MutableSequence = _Alias("MutableSequence", None, nparams=1, check=_CHECKS["MutableSequence"])
Mapping = _Alias("Mapping", None, nparams=2, check=_CHECKS["Mapping"])
MutableMapping = _Alias("MutableMapping", None, nparams=2, check=_CHECKS["MutableMapping"])
AbstractSet = _Alias("AbstractSet", None, nparams=1, check=_CHECKS["AbstractSet"])
MutableSet = _Alias("MutableSet", None, nparams=1, check=_CHECKS["MutableSet"])
Hashable = _Alias("Hashable", None, nparams=0, check=_CHECKS["Hashable"])
Generator = _Alias("Generator", None, nparams=3, check=_CHECKS["Generator"])


class TypeVar(_OrMixin):
    def __init__(self, name, *constraints, bound=None, covariant=False, contravariant=False):
        if len(constraints) == 1:
            raise TypeError("A single constraint is not allowed")
        self.__name__ = name
        self.__constraints__ = tuple(constraints)
        self.__bound__ = _hint(bound) if bound is not None else None
        self.__covariant__ = covariant
        self.__contravariant__ = contravariant

    def __repr__(self):
        if self.__covariant__:
            return "+" + self.__name__
        if self.__contravariant__:
            return "-" + self.__name__
        return "~" + self.__name__

    def __call__(self, *args, **kwargs):
        raise TypeError("'TypeVar' object is not callable")


class _GenericClassAlias(_OrMixin):
    # Stapel[int] for a class Stapel(Generic[T])
    def __init__(self, cls, args):
        self.__origin__ = cls
        self.__args__ = args

    def __repr__(self):
        return _type_repr(self.__origin__) + "[" + ", ".join([_type_repr(a) for a in self.__args__]) + "]"

    def __call__(self, *args, **kwargs):
        return self.__origin__(*args, **kwargs)

    def __eq__(self, other):
        if not isinstance(other, _GenericClassAlias):
            return NotImplemented
        return self.__origin__ is other.__origin__ and self.__args__ == other.__args__

    def __hash__(self):
        return hash(self.__args__)

    def __instancecheck__(self, obj):
        raise TypeError("Subscripted generics cannot be used with class and instance checks")


class Generic:
    def __class_getitem__(cls, params):
        if cls is Generic or cls is Protocol:
            return cls
        return _GenericClassAlias(cls, tuple([_hint(p) for p in _as_tuple(params)]))


class Protocol(Generic):
    pass


def runtime_checkable(cls):
    return cls


def get_origin(tp):
    if isinstance(tp, (_UnionAlias,)):
        return Union
    if type(tp).__name__ == "UnionType":
        return type(tp)
    if type(tp).__name__ == "GenericAlias":
        return tp.__origin__
    if isinstance(tp, _Generic):
        return {"Literal": Literal, "ClassVar": ClassVar, "Final": Final, "Annotated": Annotated,
                "Required": Required, "NotRequired": NotRequired, "ReadOnly": ReadOnly}[tp._name]
    if isinstance(tp, _GenericClassAlias):
        return tp.__origin__
    if isinstance(tp, _Alias):
        return tp.__origin__ if tp.__origin__ is not None else tp
    if tp is Generic:
        return Generic
    return None


def get_args(tp):
    if isinstance(tp, _Alias) and tp._name == "Callable" and tp._args is not None:
        return (tp._args[0], tp._args[1])
    if isinstance(tp, _Alias) and tp._name == "Tuple" and tp._args == [()]:
        return ()
    if isinstance(tp, (_Alias, _UnionAlias, _Generic, _GenericClassAlias)):
        return tuple(tp.__args__)
    if type(tp).__name__ in ("UnionType", "GenericAlias"):
        return tuple(tp.__args__)
    return ()


class NewType:
    def __init__(self, name, tp):
        self.__name__ = name
        self.__supertype__ = tp

    def __repr__(self):
        return "__main__." + self.__name__

    def __call__(self, x):
        return x


def cast(typ, val):
    return val


def assert_type(val, typ):
    return val


def overload(func):
    return func


def final(f):
    return f


def no_type_check(arg):
    return arg


# ------------------------------------------------------------------ NamedTuple, TypedDict

_NT_PROHIBITED = ("__new__", "__init__", "__slots__", "__getnewargs__", "_fields", "_field_defaults", "_make", "_replace", "_asdict", "_source")
_NT_SPECIAL = ("__module__", "__name__", "__qualname__", "__annotations__", "__dict__", "__weakref__", "__doc__", "__init_subclass__")


def _make_nmtuple(name, types, defaults=()):
    fields = [n for n, t in types]
    nm_tpl = _collections.namedtuple(name, fields, defaults=defaults)
    nm_tpl.__annotations__ = {n: _hint(t) for n, t in types}
    return nm_tpl


class NamedTuple:
    # class Punkt(NamedTuple): x: int … or NamedTuple("Punkt", [("x", int)]); the class is not a tuple here
    def __new__(cls, *args, **kwargs):
        if cls is not NamedTuple:
            raise TypeError("NamedTuple cannot be instantiated")
        if len(args) == 2:
            typename, fields = args
        elif len(args) == 1:
            typename, fields = args[0], None
        else:
            raise TypeError("NamedTuple() missing 1 required positional argument: 'typename'")
        if fields is None:
            fields = list(kwargs.items())
        return _make_nmtuple(typename, list(fields))

    def __init_subclass__(cls, **kwargs):
        if NamedTuple not in cls.__bases__:
            return
        own = dict(cls.__dict__)
        types = cls.__annotations__
        default_names = []
        for field_name in types:
            if field_name in own:
                default_names.append(field_name)
            elif default_names:
                raise TypeError("Non-default namedtuple field " + field_name + " cannot follow default field" + ("s" if len(default_names) > 1 else "") + " " + ", ".join(default_names))
        for key in own:
            if key in _NT_PROHIBITED:
                raise AttributeError("Cannot overwrite NamedTuple attribute " + key)
        nm_tpl = _make_nmtuple(cls.__name__, list(types.items()), [own[n] for n in default_names])
        cls.__annotations__ = nm_tpl.__annotations__
        for key, val in nm_tpl.__dict__.items():
            if key in _NT_SPECIAL:
                continue
            if key in own and key not in types:
                continue
            setattr(cls, key, val)
        cls.__new__.__qualname__ = cls.__qualname__ + ".__new__"


def _td_unwrap(t):
    # Required[int] → (int, True), NotRequired[int] → (int, False), else (t, None)
    if isinstance(t, _Generic) and t._name in ("Required", "NotRequired", "ReadOnly"):
        inner, flag = _td_unwrap(t.__args__[0])
        if t._name == "Required":
            return inner, True
        if t._name == "NotRequired":
            return inner, False
        return inner, flag
    return t, None


def _td_fill(cls, own, total):
    annotations = {}
    required = set()
    optional = set()
    for base in cls.__bases__:
        if base is TypedDict or TypedDict not in base.__mro__:
            continue
        annotations.update(base.__annotations__)
        required.update(base.__required_keys__)
        optional.update(base.__optional_keys__)
    for key, value in own.items():
        inner, flag = _td_unwrap(value)
        is_required = total if flag is None else flag
        if is_required:
            required.add(key)
            optional.discard(key)
        else:
            optional.add(key)
            required.discard(key)
    annotations.update(own)
    cls.__annotations__ = annotations
    cls.__required_keys__ = frozenset(required)
    cls.__optional_keys__ = frozenset(optional)
    cls.__total__ = total


class TypedDict:
    # class Film(TypedDict): titel: str … ; Film(...) makes a plain dict, as in CPython
    def __new__(cls, *args, **kwargs):
        if cls is TypedDict:
            if not args:
                raise TypeError("TypedDict() missing 1 required positional argument: 'typename'")
            typename = args[0]
            fields = args[1] if len(args) > 1 else {}
            total = kwargs.get("total", True)

            class _TD(TypedDict):
                pass

            _TD.__name__ = typename
            _TD.__qualname__ = typename
            _td_fill(_TD, {k: _hint(v) for k, v in dict(fields).items()}, total)
            return _TD
        return dict(*args, **kwargs)

    @classmethod
    def __natter_instancecheck__(cls, obj):
        raise TypeError("TypedDict does not support instance and class checks")

    def __init_subclass__(cls, total=True, **kwargs):
        for base in cls.__bases__:
            if base is not TypedDict and TypedDict not in base.__mro__:
                raise TypeError("cannot inherit from both a TypedDict type and a non-TypedDict base class")
        _td_fill(cls, dict(cls.__annotations__), total)


def is_typeddict(tp):
    return isinstance(tp, type) and tp is not TypedDict and TypedDict in tp.__mro__


# ------------------------------------------------------------------ get_type_hints

def _eval_hint(text, names, module=None):
    # the strings of string annotations: names, dots, [], | and literals (Natter has no eval)
    import re as _re
    tokens = _re.findall(r"\s*(\.\.\.|[A-Za-z_][A-Za-z_0-9]*|\d+|'[^']*'|\"[^\"]*\"|[\[\],.|()])", text)
    pos = [0]

    def peek():
        return tokens[pos[0]] if pos[0] < len(tokens) else None

    def take():
        t = tokens[pos[0]]
        pos[0] += 1
        return t

    def atom():
        t = take()
        if t == "(":
            if peek() == ")":
                take()
                return ()
            v = union()
            take()
            return v
        if t == "[":
            items = []
            while peek() != "]":
                items.append(union())
                if peek() == ",":
                    take()
            take()
            return items
        if t[0] in "'\"":
            return t[1:-1]
        if t[0].isdigit():
            return int(t)
        if t == "...":
            return None
        if t == "None":
            return None
        if t in ("True", "False"):
            return t == "True"
        if t in names:
            v = names[t]
        elif module is not None and hasattr(module, t):
            v = getattr(module, t)
        else:
            raise NameError("name '" + t + "' is not defined")
        while peek() in (".", "["):
            if take() == ".":
                v = getattr(v, take())
            else:
                items = [union()]
                while peek() == ",":
                    take()
                    if peek() == "]":
                        break
                    items.append(union())
                take()
                v = v[items[0] if len(items) == 1 else tuple(items)]
        return v

    def union():
        v = atom()
        while peek() == "|":
            take()
            v = v | atom()
        return v

    return union()


def get_type_hints(obj, globalns=None, localns=None, include_extras=False):
    names = {"int": int, "float": float, "str": str, "bool": bool, "list": list, "dict": dict, "tuple": tuple,
             "set": set, "frozenset": frozenset, "type": type, "object": object, "range": range}
    names.update(_TYPING_NAMES)
    # names of the module that made obj (sys.modules), unless globalns is given, as in CPython
    module = None
    if globalns is None:
        import sys as _sys
        module = _sys.modules.get(getattr(obj, "__module__", None) or "")
    else:
        names.update(globalns)
    if localns:
        names.update(localns)

    def resolve(v):
        if v is None:
            return _NoneType
        if isinstance(v, ForwardRef):
            v = v.__forward_arg__
        while isinstance(v, str):
            v = _eval_hint(v, names, module)
            if isinstance(v, ForwardRef):
                v = v.__forward_arg__
        if v is None:
            return _NoneType
        v = inner_refs(v)
        if not include_extras:
            inner, flag = _td_unwrap(v)
            if isinstance(inner, _Generic) and inner._name == "Annotated":
                inner = inner.__args__[0]
            v = inner
        return v

    def inner_refs(v):
        # ForwardRef('Knoten') inside List[...], Optional[...] … gets resolved, too
        if isinstance(v, ForwardRef):
            return resolve(v)
        if isinstance(v, list):
            return [inner_refs(a) for a in v]
        if isinstance(v, _UnionAlias):
            return Union[tuple(inner_refs(a) for a in v.__args__)]
        if isinstance(v, _Alias) and v._args is not None:
            return v._with([inner_refs(a) for a in v._args])
        if isinstance(v, _GenericClassAlias):
            return _GenericClassAlias(v.__origin__, tuple(inner_refs(a) for a in v.__args__))
        if type(v).__name__ == "GenericAlias":
            return _GenericAlias(v.__origin__, tuple(inner_refs(a) for a in v.__args__))
        if type(v).__name__ == "UnionType":
            out = None
            for a in v.__args__:
                a = inner_refs(a)
                out = a if out is None else out | a
            return out
        return v

    hints = {}
    if isinstance(obj, type):
        for base in reversed(obj.__mro__):
            ann = base.__dict__.get("__annotations__", {}) if hasattr(base, "__dict__") else {}
            if base is obj and is_typeddict(obj):
                ann = obj.__annotations__
            for name, value in ann.items():
                hints[name] = resolve(value)
        return hints
    ann = getattr(obj, "__annotations__", None)
    if ann is None:
        raise TypeError(repr(obj) + " is not a module, class, method, or function.")
    for name, value in ann.items():
        hints[name] = resolve(value)
    return hints

_TYPING_NAMES = {
    "Any": Any, "Union": Union, "Optional": Optional, "List": List, "Dict": Dict, "Tuple": Tuple, "Set": Set,
    "FrozenSet": FrozenSet, "Callable": Callable, "Iterable": Iterable, "Iterator": Iterator, "Generator": Generator,
    "Sequence": Sequence, "Mapping": Mapping, "MutableSequence": MutableSequence, "MutableMapping": MutableMapping,
    "Type": Type, "ClassVar": ClassVar, "Final": Final, "Literal": Literal, "Annotated": Annotated,
    "Required": Required, "NotRequired": NotRequired, "ReadOnly": ReadOnly, "Deque": Deque, "DefaultDict": DefaultDict,
    "OrderedDict": OrderedDict, "Counter": Counter, "NoReturn": NoReturn, "Never": Never, "Self": Self, "Text": Text,
}
`;var v=String.raw`
QUOTE_MINIMAL = 0
QUOTE_ALL = 1
QUOTE_NONNUMERIC = 2
QUOTE_NONE = 3
QUOTE_STRINGS = 4
QUOTE_NOTNULL = 5

__version__ = "1.0"

_field_limit = 131072


class Error(Exception):
    pass


def field_size_limit(new_limit=None):
    global _field_limit
    old = _field_limit
    if new_limit is not None:
        if not isinstance(new_limit, int):
            raise TypeError("limit must be an integer")
        _field_limit = new_limit
    return old


def _char(name, value, allow_none):
    if value is None and allow_none:
        return None
    if not isinstance(value, str):
        raise TypeError('"' + name + '" must be string, not ' + type(value).__name__)
    if len(value) != 1:
        raise TypeError('"' + name + '" must be a 1-character string')
    return value


class Dialect:
    # the checked dialect of a reader or writer (_csv.Dialect in CPython)
    def __init__(self, dialect, fmtparams):
        if isinstance(dialect, str):
            dialect = get_dialect(dialect)
        for name in fmtparams:
            if name not in _PARAMS:
                raise TypeError("this function got an unexpected keyword argument '" + name + "'")
        values = {}
        for name in _PARAMS:
            if name in fmtparams:
                values[name] = fmtparams[name]
            else:
                values[name] = getattr(dialect, name, None)
        quoting_set = "quoting" in fmtparams
        delimiter = "," if values["delimiter"] is None and "delimiter" not in fmtparams else values["delimiter"]
        quotechar = '"' if values["quotechar"] is None and "quotechar" not in fmtparams else values["quotechar"]
        lineterminator = "\r\n" if values["lineterminator"] is None and "lineterminator" not in fmtparams else values["lineterminator"]
        quoting = QUOTE_MINIMAL if values["quoting"] is None else values["quoting"]
        self.delimiter = _char("delimiter", delimiter, False)
        self.doublequote = True if values["doublequote"] is None else bool(values["doublequote"])
        self.escapechar = _char("escapechar", values["escapechar"], True)
        if lineterminator is None:
            raise TypeError("lineterminator must be set")
        if not isinstance(lineterminator, str):
            raise TypeError('"lineterminator" must be a string, not ' + type(lineterminator).__name__)
        self.lineterminator = lineterminator
        if not isinstance(quoting, int):
            raise TypeError('"quoting" must be an integer')
        if quoting not in (0, 1, 2, 3, 4, 5):
            raise TypeError('bad "quoting" value')
        self.quotechar = _char("quotechar", quotechar, True)
        if self.quotechar is None:
            if quoting_set and quoting != QUOTE_NONE:
                raise TypeError("quotechar must be set if quoting enabled")
            quoting = QUOTE_NONE
        self.quoting = quoting
        self.skipinitialspace = False if values["skipinitialspace"] is None else bool(values["skipinitialspace"])
        self.strict = False if values["strict"] is None else bool(values["strict"])
        if self.delimiter in ("\n", "\r"):
            raise ValueError("bad delimiter value")
        if self.quotechar in ("\n", "\r"):
            raise ValueError("bad quotechar value")
        if self.escapechar in ("\n", "\r"):
            raise ValueError("bad escapechar value")
        if self.delimiter == self.quotechar:
            raise ValueError("bad delimiter or quotechar value")
        if self.delimiter == self.escapechar:
            raise ValueError("bad delimiter or escapechar value")
        if self.escapechar is not None and self.escapechar == self.quotechar:
            raise ValueError("bad escapechar or quotechar value")
        if self.delimiter in self.lineterminator:
            raise ValueError("bad delimiter or lineterminator value")
        if self.quotechar is not None and self.quotechar in self.lineterminator:
            raise ValueError("bad quotechar or lineterminator value")
        if self.escapechar is not None and self.escapechar in self.lineterminator:
            raise ValueError("bad escapechar or lineterminator value")


_Format = Dialect


class Dialect:
    _name = ""
    _valid = False
    delimiter = None
    quotechar = None
    escapechar = None
    doublequote = None
    skipinitialspace = None
    lineterminator = None
    quoting = None
    strict = None

    def __init__(self):
        if self.__class__ != Dialect:
            self._valid = True
        _Format(self, {})


class excel(Dialect):
    delimiter = ","
    quotechar = '"'
    doublequote = True
    skipinitialspace = False
    lineterminator = "\r\n"
    quoting = QUOTE_MINIMAL


class excel_tab(excel):
    delimiter = "\t"


class unix_dialect(Dialect):
    delimiter = ","
    quotechar = '"'
    doublequote = True
    skipinitialspace = False
    lineterminator = "\n"
    quoting = QUOTE_ALL


_dialects = {"excel": excel, "excel-tab": excel_tab, "unix": unix_dialect}
_PARAMS = ("delimiter", "quotechar", "escapechar", "doublequote", "skipinitialspace", "lineterminator", "quoting", "strict")


def register_dialect(name, dialect=None, **fmtparams):
    if not isinstance(name, str):
        raise TypeError("dialect name must be a string")
    _dialects[name] = _Format(excel if dialect is None else dialect, fmtparams)


def unregister_dialect(name):
    if name not in _dialects:
        raise Error("unknown dialect")
    del _dialects[name]


def get_dialect(name):
    if name not in _dialects:
        raise Error("unknown dialect")
    d = _dialects[name]
    if isinstance(d, _Format):
        return d
    return _Format(d, {})


def list_dialects():
    return list(_dialects)


# States of the reader (as in _csv.c)
_START_RECORD = 0
_START_FIELD = 1
_ESCAPED_CHAR = 2
_IN_FIELD = 3
_IN_QUOTED_FIELD = 4
_ESCAPE_IN_QUOTED_FIELD = 5
_QUOTE_IN_QUOTED_FIELD = 6
_EAT_CRNL = 7
_AFTER_ESCAPED_CRNL = 8
_EOL = None  # end of a line from the iterator


class _Reader:
    def __init__(self, csvfile, dialect, fmtparams):
        self._lines = iter(csvfile)
        self.dialect = _Format(dialect, fmtparams)
        self.line_num = 0

    def __iter__(self):
        return self

    def _save_field(self):
        q = self.dialect.quoting
        field = self._field
        if self._unquoted and field == "" and (q == QUOTE_NOTNULL or q == QUOTE_STRINGS):
            value = None
        elif self._unquoted and field != "" and (q == QUOTE_NONNUMERIC or q == QUOTE_STRINGS):
            value = float(field)
        else:
            value = field
        self._fields.append(value)
        self._field = ""
        self._unquoted = True

    def _add_char(self, c):
        if len(self._field) >= _field_limit:
            raise Error("field larger than field limit (" + str(_field_limit) + ")")
        self._field += c

    def _process(self, c):
        d = self.dialect
        state = self._state
        if state == _START_RECORD:
            if c is _EOL:
                return
            if c == "\n" or c == "\r":
                self._state = _EAT_CRNL
                return
            state = _START_FIELD
        if state == _START_FIELD:
            if c is _EOL or c == "\n" or c == "\r":
                self._save_field()
                self._state = _START_RECORD if c is _EOL else _EAT_CRNL
            elif c == d.quotechar and d.quoting != QUOTE_NONE:
                self._unquoted = False
                self._state = _IN_QUOTED_FIELD
            elif c == d.escapechar:
                self._state = _ESCAPED_CHAR
            elif c == " " and d.skipinitialspace:
                self._state = _START_FIELD
            elif c == d.delimiter:
                self._save_field()
                self._state = _START_FIELD
            else:
                self._add_char(c)
                self._state = _IN_FIELD
            return
        if state == _ESCAPED_CHAR:
            if c == "\n" or c == "\r":
                self._add_char(c)
                self._state = _AFTER_ESCAPED_CRNL
                return
            if c is _EOL:
                c = "\n"
            self._add_char(c)
            self._state = _IN_FIELD
            return
        if state == _AFTER_ESCAPED_CRNL:
            if c is _EOL:
                return
            state = _IN_FIELD
        if state == _IN_FIELD:
            if c is _EOL or c == "\n" or c == "\r":
                self._save_field()
                self._state = _START_RECORD if c is _EOL else _EAT_CRNL
            elif c == d.escapechar:
                self._state = _ESCAPED_CHAR
            elif c == d.delimiter:
                self._save_field()
                self._state = _START_FIELD
            else:
                self._add_char(c)
                self._state = _IN_FIELD
            return
        if state == _IN_QUOTED_FIELD:
            if c is _EOL:
                pass
            elif c == d.escapechar:
                self._state = _ESCAPE_IN_QUOTED_FIELD
            elif c == d.quotechar and d.quoting != QUOTE_NONE:
                self._state = _QUOTE_IN_QUOTED_FIELD if d.doublequote else _IN_FIELD
            else:
                self._add_char(c)
            return
        if state == _ESCAPE_IN_QUOTED_FIELD:
            if c is _EOL:
                c = "\n"
            self._add_char(c)
            self._state = _IN_QUOTED_FIELD
            return
        if state == _QUOTE_IN_QUOTED_FIELD:
            if d.quoting != QUOTE_NONE and c == d.quotechar:
                self._add_char(c)
                self._state = _IN_QUOTED_FIELD
            elif c == d.delimiter:
                self._save_field()
                self._state = _START_FIELD
            elif c is _EOL or c == "\n" or c == "\r":
                self._save_field()
                self._state = _START_RECORD if c is _EOL else _EAT_CRNL
            elif not d.strict:
                self._add_char(c)
                self._state = _IN_FIELD
            else:
                raise Error("'" + d.delimiter + "' expected after '" + d.quotechar + "'")
            return
        if state == _EAT_CRNL:
            if c == "\n" or c == "\r":
                pass
            elif c is _EOL:
                self._state = _START_RECORD
            else:
                raise Error("new-line character seen in unquoted field - do you need to open the file with newline=''?")

    def __next__(self):
        self._fields = []
        self._field = ""
        self._unquoted = True
        self._state = _START_RECORD
        while True:
            try:
                line = next(self._lines)
            except StopIteration:
                if self._field != "" or self._state == _IN_QUOTED_FIELD:
                    if self.dialect.strict:
                        raise Error("unexpected end of data")
                    self._save_field()
                    break
                raise
            if not isinstance(line, str):
                raise Error("iterator should return strings, not " + type(line).__name__ + " (the file should be opened in text mode)")
            self.line_num += 1
            for c in line:
                self._process(c)
            self._process(_EOL)
            if self._state == _START_RECORD:
                break
        fields = self._fields
        self._fields = []
        return fields


def reader(csvfile, dialect="excel", **fmtparams):
    return _Reader(csvfile, dialect, fmtparams)


class _Writer:
    def __init__(self, csvfile, dialect, fmtparams):
        if not hasattr(csvfile, "write"):
            raise TypeError('argument 1 must have a "write" method')
        self._write = csvfile.write
        self.dialect = _Format(dialect, fmtparams)

    def _append(self, parts, text, quoted):
        d = self.dialect
        out = ""
        for c in text:
            if c == d.delimiter or c == d.escapechar or c == d.quotechar or c == "\n" or c == "\r" or c in d.lineterminator:
                want_escape = False
                if d.quoting == QUOTE_NONE:
                    want_escape = True
                else:
                    if c == d.quotechar:
                        if d.doublequote:
                            out += d.quotechar
                        else:
                            want_escape = True
                    elif c == d.escapechar:
                        want_escape = True
                    if not want_escape:
                        quoted = True
                if want_escape:
                    if d.escapechar is None:
                        raise Error("need to escape, but no escapechar set")
                    out += d.escapechar
            out += c
        if quoted:
            out = d.quotechar + out + d.quotechar
        parts.append(out)

    def writerow(self, row):
        d = self.dialect
        try:
            values = iter(row)
        except TypeError:
            raise Error("iterable expected, not " + type(row).__name__)
        parts = []
        for field in values:
            if d.quoting == QUOTE_NONNUMERIC:
                quoted = not isinstance(field, (int, float))
            elif d.quoting == QUOTE_ALL:
                quoted = True
            elif d.quoting == QUOTE_STRINGS:
                quoted = isinstance(field, str)
            elif d.quoting == QUOTE_NOTNULL:
                quoted = field is not None
            else:
                quoted = False
            if field is None:
                text = ""
            else:
                text = str(field)
            self._append(parts, text, quoted)
        if len(parts) == 1 and parts[0] == "":
            if d.quoting == QUOTE_NONE:
                raise Error("single empty field record must be quoted")
            parts = []
            self._append(parts, "", True)
        return self._write(d.delimiter.join(parts) + d.lineterminator)

    def writerows(self, rows):
        for row in rows:
            self.writerow(row)


def writer(csvfile, dialect="excel", **fmtparams):
    return _Writer(csvfile, dialect, fmtparams)


class DictReader:
    def __init__(self, f, fieldnames=None, restkey=None, restval=None, dialect="excel", *args, **kwds):
        if fieldnames is not None and iter(fieldnames) is fieldnames:
            fieldnames = list(fieldnames)
        self._fieldnames = fieldnames
        self.restkey = restkey
        self.restval = restval
        self.reader = reader(f, dialect, *args, **kwds)
        self.dialect = dialect
        self.line_num = 0

    def __iter__(self):
        return self

    @property
    def fieldnames(self):
        if self._fieldnames is None:
            try:
                self._fieldnames = next(self.reader)
            except StopIteration:
                pass
        self.line_num = self.reader.line_num
        return self._fieldnames

    @fieldnames.setter
    def fieldnames(self, value):
        self._fieldnames = value

    def __next__(self):
        if self.line_num == 0:
            self.fieldnames
        row = next(self.reader)
        self.line_num = self.reader.line_num
        while row == []:
            row = next(self.reader)
        d = dict(zip(self.fieldnames, row))
        lf = len(self.fieldnames)
        lr = len(row)
        if lf < lr:
            d[self.restkey] = row[lf:]
        elif lf > lr:
            for key in self.fieldnames[lr:]:
                d[key] = self.restval
        return d


class DictWriter:
    def __init__(self, f, fieldnames, restval="", extrasaction="raise", dialect="excel", *args, **kwds):
        if fieldnames is not None and iter(fieldnames) is fieldnames:
            fieldnames = list(fieldnames)
        self.fieldnames = fieldnames
        self.restval = restval
        extrasaction = extrasaction.lower()
        if extrasaction not in ("raise", "ignore"):
            raise ValueError("extrasaction (" + extrasaction + ") must be 'raise' or 'ignore'")
        self.extrasaction = extrasaction
        self.writer = writer(f, dialect, *args, **kwds)

    def writeheader(self):
        header = dict(zip(self.fieldnames, self.fieldnames))
        return self.writerow(header)

    def _dict_to_list(self, rowdict):
        if self.extrasaction == "raise":
            wrong_fields = [k for k in rowdict if k not in self.fieldnames]
            if wrong_fields:
                raise ValueError("dict contains fields not in fieldnames: " + ", ".join([repr(x) for x in wrong_fields]))
        return [rowdict.get(key, self.restval) for key in self.fieldnames]

    def writerow(self, rowdict):
        return self.writer.writerow(self._dict_to_list(rowdict))

    def writerows(self, rowdicts):
        for rowdict in rowdicts:
            self.writerow(rowdict)


# the names CPython's C module _csv gives these
Error.__module__ = "_csv"
_Format.__module__ = "_csv"
_Reader.__name__ = "reader"
_Reader.__module__ = "_csv"
_Writer.__name__ = "writer"
_Writer.__module__ = "_csv"
`;var x=String.raw`
import copy as _copy

__all__ = ["dataclass", "field", "Field", "FrozenInstanceError", "InitVar", "KW_ONLY", "MISSING",
           "fields", "asdict", "astuple", "replace", "is_dataclass"]


class FrozenInstanceError(AttributeError):
    pass


class _HAS_DEFAULT_FACTORY_CLASS:
    def __repr__(self):
        return "<factory>"


_HAS_DEFAULT_FACTORY = _HAS_DEFAULT_FACTORY_CLASS()


class _MISSING_TYPE:
    pass


MISSING = _MISSING_TYPE()


class _KW_ONLY_TYPE:
    pass


KW_ONLY = _KW_ONLY_TYPE()


class _MappingProxy:
    # types.MappingProxyType: a read-only view of a dict
    def __init__(self, d):
        self._d = d

    def __getitem__(self, key):
        return self._d[key]

    def __len__(self):
        return len(self._d)

    def __iter__(self):
        return iter(self._d)

    def __contains__(self, key):
        return key in self._d

    def get(self, key, default=None):
        return self._d.get(key, default)

    def keys(self):
        return self._d.keys()

    def values(self):
        return self._d.values()

    def items(self):
        return self._d.items()

    def __eq__(self, other):
        return self._d == other

    def __repr__(self):
        return "mappingproxy(" + repr(self._d) + ")"

    def __str__(self):
        return str(self._d)


_EMPTY_METADATA = _MappingProxy({})


class _FIELD_BASE:
    def __init__(self, name):
        self.name = name

    def __repr__(self):
        return self.name


_FIELD = _FIELD_BASE("_FIELD")
_FIELD_CLASSVAR = _FIELD_BASE("_FIELD_CLASSVAR")
_FIELD_INITVAR = _FIELD_BASE("_FIELD_INITVAR")

_FIELDS = "__dataclass_fields__"
_PARAMS = "__dataclass_params__"
_POST_INIT_NAME = "__post_init__"


def _type_repr(t):
    if isinstance(t, type):
        r = repr(t)[8:-2]
        return r[9:] if r.startswith("builtins.") else r
    return repr(t)


class InitVar:
    def __init__(self, type):
        self.type = type

    def __repr__(self):
        return "dataclasses.InitVar[" + _type_repr(self.type) + "]"

    def __class_getitem__(cls, type):
        return InitVar(type)


class Field:
    def __init__(self, default, default_factory, init, repr, hash, compare, metadata, kw_only):
        self.name = None
        self.type = None
        self.default = default
        self.default_factory = default_factory
        self.init = init
        self.repr = repr
        self.hash = hash
        self.compare = compare
        self.metadata = _EMPTY_METADATA if metadata is None else _MappingProxy(metadata)
        self.kw_only = kw_only
        self._field_type = None

    def __repr__(self):
        return ("Field("
                + "name=" + repr(self.name) + ","
                + "type=" + repr(self.type) + ","
                + "default=" + repr(self.default) + ","
                + "default_factory=" + repr(self.default_factory) + ","
                + "init=" + repr(self.init) + ","
                + "repr=" + repr(self.repr) + ","
                + "hash=" + repr(self.hash) + ","
                + "compare=" + repr(self.compare) + ","
                + "metadata=" + repr(self.metadata) + ","
                + "kw_only=" + repr(self.kw_only) + ","
                + "_field_type=" + str(self._field_type)
                + ")")


class _DataclassParams:
    def __init__(self, init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots, weakref_slot):
        self.init = init
        self.repr = repr
        self.eq = eq
        self.order = order
        self.unsafe_hash = unsafe_hash
        self.frozen = frozen
        self.match_args = match_args
        self.kw_only = kw_only
        self.slots = slots
        self.weakref_slot = weakref_slot

    def __repr__(self):
        return ("_DataclassParams("
                + "init=" + repr(self.init) + ","
                + "repr=" + repr(self.repr) + ","
                + "eq=" + repr(self.eq) + ","
                + "order=" + repr(self.order) + ","
                + "unsafe_hash=" + repr(self.unsafe_hash) + ","
                + "frozen=" + repr(self.frozen) + ","
                + "match_args=" + repr(self.match_args) + ","
                + "kw_only=" + repr(self.kw_only) + ","
                + "slots=" + repr(self.slots) + ","
                + "weakref_slot=" + repr(self.weakref_slot)
                + ")")


def field(*, default=MISSING, default_factory=MISSING, init=True, repr=True, hash=None, compare=True, metadata=None, kw_only=MISSING):
    if default is not MISSING and default_factory is not MISSING:
        raise ValueError("cannot specify both default and default_factory")
    return Field(default, default_factory, init, repr, hash, compare, metadata, kw_only)


def _fields_in_init_order(fields):
    return (tuple(f for f in fields if f.init and not f.kw_only),
            tuple(f for f in fields if f.init and f.kw_only))


def _own(cls, name):
    return name in cls.__dict__


def _set_new_attribute(cls, name, value):
    if _own(cls, name):
        return True
    setattr(cls, name, value)
    return False


def _method(cls, name, fn):
    fn.__name__ = name
    fn.__qualname__ = cls.__qualname__ + "." + name
    return fn


def _is_classvar(a_type):
    try:
        import typing
    except ImportError:
        return False
    if a_type is typing.ClassVar:
        return True
    if isinstance(a_type, str):
        t = a_type.strip()
        return t == "ClassVar" or t.startswith("ClassVar[") or t == "typing.ClassVar" or t.startswith("typing.ClassVar[")
    return getattr(a_type, "_name", None) == "ClassVar" and type(a_type).__name__ == "_Generic"


def _is_initvar(a_type):
    if a_type is InitVar or isinstance(a_type, InitVar):
        return True
    if isinstance(a_type, str):
        t = a_type.strip()
        return t == "InitVar" or t.startswith("InitVar[") or t.startswith("dataclasses.InitVar")
    return False


def _is_kw_only(a_type):
    if a_type is KW_ONLY:
        return True
    return isinstance(a_type, str) and a_type.strip() in ("KW_ONLY", "dataclasses.KW_ONLY")


def _unhashable_default(value):
    if type(value) in (list, dict, set):
        return True
    try:
        return type(value).__hash__ is None
    except AttributeError:
        return False


def _get_field(cls, a_name, a_type, default_kw_only):
    default = getattr(cls, a_name, MISSING)
    if isinstance(default, Field):
        f = default
    else:
        f = field(default=default)
    f.name = a_name
    f.type = a_type
    f._field_type = _FIELD
    if _is_classvar(a_type):
        f._field_type = _FIELD_CLASSVAR
    if f._field_type is _FIELD and _is_initvar(a_type):
        f._field_type = _FIELD_INITVAR
    if f._field_type in (_FIELD_CLASSVAR, _FIELD_INITVAR):
        if f.default_factory is not MISSING:
            raise TypeError("field " + f.name + " cannot have a default factory")
    if f._field_type in (_FIELD, _FIELD_INITVAR):
        if f.kw_only is MISSING:
            f.kw_only = default_kw_only
    else:
        if f.kw_only is not MISSING:
            raise TypeError("field " + f.name + " is a ClassVar but specifies kw_only")
    if f._field_type is _FIELD and _unhashable_default(f.default):
        raise ValueError("mutable default " + repr(type(f.default)) + " for field " + f.name + " is not allowed: use default_factory")
    return f


def _names(names):
    q = ["'" + n + "'" for n in names]
    if len(q) == 1:
        return q[0]
    if len(q) == 2:
        return q[0] + " and " + q[1]
    return ", ".join(q[:-1]) + ", and " + q[-1]


def _bind(qualname, std, kwonly, args, kwargs):
    # what CPython does when it calls a function with the signature (self, *std, *, *kwonly); self is not in args
    values = {}
    names = [f.name for f in std]
    for i in range(min(len(args), len(std))):
        values[names[i]] = args[i]
    kwnames = [f.name for f in kwonly]
    for k in kwargs:
        if k in names:
            if k in values:
                raise TypeError(qualname + "() got multiple values for argument '" + k + "'")
        elif k not in kwnames:
            raise TypeError(qualname + "() got an unexpected keyword argument '" + k + "'")
        values[k] = kwargs[k]
    if len(args) > len(std):
        top = len(std) + 1
        low = top - len([f for f in std if f.default is not MISSING or f.default_factory is not MISSING])
        sig = ("from " + str(low) + " to " + str(top)) if low != top else str(top)
        many = low != top or top != 1
        given = len(args) + 1
        kwgiven = len([k for k in kwargs if k in kwnames])
        text = qualname + "() takes " + sig + " positional argument" + ("s" if many else "") + " but " + str(given)
        if kwgiven:
            text += " positional argument" + ("s" if given != 1 else "") + " (and " + str(kwgiven) + " keyword-only argument" + ("s" if kwgiven != 1 else "") + ")"
        text += " were given" if given != 1 or kwgiven else " was given"
        raise TypeError(text)
    for kind, group in (("positional", std), ("keyword-only", kwonly)):
        missing = []
        for f in group:
            if f.name in values:
                continue
            if f.default_factory is not MISSING:
                values[f.name] = _HAS_DEFAULT_FACTORY
            elif f.default is not MISSING:
                values[f.name] = f.default
            else:
                missing.append(f.name)
        if missing:
            raise TypeError(qualname + "() missing " + str(len(missing)) + " required " + kind + " argument" + ("s" if len(missing) != 1 else "") + ": " + _names(missing))
    return values


def _init_fn(cls, fields, std_fields, kw_only_fields, frozen, has_post_init):
    seen_default = None
    for f in std_fields:
        if f.init:
            if not (f.default is MISSING and f.default_factory is MISSING):
                seen_default = f
            elif seen_default:
                raise TypeError("non-default argument " + repr(f.name) + " follows default argument " + repr(seen_default.name))
    qualname = cls.__qualname__ + ".__init__"
    initvars = [f for f in fields if f._field_type is _FIELD_INITVAR]

    def __init__(self, *args, **kwargs):
        values = _bind(qualname, std_fields, kw_only_fields, args, kwargs)
        for f in fields:
            if f._field_type is _FIELD_INITVAR:
                continue
            if f.init:
                value = values[f.name]
                if value is _HAS_DEFAULT_FACTORY:
                    value = f.default_factory()
            elif f.default_factory is not MISSING:
                value = f.default_factory()
            else:
                continue
            if frozen:
                object.__setattr__(self, f.name, value)
            else:
                setattr(self, f.name, value)
        if has_post_init:
            extra = []
            for f in initvars:
                v = values.get(f.name, f.default)
                extra.append(v)
            self.__post_init__(*extra)

    return _method(cls, "__init__", __init__)


_repr_running = set()


def _repr_fn(cls, fields):
    def __repr__(self):
        key = id(self)
        if key in _repr_running:
            return "..."
        _repr_running.add(key)
        try:
            parts = [f.name + "=" + repr(getattr(self, f.name)) for f in fields]
            return self.__class__.__qualname__ + "(" + ", ".join(parts) + ")"
        finally:
            _repr_running.discard(key)

    return _method(cls, "__repr__", __repr__)


def _eq_fn(cls, fields):
    def __eq__(self, other):
        if self is other:
            return True
        if other.__class__ is self.__class__:
            result = True
            for f in fields:
                result = getattr(self, f.name) == getattr(other, f.name)
                if not result:
                    return result
            return result
        return NotImplemented

    return _method(cls, "__eq__", __eq__)


def _cmp_fn(cls, name, op, fields):
    def compare(self, other):
        if other.__class__ is self.__class__:
            a = tuple(getattr(self, f.name) for f in fields)
            b = tuple(getattr(other, f.name) for f in fields)
            if op == "<":
                return a < b
            if op == "<=":
                return a <= b
            if op == ">":
                return a > b
            return a >= b
        return NotImplemented

    return _method(cls, name, compare)


def _hash_fn(cls, fields):
    def __hash__(self):
        return hash(tuple(getattr(self, f.name) for f in fields))

    return _method(cls, "__hash__", __hash__)


def _frozen_get_del_attr(cls, fields):
    names = tuple(f.name for f in fields)

    def __setattr__(self, name, value):
        if type(self) is cls or name in names:
            raise FrozenInstanceError("cannot assign to field " + repr(name))
        super(cls, self).__setattr__(name, value)

    def __delattr__(self, name):
        if type(self) is cls or name in names:
            raise FrozenInstanceError("cannot delete field " + repr(name))
        super(cls, self).__delattr__(name)

    return (_method(cls, "__setattr__", __setattr__), _method(cls, "__delattr__", __delattr__))


def _hash_action(cls, fields, unsafe_hash, eq, frozen, has_explicit_hash):
    # the table in CPython's dataclasses.py
    if not unsafe_hash and not eq:
        return
    if not unsafe_hash and eq and not frozen:
        if not has_explicit_hash:
            cls.__hash__ = None
        return
    if not unsafe_hash and eq and frozen:
        if not has_explicit_hash:
            cls.__hash__ = _hash_fn(cls, [f for f in fields if (f.compare if f.hash is None else f.hash)])
        return
    if has_explicit_hash:
        raise TypeError("Cannot overwrite attribute __hash__ in class " + cls.__name__)
    cls.__hash__ = _hash_fn(cls, [f for f in fields if (f.compare if f.hash is None else f.hash)])


def _process_class(cls, init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots, weakref_slot):
    fields = {}
    all_frozen_bases = None
    any_frozen_base = False
    has_dataclass_bases = False
    for b in cls.__mro__[-1:0:-1]:
        base_fields = getattr(b, _FIELDS, None)
        if base_fields is not None:
            has_dataclass_bases = True
            for f in base_fields.values():
                fields[f.name] = f
            if all_frozen_bases is None:
                all_frozen_bases = True
            current_frozen = getattr(b, _PARAMS).frozen
            all_frozen_bases = all_frozen_bases and current_frozen
            any_frozen_base = any_frozen_base or current_frozen

    cls_annotations = cls.__annotations__
    cls_fields = []
    kw_only_seen = False
    for name, a_type in cls_annotations.items():
        if _is_kw_only(a_type):
            if kw_only_seen:
                raise TypeError(repr_(name) + " is KW_ONLY, but KW_ONLY has already been specified")
            kw_only_seen = True
            kw_only = True
        else:
            cls_fields.append(_get_field(cls, name, a_type, kw_only))
    for f in cls_fields:
        fields[f.name] = f
        if isinstance(getattr(cls, f.name, None), Field):
            if f.default is MISSING:
                delattr(cls, f.name)
            else:
                setattr(cls, f.name, f.default)
    for name, value in cls.__dict__.items():
        if isinstance(value, Field) and name not in cls_annotations:
            raise TypeError(repr_(name) + " is a field but has no type annotation")

    if has_dataclass_bases:
        if any_frozen_base and not frozen:
            raise TypeError("cannot inherit non-frozen dataclass from a frozen one")
        if all_frozen_bases is False and frozen:
            raise TypeError("cannot inherit frozen dataclass from a non-frozen one")

    setattr(cls, _FIELDS, fields)
    setattr(cls, _PARAMS, _DataclassParams(init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots, weakref_slot))

    class_hash = cls.__dict__.get("__hash__", MISSING)
    has_explicit_hash = not (class_hash is MISSING or (class_hash is None and "__eq__" in cls.__dict__))

    if order and not eq:
        raise ValueError("eq must be true if order is true")

    all_init_fields = [f for f in fields.values() if f._field_type in (_FIELD, _FIELD_INITVAR)]
    std_init_fields, kw_only_init_fields = _fields_in_init_order(all_init_fields)

    if init:
        has_post_init = hasattr(cls, _POST_INIT_NAME)
        _set_new_attribute(cls, "__init__", _init_fn(cls, all_init_fields, std_init_fields, kw_only_init_fields, frozen, has_post_init))

    field_list = [f for f in fields.values() if f._field_type is _FIELD]

    if repr:
        _set_new_attribute(cls, "__repr__", _repr_fn(cls, [f for f in field_list if f.repr]))

    if eq:
        _set_new_attribute(cls, "__eq__", _eq_fn(cls, [f for f in field_list if f.compare]))

    if order:
        cmp_fields = [f for f in field_list if f.compare]
        for name, op in (("__lt__", "<"), ("__le__", "<="), ("__gt__", ">"), ("__ge__", ">=")):
            if _set_new_attribute(cls, name, _cmp_fn(cls, name, op, cmp_fields)):
                raise TypeError("Cannot overwrite attribute " + name + " in class " + cls.__name__ + " Consider using functools.total_ordering")

    if frozen:
        for fn in _frozen_get_del_attr(cls, field_list):
            if _set_new_attribute(cls, fn.__name__, fn):
                raise TypeError("Cannot overwrite attribute " + fn.__name__ + " in class " + cls.__name__)

    _hash_action(cls, field_list, bool(unsafe_hash), bool(eq), bool(frozen), has_explicit_hash)

    if match_args:
        _set_new_attribute(cls, "__match_args__", tuple(f.name for f in std_init_fields))

    return cls


def repr_(x):
    return repr(x)


def dataclass(cls=None, *, init=True, repr=True, eq=True, order=False, unsafe_hash=False, frozen=False,
              match_args=True, kw_only=False, slots=False, weakref_slot=False):
    def wrap(cls):
        return _process_class(cls, init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots, weakref_slot)

    if cls is None:
        return wrap
    return wrap(cls)


def fields(class_or_instance):
    try:
        fields = getattr(class_or_instance, _FIELDS)
    except AttributeError:
        raise TypeError("must be called with a dataclass type or instance") from None
    return tuple(f for f in fields.values() if f._field_type is _FIELD)


def _is_dataclass_instance(obj):
    return hasattr(type(obj), _FIELDS)


def is_dataclass(obj):
    cls = obj if isinstance(obj, type) else type(obj)
    return hasattr(cls, _FIELDS)


_ATOMIC_TYPES = (type(None), bool, int, float, str)


def _asdict_inner(obj, dict_factory):
    if type(obj) in _ATOMIC_TYPES:
        return obj
    if hasattr(type(obj), _FIELDS):
        if dict_factory is dict:
            return {f.name: _asdict_inner(getattr(obj, f.name), dict) for f in fields(obj)}
        return dict_factory([(f.name, _asdict_inner(getattr(obj, f.name), dict_factory)) for f in fields(obj)])
    if type(obj) is list:
        return [_asdict_inner(v, dict_factory) for v in obj]
    if type(obj) is dict:
        return {_asdict_inner(k, dict_factory): _asdict_inner(v, dict_factory) for k, v in obj.items()}
    if type(obj) is tuple:
        return tuple([_asdict_inner(v, dict_factory) for v in obj])
    if hasattr(obj, "_fields") and hasattr(obj, "_replace"):
        return obj.__class__(*[_asdict_inner(v, dict_factory) for v in obj])
    if isinstance(obj, (list, tuple)):
        return type(obj)(_asdict_inner(v, dict_factory) for v in obj)
    if isinstance(obj, dict):
        return type(obj)((_asdict_inner(k, dict_factory), _asdict_inner(v, dict_factory)) for k, v in obj.items())
    return _copy.deepcopy(obj)


def asdict(obj, *, dict_factory=dict):
    if not _is_dataclass_instance(obj):
        raise TypeError("asdict() should be called on dataclass instances")
    return _asdict_inner(obj, dict_factory)


def _astuple_inner(obj, tuple_factory):
    if type(obj) in _ATOMIC_TYPES:
        return obj
    if hasattr(type(obj), _FIELDS):
        return tuple_factory([_astuple_inner(getattr(obj, f.name), tuple_factory) for f in fields(obj)])
    if hasattr(obj, "_fields") and hasattr(obj, "_replace"):
        return obj.__class__(*[_astuple_inner(v, tuple_factory) for v in obj])
    if isinstance(obj, (list, tuple)):
        return type(obj)(_astuple_inner(v, tuple_factory) for v in obj)
    if isinstance(obj, dict):
        return type(obj)((_astuple_inner(k, tuple_factory), _astuple_inner(v, tuple_factory)) for k, v in obj.items())
    return _copy.deepcopy(obj)


def astuple(obj, *, tuple_factory=tuple):
    if not _is_dataclass_instance(obj):
        raise TypeError("astuple() should be called on dataclass instances")
    return _astuple_inner(obj, tuple_factory)


def replace(obj, **changes):
    if not _is_dataclass_instance(obj):
        raise TypeError("replace() should be called on dataclass instances")
    for f in getattr(obj, _FIELDS).values():
        if f._field_type is _FIELD_CLASSVAR:
            continue
        if not f.init:
            if f.name in changes:
                raise TypeError("field " + f.name + " is declared with init=False, it cannot be specified with replace()")
            continue
        if f.name not in changes:
            if f._field_type is _FIELD_INITVAR and f.default is MISSING:
                raise TypeError("InitVar " + repr(f.name) + " must be specified with replace()")
            changes[f.name] = getattr(obj, f.name)
    return obj.__class__(**changes)
`;var E=String.raw`
__all__ = ["iskeyword", "issoftkeyword", "kwlist", "softkwlist"]

kwlist = [
    'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
    'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
    'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
]

softkwlist = ['_', 'case', 'match', 'type']

_kw = frozenset(kwlist)
_soft = frozenset(softkwlist)


def iskeyword(s):
    return s in _kw


def issoftkeyword(s):
    return s in _soft
`;Object.assign(s,{collections:t,functools:r,itertools:n,statistics:i,string:a,json:l,sys:o,time:f,_calendar:_,datetime:d,re:c,textwrap:u,pprint:p,turtle:g,_fileio:y,os:b,posixpath:k,requests:w,typing:N,csv:v,dataclasses:x,keyword:E});
