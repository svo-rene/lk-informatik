import{C as c,D as y,Ea as l,Ga as a,J as f,L as g,N as u,Qa as x,S as b,a as m,w as d,x as h,y as o}from"./chunk-PNNJHKQ2.js";import{b as w}from"./chunk-4UPNLIY3.js";function _(e){if(e instanceof d)return e.v;if(e instanceof o||e instanceof h)return e.items.map(_);if(e instanceof f){let r={};for(let[s,t]of e.entries())r[String(s)]=_(t);return r}return e instanceof g?e.items().map(_):typeof e=="bigint"?Number(e):e}function p(e){if(Array.isArray(e))return new o(e.map(p));if(typeof e=="number")return Number.isInteger(e)&&!Object.is(e,-0)?e:new d(e);if(e&&typeof e=="object"){let r=new f;for(let[s,t]of Object.entries(e))r.set(s,p(t));return r}return e??null}function q(e,r){let s=e.globals.get(r);return s!==void 0?s:e.predef.get(r)}var v={"_pgz.resource"(e,r,s){let[t,n]=l("resource",r,s,["kind","name"]),i=e.vm.host.pgz?.resource?.(a(t,"kind"),a(n,"name"));return i===void 0?null:p(i)},"_pgz.cmd"(e,r,s){let[t,n=null]=l("cmd",r,s,["name","?args"]);return e.vm.host.pgz?.cmd?.(a(t,"name"),n===null?[]:_(n)),null},"_pgz.argnames"(e,r,s){let[t]=l("argnames",r,s,["fn"]);return t instanceof c?new o(e.vm.codes[t.code].params.slice()):t instanceof b&&t.fn instanceof c?new o(e.vm.codes[t.fn.code].params.slice()):t instanceof y?new o([]):null},"_pgz.main_get"(e,r,s){let[t]=l("main_get",r,s,["name"]),n=q(e.vm,a(t,"name"));return n===void 0?null:n},"_pgz.main_vars"(e){let r=new f;for(let[s,t]of e.vm.globals)r.set(s,t);return r},"_pgz.install"(e,r,s){let[t]=l("install",r,s,["names"]);if(!(t instanceof f))throw new m("type",{what:"convert",to:"dict",type:"object"});for(let[n,i]of t.entries())e.vm.globals.set(n,i);return null},"_pgz.go"(){return new u({kind:"pgzero"})},"_pgz.next_frame"(e,r,s){let[t=null]=l("next_frame",r,s,["?drawn"]);return new u({kind:"pgzero-frame",drawn:t===!0,running:!0})}},k=["resource","cmd","argnames","main_get","main_vars","install","go","next_frame"];var N=String.raw`
import math


class NoIntersect(Exception):
    pass


_NO = object()


def _num(v):
    return isinstance(v, (int, float))


def _int(v):
    # pg_IntFromObj: ints stay, floats are truncated, anything else fails (None)
    if isinstance(v, int):
        return int(v)
    if isinstance(v, float):
        if v != v or v in (math.inf, -math.inf):
            return -2147483648
        return int(v)
    return None


def _round(v):
    # value assigned to an attribute: a number, rounded half away from zero (C round())
    if isinstance(v, int):
        r = int(v)
    elif isinstance(v, float):
        if v != v:
            return -2147483648
        r = int(v) if v not in (math.inf, -math.inf) else 0
        if v - r >= 0.5:
            r += 1
        elif r - v >= 0.5:
            r -= 1
    else:
        raise TypeError("invalid rect assignment")
    if v > 2147483647 or v < -2147483648:
        raise TypeError("invalid rect assignment, expected value between -2147483648 < x < 2147483647")
    return r


def _round2(v):
    if isinstance(v, tuple) and len(v) == 1:
        return _round2(v[0])
    if not _isseq(v) or len(v) != 2 or not _num(v[0]) or not _num(v[1]):
        raise TypeError("invalid rect assignment")
    return _round(v[0]), _round(v[1])


def _isseq(v):
    return isinstance(v, (tuple, list, str, ZRect, Rect)) or (not isinstance(v, (dict, int, float, set)) and hasattr(v, "__getitem__") and hasattr(v, "__len__"))


def _half(a):
    # C integer division by 2 (towards zero)
    return a // 2 if a >= 0 else -((-a) // 2)


def _i32(v):
    # C int arithmetic wraps around
    return (v + 2147483648) % 4294967296 - 2147483648


def _f32(x):
    # round a float to single precision (round half to even), like a C float
    if x == 0 or x != x or x in (math.inf, -math.inf):
        return float(x)
    a = abs(x)
    e = int(math.floor(math.log2(a)))
    while math.ldexp(1.0, e) > a:
        e -= 1
    while math.ldexp(1.0, e + 1) <= a:
        e += 1
    if e < -126:
        e = -126
    m = round(math.ldexp(a, 23 - e))
    r = math.ldexp(float(m), e - 23)
    if r >= 3.4028235677973366e38:
        r = math.inf
    return r if x > 0 else -r


def _two_ints(args):
    # pg_TwoIntsFromObj: (x, y) or ((x, y),)
    if isinstance(args, tuple) and len(args) == 1:
        return _two_ints(args[0])
    if not _isseq(args) or len(args) != 2:
        return None
    a = _int(args[0])
    b = _int(args[1])
    if a is None or b is None:
        return None
    return a, b


def _rect4(obj):
    # pgRect_FromObject: (x, y, w, h) as ints or None
    if isinstance(obj, Rect):
        return obj._x, obj._y, obj._w, obj._h
    if isinstance(obj, ZRect):
        obj = (obj.x, obj.y, obj.w, obj.h)
    if _isseq(obj):
        n = len(obj)
        if n == 4:
            x = _int(obj[0])
            y = _int(obj[1])
            w = _int(obj[2])
            h = _int(obj[3])
            if x is None or y is None or w is None or h is None:
                return None
            return x, y, w, h
        if n == 2:
            a = obj[0]
            b = obj[1]
            if not _isseq(a) or len(a) != 2 or not _isseq(b) or len(b) != 2:
                return None
            x = _int(a[0])
            y = _int(a[1])
            w = _int(b[0])
            h = _int(b[1])
            if x is None or y is None or w is None or h is None:
                return None
            return x, y, w, h
        if n == 1 and isinstance(obj, tuple):
            return _rect4(obj[0])
    if hasattr(obj, "rect"):
        r = obj.rect
        if callable(r):
            r = r()
        return _rect4(r)
    return None


def _need_rect(obj):
    r = _rect4(obj)
    if r is None:
        raise TypeError("Argument must be rect style object")
    return r


def _intersect(ax, ay, aw, ah, b):
    # _pg_do_rects_intersect: empty rects never collide, negative sizes count from the other edge
    bx, by, bw, bh = b
    if aw == 0 or ah == 0 or bw == 0 or bh == 0:
        return False
    if aw < 0:
        ax += aw
        aw = -aw
    if ah < 0:
        ay += ah
        ah = -ah
    if bw < 0:
        bx += bw
        bw = -bw
    if bh < 0:
        by += bh
        bh = -bh
    return ax < bx + bw and ay < by + bh and ax + aw > bx and ay + ah > by


def _clamped(x, y, w, h, o):
    ox, oy, ow, oh = o
    if w >= ow:
        nx = ox + _half(ow) - _half(w)
    elif x < ox:
        nx = ox
    elif x + w > ox + ow:
        nx = ox + ow - w
    else:
        nx = x
    if h >= oh:
        ny = oy + _half(oh) - _half(h)
    elif y < oy:
        ny = oy
    elif y + h > oy + oh:
        ny = oy + oh - h
    else:
        ny = y
    return nx, ny


def _scale_args(args, kw, name):
    if "scale_by" in kw:
        if len(kw) > 1:
            raise TypeError("The 'scale_by' keyword cannot be combined with other arguments.")
        v = kw["scale_by"]
        if not _isseq(v) or len(v) != 2 or not _num(v[0]) or not _num(v[1]):
            raise TypeError("number pair expected")
        return v[0], v[1]
    for k in kw:
        if k not in ("x", "y"):
            raise TypeError("Float values expected.")
    vals = list(args)
    if "x" in kw:
        if len(vals) > 0:
            raise TypeError("Float values expected.")
        vals.append(kw["x"])
    if "y" in kw:
        if len(vals) > 1:
            raise TypeError("Float values expected.")
        if not vals:
            raise TypeError("Float values expected.")
        vals.append(kw["y"])
    if len(vals) == 0 or len(vals) > 2:
        raise TypeError("Float values expected.")
    for v in vals:
        if not _num(v):
            raise TypeError("Float values expected.")
    return vals[0], (vals[1] if len(vals) > 1 else 0)


def _scaled(x, y, w, h, fx, fy):
    fx = abs(_f32(fx))
    fy = abs(_f32(fy))
    if not fy > 0:
        fy = fx
    nx = _int(_f32(_f32(x + _half(w)) - _f32(_f32(w * fx) / 2)))
    ny = _int(_f32(_f32(y + _half(h)) - _f32(_f32(h * fy) / 2)))
    return nx, ny, _int(_f32(w * fx)), _int(_f32(h * fy))


def _outcode(x, y, rx, ry, rw, rh):
    code = 0
    if y < ry:
        code |= 2
    elif y >= ry + rh:
        code |= 1
    if x < rx:
        code |= 4
    elif x >= rx + rw:
        code |= 8
    return code


def _cdiv(a, b):
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b > 0) else -q


def _clipline(rx, ry, rw, rh, x1, y1, x2, y2):
    # SDL_IntersectRectAndLine (Cohen-Sutherland with integer arithmetic)
    if rw <= 0 or rh <= 0:
        return None
    rx2 = rx + rw - 1
    ry2 = ry + rh - 1
    if rx <= x1 <= rx2 and rx <= x2 <= rx2 and ry <= y1 <= ry2 and ry <= y2 <= ry2:
        return x1, y1, x2, y2
    if (x1 < rx and x2 < rx) or (x1 > rx2 and x2 > rx2) or (y1 < ry and y2 < ry) or (y1 > ry2 and y2 > ry2):
        return None
    if y1 == y2:
        if x1 < rx:
            x1 = rx
        elif x1 > rx2:
            x1 = rx2
        if x2 < rx:
            x2 = rx
        elif x2 > rx2:
            x2 = rx2
        return x1, y1, x2, y2
    if x1 == x2:
        if y1 < ry:
            y1 = ry
        elif y1 > ry2:
            y1 = ry2
        if y2 < ry:
            y2 = ry
        elif y2 > ry2:
            y2 = ry2
        return x1, y1, x2, y2
    c1 = _outcode(x1, y1, rx, ry, rw, rh)
    c2 = _outcode(x2, y2, rx, ry, rw, rh)
    x = 0
    y = 0
    while c1 or c2:
        if c1 & c2:
            return None
        c = c1 if c1 else c2
        if c & 2:
            y = ry
            x = x1 + _cdiv((x2 - x1) * (y - y1), y2 - y1)
        elif c & 1:
            y = ry2
            x = x1 + _cdiv((x2 - x1) * (y - y1), y2 - y1)
        elif c & 4:
            x = rx
            y = y1 + _cdiv((y2 - y1) * (x - x1), x2 - x1)
        elif c & 8:
            x = rx2
            y = y1 + _cdiv((y2 - y1) * (x - x1), x2 - x1)
        if c1:
            x1 = x
            y1 = y
            c1 = _outcode(x, y, rx, ry, rw, rh)
        else:
            x2 = x
            y2 = y
            c2 = _outcode(x, y, rx, ry, rw, rh)
    return x1, y1, x2, y2


def _four_ints(obj):
    n = len(obj) if _isseq(obj) else -1
    if n == 2:
        a = _two_ints(obj[0])
        if a is None:
            raise TypeError("number pair expected for first argument")
        b = _two_ints(obj[1])
        if b is None:
            raise TypeError("number pair expected for second argument")
        return a[0], a[1], b[0], b[1]
    if n == 4:
        out = []
        for i, word in enumerate(("first", "second", "third", "fourth")):
            v = _int(obj[i])
            if v is None:
                raise TypeError("number expected for " + word + " argument")
            out.append(v)
        return tuple(out)
    raise TypeError("sequence argument takes 2 or 4 items (" + str(n) + " given)")


class Rect:
    """A rectangle with integer coordinates (pygame.Rect)."""

    __hash__ = None

    def __init__(self, *args):
        r = _rect4(args)
        if r is None:
            raise TypeError("Argument must be rect style object")
        self._x, self._y, self._w, self._h = r

    def _new(self, x, y, w, h):
        return self.__class__(x, y, w, h)

    # ----- attributes -----
    def _get_x(self):
        return self._x

    def _set_x(self, v):
        self._x = _round(v)

    def _get_y(self):
        return self._y

    def _set_y(self, v):
        self._y = _round(v)

    def _get_w(self):
        return self._w

    def _set_w(self, v):
        self._w = _round(v)

    def _get_h(self):
        return self._h

    def _set_h(self, v):
        self._h = _round(v)

    x = property(_get_x, _set_x)
    left = property(_get_x, _set_x)
    y = property(_get_y, _set_y)
    top = property(_get_y, _set_y)
    w = property(_get_w, _set_w)
    width = property(_get_w, _set_w)
    h = property(_get_h, _set_h)
    height = property(_get_h, _set_h)

    @property
    def right(self):
        return self._x + self._w

    @right.setter
    def right(self, v):
        self._x = _round(v) - self._w

    @property
    def bottom(self):
        return self._y + self._h

    @bottom.setter
    def bottom(self, v):
        self._y = _round(v) - self._h

    @property
    def centerx(self):
        return self._x + (self._w >> 1)

    @centerx.setter
    def centerx(self, v):
        self._x = _round(v) - (self._w >> 1)

    @property
    def centery(self):
        return self._y + (self._h >> 1)

    @centery.setter
    def centery(self, v):
        self._y = _round(v) - (self._h >> 1)

    @property
    def topleft(self):
        return (self._x, self._y)

    @topleft.setter
    def topleft(self, v):
        self._x, self._y = _round2(v)

    @property
    def topright(self):
        return (self._x + self._w, self._y)

    @topright.setter
    def topright(self, v):
        a, b = _round2(v)
        self._x = a - self._w
        self._y = b

    @property
    def bottomleft(self):
        return (self._x, self._y + self._h)

    @bottomleft.setter
    def bottomleft(self, v):
        a, b = _round2(v)
        self._x = a
        self._y = b - self._h

    @property
    def bottomright(self):
        return (self._x + self._w, self._y + self._h)

    @bottomright.setter
    def bottomright(self, v):
        a, b = _round2(v)
        self._x = a - self._w
        self._y = b - self._h

    @property
    def midtop(self):
        return (self._x + (self._w >> 1), self._y)

    @midtop.setter
    def midtop(self, v):
        a, b = _round2(v)
        self._x = a - (self._w >> 1)
        self._y = b

    @property
    def midleft(self):
        return (self._x, self._y + (self._h >> 1))

    @midleft.setter
    def midleft(self, v):
        a, b = _round2(v)
        self._x = a
        self._y = b - (self._h >> 1)

    @property
    def midbottom(self):
        return (self._x + (self._w >> 1), self._y + self._h)

    @midbottom.setter
    def midbottom(self, v):
        a, b = _round2(v)
        self._x = a - (self._w >> 1)
        self._y = b - self._h

    @property
    def midright(self):
        return (self._x + self._w, self._y + (self._h >> 1))

    @midright.setter
    def midright(self, v):
        a, b = _round2(v)
        self._x = a - self._w
        self._y = b - (self._h >> 1)

    @property
    def center(self):
        return (self._x + (self._w >> 1), self._y + (self._h >> 1))

    @center.setter
    def center(self, v):
        a, b = _round2(v)
        self._x = a - (self._w >> 1)
        self._y = b - (self._h >> 1)

    @property
    def size(self):
        return (self._w, self._h)

    @size.setter
    def size(self, v):
        self._w, self._h = _round2(v)

    # ----- sequence protocol, comparison -----
    def __repr__(self):
        return "<rect(%d, %d, %d, %d)>" % (self._x, self._y, self._w, self._h)

    def __len__(self):
        return 4

    def __iter__(self):
        return iter((self._x, self._y, self._w, self._h))

    def __getitem__(self, i):
        if isinstance(i, slice):
            return [self._x, self._y, self._w, self._h][i]
        if not isinstance(i, int):
            raise TypeError("Invalid Rect slice")
        if i < -4 or i > 3:
            raise IndexError("Invalid rect Index")
        return (self._x, self._y, self._w, self._h)[i]

    def __setitem__(self, i, v):
        vals = [self._x, self._y, self._w, self._h]
        if isinstance(i, slice):
            idx = list(range(4))[i]
            if _int(v) is not None:
                for k in idx:
                    vals[k] = _int(v)
            elif _isseq(v):
                if len(v) != len(idx):
                    raise TypeError("Expected a length " + str(len(idx)) + " sequence")
                for k, item in zip(idx, v):
                    n = _int(item)
                    if n is None:
                        raise TypeError("Expected an integer between -2147483648 and 2147483647")
                    vals[k] = n
            else:
                raise TypeError("Expected an integer or sequence")
        elif isinstance(i, int):
            if i < -4 or i > 3:
                raise IndexError("Invalid rect Index")
            n = _int(v)
            if n is None:
                raise TypeError("Must assign numeric values")
            vals[i] = n
        else:
            raise TypeError("Invalid Rect slice")
        self._x, self._y, self._w, self._h = vals

    def __bool__(self):
        return self._w != 0 and self._h != 0

    def __contains__(self, other):
        if isinstance(other, int):
            return other == self._x or other == self._y or other == self._w or other == self._h
        r = _rect4(other)
        if r is None:
            raise TypeError("'in <pygame.Rect>' requires rect style object or int as left operand")
        return self._contains(r)

    def _cmp(self, other):
        o = _rect4(other)
        if o is None:
            return None
        a = (self._x, self._y, self._w, self._h)
        return -1 if a < o else (1 if a > o else 0)

    def __eq__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c == 0

    def __ne__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c != 0

    def __lt__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c < 0

    def __le__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c <= 0

    def __gt__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c > 0

    def __ge__(self, other):
        c = self._cmp(other)
        return NotImplemented if c is None else c >= 0

    # ----- methods -----
    def copy(self):
        return self._new(self._x, self._y, self._w, self._h)

    __copy__ = copy

    def normalize(self):
        if self._w < 0:
            self._x += self._w
            self._w = -self._w
        if self._h < 0:
            self._y += self._h
            self._h = -self._h

    def move(self, *args):
        d = _two_ints(args)
        if d is None:
            raise TypeError("argument must contain two numbers")
        return self._new(self._x + d[0], self._y + d[1], self._w, self._h)

    def move_ip(self, *args):
        d = _two_ints(args)
        if d is None:
            raise TypeError("argument must contain two numbers")
        self._x += d[0]
        self._y += d[1]

    def inflate(self, *args):
        d = _two_ints(args)
        if d is None:
            raise TypeError("argument must contain two numbers")
        return self._new(self._x - _half(d[0]), self._y - _half(d[1]), self._w + d[0], self._h + d[1])

    def inflate_ip(self, *args):
        d = _two_ints(args)
        if d is None:
            raise TypeError("argument must contain two numbers")
        self._x -= _half(d[0])
        self._y -= _half(d[1])
        self._w += d[0]
        self._h += d[1]

    def scale_by(self, *args, **kw):
        fx, fy = _scale_args(args, kw, "scale_by")
        return self._new(*_scaled(self._x, self._y, self._w, self._h, fx, fy))

    def scale_by_ip(self, *args, **kw):
        fx, fy = _scale_args(args, kw, "scale_by_ip")
        self._x, self._y, self._w, self._h = _scaled(self._x, self._y, self._w, self._h, fx, fy)

    def update(self, *args):
        self._x, self._y, self._w, self._h = _need_rect(args)

    def _unioned(self, o):
        x = min(self._x, o[0])
        y = min(self._y, o[1])
        return x, y, max(self._x + self._w, o[0] + o[2]) - x, max(self._y + self._h, o[1] + o[3]) - y

    def union(self, *args):
        return self._new(*self._unioned(_need_rect(args)))

    def union_ip(self, *args):
        self._x, self._y, self._w, self._h = self._unioned(_need_rect(args))

    def _unionall(self, rects):
        if not _isseq(rects):
            raise TypeError("Argument must be a sequence of rectstyle objects.")
        l = self._x
        t = self._y
        r = self._x + self._w
        b = self._y + self._h
        for obj in rects:
            o = _rect4(obj)
            if o is None:
                raise TypeError("Argument must be a sequence of rectstyle objects.")
            l = min(l, o[0])
            t = min(t, o[1])
            r = max(r, o[0] + o[2])
            b = max(b, o[1] + o[3])
        return l, t, r - l, b - t

    def unionall(self, rect):
        return self._new(*self._unionall(rect))

    def unionall_ip(self, rects):
        self._x, self._y, self._w, self._h = self._unionall(rects)

    def clamp(self, *args):
        nx, ny = _clamped(self._x, self._y, self._w, self._h, _need_rect(args))
        return self._new(nx, ny, self._w, self._h)

    def clamp_ip(self, *args):
        self._x, self._y = _clamped(self._x, self._y, self._w, self._h, _need_rect(args))

    def clip(self, *args):
        bx, by, bw, bh = _need_rect(args)
        ax = self._x
        ay = self._y
        aw = self._w
        ah = self._h
        if ax >= bx and ax < bx + bw:
            x = ax
        elif bx >= ax and bx < ax + aw:
            x = bx
        else:
            return self._new(ax, ay, 0, 0)
        if ax + aw > bx and ax + aw <= bx + bw:
            w = ax + aw - x
        elif bx + bw > ax and bx + bw <= ax + aw:
            w = bx + bw - x
        else:
            return self._new(ax, ay, 0, 0)
        if ay >= by and ay < by + bh:
            y = ay
        elif by >= ay and by < ay + ah:
            y = by
        else:
            return self._new(ax, ay, 0, 0)
        if ay + ah > by and ay + ah <= by + bh:
            h = ay + ah - y
        elif by + bh > ay and by + bh <= ay + ah:
            h = by + bh - y
        else:
            return self._new(ax, ay, 0, 0)
        return self._new(x, y, w, h)

    def clipline(self, *args, **kw):
        if kw:
            if "first_coordinate" in kw and "second_coordinate" in kw:
                if len(kw) > 2:
                    raise TypeError("Only 2 keyword argument can be passed when using 'first_coordinate' and 'second_coordinate'")
                args = args + (kw["first_coordinate"], kw["second_coordinate"])
            elif "rect_arg" in kw:
                if len(kw) > 1:
                    raise TypeError("Only 1 keyword argument can be passed when using 'rect_arg")
                args = args + (_four_ints(kw["rect_arg"]),)
            else:
                args = args + tuple(kw[k] for k in ("x1", "x2", "x3", "x4") if k in kw)
        if len(args) == 1:
            x1, y1, x2, y2 = _four_ints(args[0])
        elif len(args) == 2:
            a = _two_ints(args[0])
            if a is None:
                raise TypeError("number pair expected for first argument")
            b = _two_ints(args[1])
            if b is None:
                raise TypeError("number pair expected for second argument")
            x1, y1, x2, y2 = a[0], a[1], b[0], b[1]
        elif len(args) == 4:
            vals = []
            for i, word in enumerate(("first", "second", "third", "fourth")):
                v = _int(args[i])
                if v is None:
                    raise TypeError("number expected for " + word + " argument")
                vals.append(v)
            x1, y1, x2, y2 = vals
        elif len(args) == 3:
            raise TypeError("clipline() takes 1, 2, or 4 arguments (3 given)")
        else:
            raise TypeError("function takes at most 4 arguments (" + str(len(args)) + " given)")
        rx = self._x
        ry = self._y
        rw = self._w
        rh = self._h
        if rw < 0:
            rx += rw
            rw = -rw
        if rh < 0:
            ry += rh
            rh = -rh
        r = _clipline(rx, ry, rw, rh, x1, y1, x2, y2)
        if r is None:
            return ()
        return ((r[0], r[1]), (r[2], r[3]))

    def fit(self, *args):
        o = _need_rect(args)
        xr = _f32(float(self._w) / o[2]) if o[2] else (math.inf if self._w > 0 else (-math.inf if self._w < 0 else math.nan))
        yr = _f32(float(self._h) / o[3]) if o[3] else (math.inf if self._h > 0 else (-math.inf if self._h < 0 else math.nan))
        m = xr if xr > yr else yr
        w = _int(_f32(self._w / m)) if m else -2147483648
        h = _int(_f32(self._h / m)) if m else -2147483648
        return self._new(_i32(o[0] + _half(_i32(o[2] - w))), _i32(o[1] + _half(_i32(o[3] - h))), w, h)

    def _contains(self, o):
        x = self._x
        y = self._y
        return (x <= o[0] and y <= o[1] and x + self._w >= o[0] + o[2] and y + self._h >= o[1] + o[3]
                and x + self._w > o[0] and y + self._h > o[1])

    def contains(self, *args):
        return self._contains(_need_rect(args))

    def collidepoint(self, a=_NO, b=_NO):
        if b is _NO:
            p = _two_ints(a) if a is not _NO else None
        else:
            p = _two_ints((a, b))
        if p is None:
            raise TypeError("argument must contain two numbers")
        x = self._x
        y = self._y
        return x <= p[0] < x + self._w and y <= p[1] < y + self._h

    def colliderect(self, a=_NO, b=_NO, c=_NO, d=_NO):
        if b is _NO and a is not _NO:
            if a.__class__ is Rect:
                bx = a._x
                by = a._y
                bw = a._w
                bh = a._h
            else:
                o = _rect4(a)
                if o is None:
                    raise TypeError("Invalid rect, all 4 fields must be numeric")
                bx, by, bw, bh = o
        else:
            args = tuple(v for v in (a, b, c, d) if v is not _NO)
            n = len(args)
            if n == 2:
                p = _two_ints(args[0])
                q = _two_ints(args[1])
                if p is None or q is None:
                    raise TypeError("Invalid rect, all 4 fields must be numeric")
                bx, by, bw, bh = p[0], p[1], q[0], q[1]
            elif n == 4:
                vals = []
                for i, ch in enumerate("xywh"):
                    v = _int(args[i])
                    if v is None:
                        raise TypeError("Invalid " + ch + " value for rect, must be numeric")
                    vals.append(v)
                bx, by, bw, bh = vals
            else:
                raise ValueError("Incorrect arguments number, must be either 1, 2 or 4")
        aw = self._w
        ah = self._h
        if aw > 0 and ah > 0 and bw > 0 and bh > 0:
            ax = self._x
            ay = self._y
            return ax < bx + bw and ay < by + bh and ax + aw > bx and ay + ah > by
        return _intersect(self._x, self._y, aw, ah, (bx, by, bw, bh))

    def collidelist(self, rects):
        if not _isseq(rects):
            raise TypeError("Argument must be a sequence of rectstyle objects.")
        x = self._x
        y = self._y
        w = self._w
        h = self._h
        i = 0
        for obj in rects:
            o = (obj._x, obj._y, obj._w, obj._h) if obj.__class__ is Rect else _rect4(obj)
            if o is None:
                raise TypeError("Argument must be a sequence of rectstyle objects.")
            if _intersect(x, y, w, h, o):
                return i
            i += 1
        return -1

    def collidelistall(self, rects):
        if not _isseq(rects):
            raise TypeError("Argument must be a sequence of rectstyle objects.")
        out = []
        x = self._x
        y = self._y
        w = self._w
        h = self._h
        i = 0
        for obj in rects:
            o = (obj._x, obj._y, obj._w, obj._h) if obj.__class__ is Rect else _rect4(obj)
            if o is None:
                raise TypeError("Argument must be a sequence of rectstyle objects.")
            if _intersect(x, y, w, h, o):
                out.append(i)
            i += 1
        return out

    def _objrect(self, obj, key):
        if key is not None:
            o = _rect4(key(obj))
            if o is None:
                raise TypeError("Key function must return rect or rect-like objects")
        else:
            o = _rect4(obj)
            if o is None:
                raise TypeError("Sequence must contain rect or rect-like objects")
        return o

    def collideobjects(self, objects, key=None):
        if not _isseq(objects):
            raise TypeError("Argument must be a sequence of objects.")
        if key is not None and not callable(key):
            raise TypeError("Key function must be callable with one argument.")
        for obj in objects:
            if _intersect(self._x, self._y, self._w, self._h, self._objrect(obj, key)):
                return obj
        return None

    def collideobjectsall(self, objects, key=None):
        if not _isseq(objects):
            raise TypeError("Argument must be a sequence of objects.")
        if key is not None and not callable(key):
            raise TypeError("Key function must be callable with one argument.")
        return [obj for obj in objects if _intersect(self._x, self._y, self._w, self._h, self._objrect(obj, key))]

    def collidedict(self, rect_dict, values=0):
        if not isinstance(rect_dict, dict):
            raise TypeError("first argument must be a dict")
        for k, v in rect_dict.items():
            o = _rect4(v if values else k)
            if o is None:
                raise TypeError("dict must have rectstyle " + ("values" if values else "keys"))
            if _intersect(self._x, self._y, self._w, self._h, o):
                return (k, v)
        return None

    def collidedictall(self, rect_dict, values=0):
        if not isinstance(rect_dict, dict):
            raise TypeError("first argument must be a dict")
        out = []
        for k, v in rect_dict.items():
            o = _rect4(v if values else k)
            if o is None:
                raise TypeError("dict must have rectstyle " + ("values" if values else "keys"))
            if _intersect(self._x, self._y, self._w, self._h, o):
                out.append((k, v))
        return out


RECT_CLASSES = (Rect,)


class ZRect:
    """A rectangle whose coordinates may be floats (pgzero.rect.ZRect)."""

    _item_mapping = dict(enumerate("xywh"))

    def __init__(self, *args):
        if len(args) == 1:
            args = tuple(self._handle_one_arg(args[0]))
        if len(args) == 4:
            self.x, self.y, self.w, self.h = args
        elif len(args) == 2:
            (self.x, self.y), (self.w, self.h) = args
        elif len(args) == 1:
            self.x, self.y, self.w, self.h = args[0]
        else:
            raise NameError("name 'cls' is not defined")
        self.rect = self

    def _handle_one_arg(self, arg):
        if isinstance(arg, ZRect):
            return arg.x, arg.y, arg.w, arg.h
        if isinstance(arg, Rect):
            return arg._x, arg._y, arg._w, arg._h
        if hasattr(arg, "rect"):
            rectobj = arg.rect
            if callable(rectobj):
                rectobj = rectobj()
            return self._handle_one_arg(rectobj)
        return arg

    def __repr__(self):
        return "<%s (x: %s, y: %s, w: %s, h: %s)>" % (self.__class__.__name__, self.x, self.y, self.w, self.h)

    def copy(self):
        return self.__class__(self.x, self.y, self.w, self.h)

    __copy__ = copy

    def __len__(self):
        return 4

    def __getitem__(self, item):
        if item not in self._item_mapping:
            raise IndexError
        return getattr(self, self._item_mapping[item])

    def __setitem__(self, item, value):
        if item not in self._item_mapping:
            raise IndexError
        raise TypeError("setattr expected 3 arguments, got 2")

    def __bool__(self):
        return self.w != 0 and self.h != 0

    def __iter__(self):
        return iter((self.x, self.y, self.w, self.h))

    def __hash__(self):
        raise TypeError("ZRect instances may not be used as dictionary keys")

    def _key(self, other):
        r = self.__class__(*other)
        return (r.x, r.y, r.w, r.h)

    def __eq__(self, *other):
        return (self.x, self.y, self.w, self.h) == self._key(other)

    def __ne__(self, *other):
        return (self.x, self.y, self.w, self.h) != self._key(other)

    def __lt__(self, *other):
        return (self.x, self.y, self.w, self.h) < self._key(other)

    def __gt__(self, *other):
        return (self.x, self.y, self.w, self.h) > self._key(other)

    def __le__(self, *other):
        return (self.x, self.y, self.w, self.h) <= self._key(other)

    def __ge__(self, *other):
        return (self.x, self.y, self.w, self.h) >= self._key(other)

    def __contains__(self, other):
        if len(other) == 2:
            return self.collidepoint(*other)
        else:
            return self.contains(*other)

    def _get_width(self):
        return self.w

    def _set_width(self, width):
        self.w = width

    width = property(_get_width, _set_width)

    def _get_height(self):
        return self.h

    def _set_height(self, height):
        self.h = height

    height = property(_get_height, _set_height)

    def _get_top(self):
        return self.y

    def _set_top(self, top):
        self.y = top

    top = property(_get_top, _set_top)

    def _get_left(self):
        return self.x

    def _set_left(self, left):
        self.x = left

    left = property(_get_left, _set_left)

    @property
    def right(self):
        return self.x + self.w

    @right.setter
    def right(self, right):
        self.x = right - self.w

    @property
    def bottom(self):
        return self.y + self.h

    @bottom.setter
    def bottom(self, bottom):
        self.y = bottom - self.h

    @property
    def centerx(self):
        return self.x + (self.w / 2)

    @centerx.setter
    def centerx(self, centerx):
        self.x = centerx - (self.w / 2)

    @property
    def centery(self):
        return self.y + (self.h / 2)

    @centery.setter
    def centery(self, centery):
        self.y = centery - (self.h / 2)

    @property
    def topleft(self):
        return self.x, self.y

    @topleft.setter
    def topleft(self, topleft):
        self.x, self.y = topleft

    @property
    def topright(self):
        return self.x + self.w, self.y

    @topright.setter
    def topright(self, topright):
        x, y = topright
        self.x = x - self.w
        self.y = y

    @property
    def bottomleft(self):
        return self.x, self.y + self.h

    @bottomleft.setter
    def bottomleft(self, bottomleft):
        x, y = bottomleft
        self.x = x
        self.y = y - self.h

    @property
    def bottomright(self):
        return self.x + self.w, self.y + self.h

    @bottomright.setter
    def bottomright(self, bottomright):
        x, y = bottomright
        self.x = x - self.w
        self.y = y - self.h

    @property
    def midtop(self):
        return self.x + self.w / 2, self.y

    @midtop.setter
    def midtop(self, midtop):
        x, y = midtop
        self.x = x - self.w / 2
        self.y = y

    @property
    def midleft(self):
        return self.x, self.y + self.h / 2

    @midleft.setter
    def midleft(self, midleft):
        x, y = midleft
        self.x = x
        self.y = y - self.h / 2

    @property
    def midbottom(self):
        return self.x + self.w / 2, self.y + self.h

    @midbottom.setter
    def midbottom(self, midbottom):
        x, y = midbottom
        self.x = x - self.w / 2
        self.y = y - self.h

    @property
    def midright(self):
        return self.x + self.w, self.y + self.h / 2

    @midright.setter
    def midright(self, midright):
        x, y = midright
        self.x = x - self.w
        self.y = y - self.h / 2

    @property
    def center(self):
        return self.x + self.w / 2, self.y + self.h / 2

    @center.setter
    def center(self, center):
        x, y = center
        self.x = x - self.w / 2
        self.y = y - self.h / 2

    @property
    def size(self):
        return self.w, self.h

    @size.setter
    def size(self, size):
        self.w, self.h = size

    def move(self, x, y):
        return self.__class__(self.x + x, self.y + y, self.w, self.h)

    def move_ip(self, x, y):
        self.x += x
        self.y += y

    def _inflated(self, x, y):
        return self.x - x / 2, self.y - y / 2, self.w + x, self.h + y

    def inflate(self, x, y):
        return self.__class__(*self._inflated(x, y))

    def inflate_ip(self, x, y):
        self.x, self.y, self.w, self.h = self._inflated(x, y)

    def _clamped(self, *other):
        rect = self.__class__(*other)
        if self.w >= rect.w:
            x = rect.x + rect.w / 2 - self.w / 2
        elif self.x < rect.x:
            x = rect.x
        elif self.x + self.w > rect.x + rect.w:
            x = rect.x + rect.w - self.w
        else:
            x = self.x
        if self.h >= rect.h:
            y = rect.y + rect.h / 2 - self.h / 2
        elif self.y < rect.y:
            y = rect.y
        elif self.y + self.h > rect.y + rect.h:
            y = rect.y + rect.h - self.h
        else:
            y = self.y
        return x, y

    def clamp(self, *other):
        rect = self.__class__(*other)
        x, y = self._clamped(rect)
        return self.__class__(x, y, self.w, self.h)

    def clamp_ip(self, *other):
        rect = self.__class__(*other)
        self.x, self.y = self._clamped(rect)

    def _clipped(self, *other):
        rect = self.__class__(*other)
        if self.x >= rect.x and self.x < (rect.x + rect.w):
            x = self.x
        elif rect.x >= self.x and rect.x < (self.x + self.w):
            x = rect.x
        else:
            raise NoIntersect
        if (self.x + self.w) > rect.x and (self.x + self.w) <= (rect.x + rect.w):
            w = self.x + self.w - x
        elif (rect.x + rect.w) > self.x and (rect.x + rect.w) <= (self.x + self.w):
            w = rect.x + rect.w - x
        else:
            raise NoIntersect
        if self.y >= rect.y and self.y < (rect.y + rect.h):
            y = self.y
        elif rect.y >= self.y and rect.y < (self.y + self.h):
            y = rect.y
        else:
            raise NoIntersect
        if (self.y + self.h) > rect.y and (self.y + self.h) <= (rect.y + rect.h):
            h = self.y + self.h - y
        elif (rect.y + rect.h) > self.y and (rect.y + rect.h) <= (self.y + self.h):
            h = rect.y + rect.h - y
        else:
            raise NoIntersect
        return x, y, w, h

    def clip(self, *other):
        rect = self.__class__(*other)
        try:
            x, y, w, h = self._clipped(rect)
        except NoIntersect:
            x, y, w, h = self.x, self.y, 0, 0
        return self.__class__(x, y, w, h)

    def clip_ip(self, *other):
        rect = self.__class__(*other)
        try:
            self.x, self.y, self.w, self.h = self._clipped(rect)
        except NoIntersect:
            self.x, self.y, self.w, self.h = self.x, self.y, 0, 0

    def _unioned(self, *other):
        rect = self.__class__(*other)
        x = min(self.x, rect.x)
        y = min(self.y, rect.y)
        w = max(self.x + self.w, rect.x + rect.w) - x
        h = max(self.y + self.h, rect.y + rect.h) - y
        return x, y, w, h

    def union(self, *other):
        rect = self.__class__(*other)
        return self.__class__(*self._unioned(rect))

    def union_ip(self, *other):
        rect = self.__class__(*other)
        self.x, self.y, self.w, self.h = self._unioned(rect)

    def _unionalled(self, others):
        allrects = [self] + [self.__class__(other) for other in others]
        x = min(r.x for r in allrects)
        y = min(r.y for r in allrects)
        w = max(r.x + r.w for r in allrects) - x
        h = max(r.y + r.h for r in allrects) - y
        return x, y, w, h

    def unionall(self, others):
        return self.__class__(*self._unionalled(others))

    def unionall_ip(self, others):
        self.x, self.y, self.w, self.h = self._unionalled(others)

    def fit(self, *other):
        rect = self.__class__(*other)
        ratio = max(self.w / rect.w, self.h / rect.h)
        w = self.w / ratio
        h = self.h / ratio
        x = rect.x + (rect.w - w) / 2
        y = rect.y + (rect.h - h) / 2
        return self.__class__(x, y, w, h)

    def normalize(self):
        if self.w < 0:
            self.x += self.w
            self.w = abs(self.w)
        if self.h < 0:
            self.y += self.h
            self.h = abs(self.h)

    def contains(self, *other):
        rect = self.__class__(*other)
        return (
            self.x <= rect.x and
            self.y <= rect.y and
            self.x + self.w >= rect.x + rect.w and
            self.y + self.h >= rect.y + rect.h and
            self.x + self.w > rect.x and
            self.y + self.h > rect.y
        )

    def collidepoint(self, *args):
        if len(args) == 1:
            x, y = args[0]
        else:
            x, y = args
        return (
            self.x <= x < (self.x + self.w) and
            self.y <= y < (self.y + self.h)
        )

    def colliderect(self, a=_NO, b=_NO, c=_NO, d=_NO):
        if b is _NO and a is not _NO and a.__class__ is ZRect:
            ox = a.x
            oy = a.y
            ow = a.w
            oh = a.h
        else:
            rect = self.__class__(*[v for v in (a, b, c, d) if v is not _NO])
            ox, oy, ow, oh = rect.x, rect.y, rect.w, rect.h
        x = self.x
        y = self.y
        return x < ox + ow and y < oy + oh and x + self.w > ox and y + self.h > oy

    def collidelist(self, others):
        for n, other in enumerate(others):
            if self.colliderect(other):
                return n
        else:
            return -1

    def collidelistall(self, others):
        return [n for n, other in enumerate(others) if self.colliderect(other)]

    def collidedict(self, dict, use_values=True):
        for k, v in dict.items():
            if self.colliderect(v if use_values else k):
                return k, v

    def collidedictall(self, dict, use_values=True):
        return [(k, v) for (k, v) in dict.items() if self.colliderect(v if use_values else k)]


RECT_CLASSES = (Rect, ZRect)
`;var E=String.raw`
_DATA = """
aliceblue:f0f8ff antiquewhite:faebd7 antiquewhite1:ffefdb antiquewhite2:eedfcc antiquewhite3:cdc0b0
antiquewhite4:8b8378 aqua:00ffff aquamarine:7fffd4 aquamarine1:7fffd4 aquamarine2:76eec6 aquamarine3:66cdaa
aquamarine4:458b74 azure:f0ffff azure1:f0ffff azure3:c1cdcd azure2:e0eeee azure4:838b8b beige:f5f5dc
bisque:ffe4c4 bisque1:ffe4c4 bisque2:eed5b7 bisque3:cdb79e bisque4:8b7d6b black:000000 blanchedalmond:ffebcd
blue:0000ff blue1:0000ff blue2:0000ee blue3:0000cd blue4:00008b blueviolet:8a2be2 brown:a52a2a brown1:ff4040
brown2:ee3b3b brown3:cd3333 brown4:8b2323 burlywood:deb887 burlywood1:ffd39b burlywood2:eec591
burlywood3:cdaa7d burlywood4:8b7355 cadetblue:5f9ea0 cadetblue1:98f5ff cadetblue2:8ee5ee cadetblue3:7ac5cd
cadetblue4:53868b chartreuse:7fff00 chartreuse1:7fff00 chartreuse2:76ee00 chartreuse3:66cd00
chartreuse4:458b00 chocolate:d2691e chocolate1:ff7f24 chocolate2:ee7621 chocolate3:cd661d chocolate4:8b4513
coral:ff7f50 coral1:ff7256 coral2:ee6a50 coral3:cd5b45 coral4:8b3e2f cornflowerblue:6495ed cornsilk:fff8dc
cornsilk1:fff8dc cornsilk2:eee8cd cornsilk3:cdc8b1 cornsilk4:8b8878 crimson:dc143c cyan:00ffff cyan1:00ffff
cyan2:00eeee cyan3:00cdcd cyan4:008b8b darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b
darkgoldenrod1:ffb90f darkgoldenrod2:eead0e darkgoldenrod3:cd950c darkgoldenrod4:8b6508 darkgray:a9a9a9
darkgreen:006400 darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkolivegreen1:caff70
darkolivegreen2:bcee68 darkolivegreen3:a2cd5a darkolivegreen4:6e8b3d darkorange:ff8c00 darkorange1:ff7f00
darkorange2:ee7600 darkorange3:cd6600 darkorange4:8b4500 darkorchid:9932cc darkorchid1:bf3eff
darkorchid2:b23aee darkorchid3:9a32cd darkorchid4:68228b darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f
darkseagreen1:c1ffc1 darkseagreen2:b4eeb4 darkseagreen3:9bcd9b darkseagreen4:698b69 darkslateblue:483d8b
darkslategray:2f4f4f darkslategray1:97ffff darkslategray2:8deeee darkslategray3:79cdcd darkslategray4:528b8b
darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deeppink1:ff1493 deeppink2:ee1289 deeppink3:cd1076
deeppink4:8b0a50 deepskyblue:00bfff deepskyblue1:00bfff deepskyblue2:00b2ee deepskyblue3:009acd
deepskyblue4:00688b dimgray:696969 dodgerblue:1e90ff dodgerblue1:1e90ff dodgerblue2:1c86ee dodgerblue3:1874cd
dodgerblue4:104e8b firebrick:b22222 firebrick1:ff3030 firebrick2:ee2c2c firebrick3:cd2626 firebrick4:8b1a1a
floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700
gold1:ffd700 gold2:eec900 gold3:cdad00 gold4:8b7500 goldenrod:daa520 goldenrod1:ffc125 goldenrod2:eeb422
goldenrod3:cd9b1d goldenrod4:8b6914 gray:bebebe green:00ff00 green1:00ff00 green2:00ee00 green3:00cd00
green4:008b00 greenyellow:adff2f honeydew:f0fff0 honeydew1:f0fff0 honeydew2:e0eee0 honeydew3:c1cdc1
honeydew4:838b83 hotpink:ff69b4 hotpink1:ff6eb4 hotpink2:ee6aa7 hotpink3:cd6090 hotpink4:8b3a62
indianred:cd5c5c indianred1:ff6a6a indianred2:ee6363 indianred3:cd5555 indianred4:8b3a3a indigo:4b0082
ivory:fffff0 ivory1:fffff0 ivory2:eeeee0 ivory3:cdcdc1 ivory4:8b8b83 khaki:f0e68c khaki1:fff68f khaki2:eee685
khaki3:cdc673 khaki4:8b864e lavender:e6e6fa lavenderblush:fff0f5 lavenderblush1:fff0f5 lavenderblush2:eee0e5
lavenderblush3:cdc1c5 lavenderblush4:8b8386 lawngreen:7cfc00 lemonchiffon:fffacd lemonchiffon1:fffacd
lemonchiffon2:eee9bf lemonchiffon3:cdc9a5 lemonchiffon4:8b8970 lightblue:add8e6 lightblue1:bfefff
lightblue2:b2dfee lightblue3:9ac0cd lightblue4:68838b lightcoral:f08080 lightcyan:e0ffff lightcyan1:e0ffff
lightcyan2:d1eeee lightcyan3:b4cdcd lightcyan4:7a8b8b lightgoldenrod:eedd82 lightgoldenrod1:ffec8b
lightgoldenrod2:eedc82 lightgoldenrod3:cdbe70 lightgoldenrod4:8b814c lightgoldenrodyellow:fafad2
lightgray:d3d3d3 lightgreen:90ee90 lightpink:ffb6c1 lightpink1:ffaeb9 lightpink2:eea2ad lightpink3:cd8c95
lightpink4:8b5f65 lightsalmon:ffa07a lightsalmon1:ffa07a lightsalmon2:ee9572 lightsalmon3:cd8162
lightsalmon4:8b5742 lightseagreen:20b2aa lightskyblue:87cefa lightskyblue1:b0e2ff lightskyblue2:a4d3ee
lightskyblue3:8db6cd lightskyblue4:607b8b lightslateblue:8470ff lightslategray:778899 lightsteelblue:b0c4de
lightsteelblue1:cae1ff lightsteelblue2:bcd2ee lightsteelblue3:a2b5cd lightsteelblue4:6e7b8b lightyellow:ffffe0
lightyellow1:ffffe0 lightyellow2:eeeed1 lightyellow3:cdcdb4 lightyellow4:8b8b7a linen:faf0e6 lime:00ff00
limegreen:32cd32 magenta:ff00ff magenta1:ff00ff magenta2:ee00ee magenta3:cd00cd magenta4:8b008b maroon:b03060
maroon1:ff34b3 maroon2:ee30a7 maroon3:cd2990 maroon4:8b1c62 mediumaquamarine:66cdaa mediumblue:0000cd
mediumorchid:ba55d3 mediumorchid1:e066ff mediumorchid2:d15fee mediumorchid3:b452cd mediumorchid4:7a378b
mediumpurple:9370db mediumpurple1:ab82ff mediumpurple2:9f79ee mediumpurple3:8968cd mediumpurple4:5d478b
mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc
mediumvioletred:c71585 midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 mistyrose1:ffe4e1
mistyrose2:eed5d2 mistyrose3:cdb7b5 mistyrose4:8b7d7b moccasin:ffe4b5 navajowhite:ffdead navajowhite1:ffdead
navajowhite2:eecfa1 navajowhite3:cdb38b navajowhite4:8b795e navy:000080 navyblue:000080 oldlace:fdf5e6
olive:808000 olivedrab:6b8e23 olivedrab1:c0ff3e olivedrab2:b3ee3a olivedrab3:9acd32 olivedrab4:698b22
orange:ffa500 orange1:ffa500 orange2:ee9a00 orange3:cd8500 orange4:8b5a00 orangered:ff4500 orangered1:ff4500
orangered2:ee4000 orangered3:cd3700 orangered4:8b2500 orchid:da70d6 orchid1:ff83fa orchid2:ee7ae9
orchid3:cd69c9 orchid4:8b4789 palegreen:98fb98 palegreen1:9aff9a palegreen2:90ee90 palegreen3:7ccd7c
palegreen4:548b54 palegoldenrod:eee8aa paleturquoise:afeeee paleturquoise1:bbffff paleturquoise2:aeeeee
paleturquoise3:96cdcd paleturquoise4:668b8b palevioletred:db7093 palevioletred1:ff82ab palevioletred2:ee799f
palevioletred3:cd6889 palevioletred4:8b475d papayawhip:ffefd5 peachpuff:ffdab9 peachpuff1:ffdab9
peachpuff2:eecbad peachpuff3:cdaf95 peachpuff4:8b7765 peru:cd853f pink:ffc0cb pink1:ffb5c5 pink2:eea9b8
pink3:cd919e pink4:8b636c plum:dda0dd plum1:ffbbff plum2:eeaeee plum3:cd96cd plum4:8b668b powderblue:b0e0e6
purple:a020f0 purple1:9b30ff purple2:912cee purple3:7d26cd purple4:551a8b red:ff0000 red1:ff0000 red2:ee0000
red3:cd0000 red4:8b0000 rosybrown:bc8f8f rosybrown1:ffc1c1 rosybrown2:eeb4b4 rosybrown3:cd9b9b
rosybrown4:8b6969 royalblue:4169e1 royalblue1:4876ff royalblue2:436eee royalblue3:3a5fcd royalblue4:27408b
salmon:fa8072 salmon1:ff8c69 salmon2:ee8262 salmon3:cd7054 salmon4:8b4c39 saddlebrown:8b4513 sandybrown:f4a460
seagreen:2e8b57 seagreen1:54ff9f seagreen2:4eee94 seagreen3:43cd80 seagreen4:2e8b57 seashell:fff5ee
seashell1:fff5ee seashell2:eee5de seashell3:cdc5bf seashell4:8b8682 sienna:a0522d sienna1:ff8247
sienna2:ee7942 sienna3:cd6839 sienna4:8b4726 silver:c0c0c0 skyblue:87ceeb skyblue1:87ceff skyblue2:7ec0ee
skyblue3:6ca6cd skyblue4:4a708b slateblue:6a5acd slateblue1:836fff slateblue2:7a67ee slateblue3:6959cd
slateblue4:473c8b slategray:708090 slategray1:c6e2ff slategray2:b9d3ee slategray3:9fb6cd slategray4:6c7b8b
snow:fffafa snow1:fffafa snow2:eee9e9 snow3:cdc9c9 snow4:8b8989 springgreen:00ff7f springgreen1:00ff7f
springgreen2:00ee76 springgreen3:00cd66 springgreen4:008b45 steelblue:4682b4 steelblue1:63b8ff
steelblue2:5cacee steelblue3:4f94cd steelblue4:36648b tan:d2b48c tan1:ffa54f tan2:ee9a49 tan3:cd853f
tan4:8b5a2b teal:008080 thistle:d8bfd8 thistle1:ffe1ff thistle2:eed2ee thistle3:cdb5cd thistle4:8b7b8b
tomato:ff6347 tomato1:ff6347 tomato2:ee5c42 tomato3:cd4f39 tomato4:8b3626 turquoise:40e0d0 turquoise1:00f5ff
turquoise2:00e5ee turquoise3:00c5cd turquoise4:00868b violet:ee82ee violetred:d02090 violetred1:ff3e96
violetred2:ee3a8c violetred3:cd3278 violetred4:8b2252 wheat:f5deb3 wheat1:ffe7ba wheat2:eed8ae wheat3:cdba96
wheat4:8b7e66 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellow1:ffff00 yellow2:eeee00 yellow3:cdcd00
yellow4:8b8b00 yellowgreen:9acd32
"""


def _hexpart(s):
    # value of a hex number (None if it is not one); int(s, 16) by hand
    v = 0
    for ch in s.lower():
        d = "0123456789abcdef".find(ch)
        if d < 0:
            return None
        v = v * 16 + d
    return v


def _build():
    t = {}
    for item in _DATA.split():
        name, hx = item.split(":")
        t[name] = (_hexpart(hx[0:2]), _hexpart(hx[2:4]), _hexpart(hx[4:6]), 255)
    for i in range(101):
        v = int(i * 2.55 + .5)
        t["gray" + str(i)] = (v, v, v, 255)
    for k in list(t):
        if "gray" in k and not ("slategray" in k and k[-1] in "1234"):
            t[k.replace("gray", "grey")] = t[k]
    return t


THECOLORS = _build()


def _from_text(s):
    c = THECOLORS.get(s.replace(" ", "").lower())
    if c is not None:
        return c
    if len(s) >= 7:
        if s[0] == "#" and len(s) in (7, 9):
            body = s[1:]
        elif s[:2] == "0x" and len(s) in (8, 10):
            body = s[2:]
        else:
            body = None
        if body is not None:
            parts = [_hexpart(body[i:i + 2]) for i in range(0, len(body), 2)]
            if None not in parts:
                if len(parts) == 3:
                    parts.append(255)
                return tuple(parts)
    raise ValueError("invalid color name")


def _channel(v):
    if not isinstance(v, (int, float)):
        return None
    v = int(v)
    if v < 0 or v > 255:
        return None
    return v


def _from_seq(seq):
    if len(seq) not in (3, 4):
        return None
    out = []
    for v in seq:
        c = _channel(v)
        if c is None:
            return None
        out.append(c)
    if len(out) == 3:
        out.append(255)
    return tuple(out)


def rgba(arg):
    """Any colour argument as an (r, g, b, a) tuple of ints (ValueError/TypeError like pygame)."""
    if isinstance(arg, Color):
        return (arg.r, arg.g, arg.b, arg.a)
    if isinstance(arg, str):
        return _from_text(arg)
    if isinstance(arg, (tuple, list)):
        c = _from_seq(arg)
        if c is None:
            raise ValueError("invalid color argument")
        return c
    if isinstance(arg, int) and not isinstance(arg, bool):
        if arg < 0 or arg > 4294967295:
            raise ValueError("invalid color argument")
        return ((arg >> 24) & 255, (arg >> 16) & 255, (arg >> 8) & 255, arg & 255)
    raise TypeError("invalid color argument")


def make_color(arg):
    """pgzero.screen.make_color: tuples are returned as they are, everything else as an (r, g, b, a) tuple."""
    if isinstance(arg, tuple):
        return arg
    return tuple(Color(arg))


class Color:
    """An RGBA colour (pygame.Color)."""

    __hash__ = None

    def __init__(self, *args):
        if len(args) == 1:
            self.r, self.g, self.b, self.a = rgba(args[0])
        elif len(args) in (3, 4):
            vals = []
            for v in args:
                if isinstance(v, bool) or not isinstance(v, int) or v < 0 or v > 255:
                    raise ValueError("invalid color argument")
                vals.append(v)
            if len(vals) == 3:
                vals.append(255)
            self.r, self.g, self.b, self.a = vals
        else:
            raise ValueError("invalid color argument")

    def __repr__(self):
        return "(%d, %d, %d, %d)" % (self.r, self.g, self.b, self.a)

    def __len__(self):
        return 4

    def __iter__(self):
        return iter((self.r, self.g, self.b, self.a))

    def __getitem__(self, i):
        return (self.r, self.g, self.b, self.a)[i]

    def __eq__(self, other):
        if isinstance(other, Color):
            o = (other.r, other.g, other.b, other.a)
        elif isinstance(other, tuple):
            o = _from_seq(other)
            if o is None:
                return NotImplemented
        else:
            return NotImplemented
        return (self.r, self.g, self.b, self.a) == o

    def __ne__(self, other):
        r = self.__eq__(other)
        return r if r is NotImplemented else not r
`;var T=String.raw`
__all__ = ["Clock", "schedule", "schedule_interval", "unschedule"]


def _siftdown(heap, startpos, pos):
    newitem = heap[pos]
    while pos > startpos:
        parentpos = (pos - 1) >> 1
        parent = heap[parentpos]
        if newitem.time < parent.time:
            heap[pos] = parent
            pos = parentpos
            continue
        break
    heap[pos] = newitem


def _siftup(heap, pos):
    endpos = len(heap)
    startpos = pos
    newitem = heap[pos]
    childpos = 2 * pos + 1
    while childpos < endpos:
        rightpos = childpos + 1
        if rightpos < endpos and not heap[childpos].time < heap[rightpos].time:
            childpos = rightpos
        heap[pos] = heap[childpos]
        pos = childpos
        childpos = 2 * pos + 1
    heap[pos] = newitem
    _siftdown(heap, startpos, pos)


def _heappush(heap, item):
    heap.append(item)
    _siftdown(heap, 0, len(heap) - 1)


def _heappop(heap):
    lastelt = heap.pop()
    if heap:
        returnitem = heap[0]
        heap[0] = lastelt
        _siftup(heap, 0)
        return returnitem
    return lastelt


def _heapify(x):
    n = len(x)
    for i in reversed(range(n // 2)):
        _siftup(x, i)


def _same(a, b):
    # a == b for callbacks; bound methods are equal when they bind the same function to the same object
    if a is b:
        return True
    if hasattr(a, "__self__") and hasattr(a, "__func__") and hasattr(b, "__self__") and hasattr(b, "__func__"):
        return a.__self__ is b.__self__ and a.__func__ is b.__func__
    return a == b


class Event:
    """An event scheduled for a future time."""

    def __init__(self, time, cb, repeat=None):
        self.time = time
        self.repeat = repeat
        self.cb = cb

    def __lt__(self, ano):
        return self.time < ano.time

    def __eq__(self, ano):
        return self.time == ano.time

    @property
    def callback(self):
        return self.cb


class Clock:
    """A clock used for event scheduling: tick(dt) calls everything that is due."""

    def __init__(self):
        self.t = 0
        self.fired = False
        self.events = []
        self._each_tick = []

    def clear(self):
        """Remove all handlers from this clock."""
        self.events.clear()
        self._each_tick.clear()

    def schedule(self, callback, delay):
        """Schedule callback to be called once, at delay seconds from now."""
        _heappush(self.events, Event(self.t + delay, callback, None))

    def schedule_unique(self, callback, delay):
        """Schedule callback to be called once, at delay seconds from now; postpone it if it was already scheduled."""
        self.unschedule(callback)
        self.schedule(callback, delay)

    def schedule_interval(self, callback, delay):
        """Schedule callback to be called every delay seconds, the first time after delay seconds."""
        _heappush(self.events, Event(self.t + delay, callback, delay))

    def unschedule(self, callback):
        """Unschedule the given callback (all its scheduled calls)."""
        self.events = [e for e in self.events if not _same(e.callback, callback) and e.callback is not None]
        _heapify(self.events)
        self._each_tick = [e for e in self._each_tick if not _same(e, callback)]

    def each_tick(self, callback):
        """Schedule callback to be called every tick with the elapsed time."""
        self._each_tick.append(callback)

    def _fire_each_tick(self, dt):
        for cb in self._each_tick:
            self.fired = True
            cb(dt)

    def tick(self, dt):
        """Update the clock time and fire all scheduled events."""
        self.fired = False
        self.t += float(dt)
        self._fire_each_tick(dt)
        while self.events and self.events[0].time <= self.t:
            ev = _heappop(self.events)
            cb = ev.callback
            if not cb:
                continue
            if ev.repeat is not None:
                self.schedule_interval(cb, ev.repeat)
            self.fired = True
            cb()


clock = Clock()
tick = clock.tick
schedule = clock.schedule
schedule_interval = clock.schedule_interval
schedule_unique = clock.schedule_unique
unschedule = clock.unschedule
each_tick = clock.each_tick
`;var A=String.raw`
from math import sin, pow, pi

from pgzero_clock import each_tick, unschedule

TWEEN_FUNCTIONS = {}


def tweener(f):
    TWEEN_FUNCTIONS[f.__name__] = f
    return f


@tweener
def linear(n):
    return n


@tweener
def accelerate(n):
    return n * n


@tweener
def decelerate(n):
    return -1.0 * n * (n - 2.0)


@tweener
def accel_decel(n):
    p = n * 2
    if p < 1:
        return 0.5 * p * p
    p -= 1.0
    return -0.5 * (p * (p - 2.0) - 1.0)


@tweener
def in_elastic(n):
    p = .3
    s = p / 4.0
    q = n
    if q == 1:
        return 1.0
    q -= 1.0
    return -(pow(2, 10 * q) * sin((q - s) * (2 * pi) / p))


@tweener
def out_elastic(n):
    p = .3
    s = p / 4.0
    q = n
    if q == 1:
        return 1.0
    return pow(2, -10 * q) * sin((q - s) * (2 * pi) / p) + 1.0


@tweener
def in_out_elastic(n):
    p = .3 * 1.5
    s = p / 4.0
    q = n * 2
    if q == 2:
        return 1.0
    if q < 1:
        q -= 1.0
        return -.5 * (pow(2, 10 * q) * sin((q - s) * (2.0 * pi) / p))
    else:
        q -= 1.0
        return pow(2, -10 * q) * sin((q - s) * (2.0 * pi) / p) * .5 + 1.0


def _out_bounce_internal(t, d):
    p = t / d
    if p < (1.0 / 2.75):
        return 7.5625 * p * p
    elif p < (2.0 / 2.75):
        p -= (1.5 / 2.75)
        return 7.5625 * p * p + .75
    elif p < (2.5 / 2.75):
        p -= (2.25 / 2.75)
        return 7.5625 * p * p + .9375
    else:
        p -= (2.625 / 2.75)
        return 7.5625 * p * p + .984375


def _in_bounce_internal(t, d):
    return 1.0 - _out_bounce_internal(d - t, d)


@tweener
def bounce_end(n):
    return _out_bounce_internal(n, 1.)


@tweener
def bounce_start(n):
    return _in_bounce_internal(n, 1.)


@tweener
def bounce_start_end(n):
    p = n * 2.
    if p < 1.:
        return _in_bounce_internal(p, 1.) * .5
    return _out_bounce_internal(p - 1., 1.) * .5 + .5


def tween(n, start, end):
    return start + (end - start) * n


def tween_attr(n, start, end):
    if isinstance(start, tuple):
        return tuple(tween(n, a, b) for a, b in zip(start, end))
    elif isinstance(start, list):
        return [tween(n, a, b) for a, b in zip(start, end)]
    else:
        return tween(n, start, end)


class Animation:
    """Tweens attributes of an object from their current values to the given targets."""

    animations = []
    _animation_dict = {}

    def __init__(self, object, tween='linear', duration=1, on_finished=None, **targets):
        self.targets = targets
        self.function = TWEEN_FUNCTIONS[tween]
        self.duration = duration
        self.on_finished = on_finished
        self.t = 0
        self.object = object
        self.initial = {}
        self.running = True
        for k in self.targets:
            try:
                a = getattr(object, k)
            except AttributeError:
                raise ValueError('object %r has no attribute %s to animate' % (object, k))
            self.initial[k] = a
            key = id(object), k
            previous_animation = self._animation_dict.get(key)
            if previous_animation is not None:
                previous_animation._remove_target(k)
            self._animation_dict[key] = self
        self._tick = self.update
        each_tick(self._tick)
        self.animations.append(self)

    def update(self, dt):
        self.t += dt
        n = self.t / self.duration
        if n > 1:
            n = 1
            self.stop(complete=True)
            if self.on_finished is not None:
                self.on_finished()
            return
        n = self.function(n)
        for k in self.targets:
            v = tween_attr(n, self.initial[k], self.targets[k])
            setattr(self.object, k, v)

    def stop(self, complete=False):
        """Stop the animation; with complete=True the targets get their final values."""
        self.running = False
        if complete:
            for k in self.targets:
                setattr(self.object, k, self.targets[k])
        for k in list(self.targets):
            self._remove_target(k, stop=False)
        unschedule(self._tick)
        self.animations.remove(self)

    def _remove_target(self, target, stop=True):
        del self.targets[target]
        del self._animation_dict[id(self.object), target]
        if not self.targets and stop:
            self.stop()


def animate(object, tween='linear', duration=1, on_finished=None, **targets):
    return Animation(object, tween, duration, on_finished=on_finished, **targets)
`;var S=String.raw`
_KEYS = """
AC_BACK=1073742094 UNKNOWN=0 BACKSPACE=8 TAB=9 CLEAR=1073741980 RETURN=13 PAUSE=1073741896 ESCAPE=27 SPACE=32
QUOTE=39 COMMA=44 MINUS=45 PERIOD=46 SLASH=47 K_0=48 K_1=49 K_2=50 K_3=51 K_4=52 K_5=53 K_6=54 K_7=55 K_8=56
K_9=57 SEMICOLON=59 EQUALS=61 LEFTBRACKET=91 BACKSLASH=92 RIGHTBRACKET=93 BACKQUOTE=96 A=97 B=98 C=99 D=100
E=101 F=102 G=103 H=104 I=105 J=106 K=107 L=108 M=109 N=110 O=111 P=112 Q=113 R=114 S=115 T=116 U=117 V=118
W=119 X=120 Y=121 Z=122 DELETE=127 KP_0=1073741922 KP_1=1073741913 KP_2=1073741914 KP_3=1073741915
KP_4=1073741916 KP_5=1073741917 KP_6=1073741918 KP_7=1073741919 KP_8=1073741920 KP_9=1073741921 KP0=1073741922
KP1=1073741913 KP2=1073741914 KP3=1073741915 KP4=1073741916 KP5=1073741917 KP6=1073741918 KP7=1073741919
KP8=1073741920 KP9=1073741921 KP_PERIOD=1073741923 KP_DIVIDE=1073741908 KP_MULTIPLY=1073741909
KP_MINUS=1073741910 KP_PLUS=1073741911 KP_ENTER=1073741912 KP_EQUALS=1073741927 UP=1073741906 DOWN=1073741905
RIGHT=1073741903 LEFT=1073741904 INSERT=1073741897 HOME=1073741898 END=1073741901 PAGEUP=1073741899
PAGEDOWN=1073741902 F1=1073741882 F2=1073741883 F3=1073741884 F4=1073741885 F5=1073741886 F6=1073741887
F7=1073741888 F8=1073741889 F9=1073741890 F10=1073741891 F11=1073741892 F12=1073741893 F13=1073741928
F14=1073741929 F15=1073741930 NUMLOCKCLEAR=1073741907 NUMLOCK=1073741907 CAPSLOCK=1073741881
SCROLLLOCK=1073741895 SCROLLOCK=1073741895 RSHIFT=1073742053 LSHIFT=1073742049 RCTRL=1073742052
LCTRL=1073742048 RALT=1073742054 LALT=1073742050 RGUI=1073742055 RMETA=1073742055 LGUI=1073742051
LMETA=1073742051 LSUPER=1073742051 RSUPER=1073742055 MODE=1073742081 HELP=1073741941 PRINTSCREEN=1073741894
PRINT=1073741894 SYSREQ=1073741978 BREAK=1073741896 MENU=1073741942 POWER=1073741926 CURRENCYUNIT=1073742004
CURRENCYSUBUNIT=1073742005 EURO=1073742004 EXCLAIM=33 QUOTEDBL=34 HASH=35 DOLLAR=36 AMPERSAND=38 PERCENT=37
LEFTPAREN=40 RIGHTPAREN=41 ASTERISK=42 PLUS=43 COLON=58 LESS=60 GREATER=62 QUESTION=63 AT=64 CARET=94
UNDERSCORE=95
"""


class _Enum:
    """A small stand-in for IntEnum: names as attributes, enum[name], enum(value), iteration over the members."""

    def __init__(self, name, pairs):
        self._name = name
        self._members = {}
        self._values = {}
        for k, v in pairs:
            setattr(self, k, v)
            self._members[k] = v
            if v not in self._values:
                self._values[v] = k

    def __getitem__(self, name):
        return self._members[name]

    def __call__(self, value):
        if value not in self._values:
            raise ValueError("%r is not a valid %s" % (value, self._name))
        return value

    def __iter__(self):
        return iter(list(self._values))

    def __len__(self):
        return len(self._values)

    def __contains__(self, value):
        return value in self._values

    def name_of(self, value):
        return self._values.get(value)

    def __repr__(self):
        return "<enum '" + self._name + "'>"


keys = _Enum("keys", [(p.split("=")[0], int(p.split("=")[1])) for p in _KEYS.split()])
keymods = _Enum("keymods", [("NONE", 0), ("LSHIFT", 1), ("RSHIFT", 2), ("LCTRL", 64), ("RCTRL", 128), ("LALT", 256),
                            ("RALT", 512), ("LGUI", 1024), ("RGUI", 2048), ("NUM", 4096), ("CAPS", 8192),
                            ("MODE", 16384), ("CTRL", 192), ("SHIFT", 3), ("ALT", 768), ("GUI", 3072), ("LMETA", 1024),
                            ("RMETA", 2048), ("META", 3072)])
mouse = _Enum("mouse", [("LEFT", 1), ("MIDDLE", 2), ("RIGHT", 3), ("WHEEL_UP", 4), ("WHEEL_DOWN", 5)])


def _key_name(kname):
    if "A" <= kname[:1] <= "Z":
        if kname[:2] == "K_" and not (len(kname) == 3 and "0" <= kname[2] <= "9"):
            kname = kname[2:]
    return kname.upper()


class Keyboard:
    """The keys held down: keyboard.a, keyboard.left, keyboard[keys.SPACE]."""

    _pressed = set()

    def __getattr__(self, kname):
        if kname[:1] == "_":
            raise AttributeError("'Keyboard' object has no attribute '" + kname + "'")
        return keys[_key_name(kname)] in self._pressed

    def _press(self, key):
        self._pressed.add(key)

    def _release(self, key):
        self._pressed.discard(key)

    def __getitem__(self, k):
        if isinstance(k, int):
            return k in self._pressed
        return getattr(self, k)


keyboard = Keyboard()
`;var R=String.raw`
import _pgz
from pgzero_rect import Rect, ZRect, RECT_CLASSES, _rect4, _two_ints
from pgzero_color import rgba, make_color, Color

_cmd = _pgz.cmd


def round_pos(pos):
    """Round a tuple position so it can be used for drawing."""
    try:
        x, y = pos
    except TypeError:
        raise TypeError("Coordinate must be a tuple (not {!r})".format(pos)) from None
    try:
        return round(x), round(y)
    except TypeError:
        raise TypeError("Coordinate values must be numbers (not {!r})".format(pos)) from None


def _color(c):
    return rgba(make_color(c))


def _radius(r):
    if isinstance(r, (int, float)):
        return int(r)
    raise TypeError("radius argument must be a number")


def _width(w):
    if isinstance(w, int):
        return int(w)
    raise TypeError("'" + type(w).__name__ + "' object cannot be interpreted as an integer")


class _Missing(KeyError):
    pass


class Surface:
    """An image as the game logic sees it: a name and a size (pygame's Surface without pixels)."""

    def __init__(self, name, size):
        self.name = name
        self._w, self._h = size

    def get_width(self):
        return self._w

    def get_height(self):
        return self._h

    def get_size(self):
        return (self._w, self._h)

    def get_rect(self, **kwargs):
        r = Rect(0, 0, self._w, self._h)
        for k, v in kwargs.items():
            setattr(r, k, v)
        return r

    def __repr__(self):
        return "<Surface(%dx%dx32 SW)>" % (self._w, self._h)


class ResourceLoader:
    """images.alien, sounds.eep: resources by attribute, loaded once (pgzero.loaders)."""

    KIND = "images"
    TYPE = "image"

    def __init__(self, subpath=""):
        self._subpath = subpath
        self._cache = {}

    def _make(self, name, info):
        return info

    def load(self, name):
        """The resource called name (KeyError if it does not exist)."""
        r = self._cache.get(name)
        if r is not None:
            return r
        if not isinstance(name, str):
            raise TypeError("expected str, bytes or os.PathLike object, not " + type(name).__name__)
        full = self._subpath + name
        info = _pgz.resource(self.KIND, full)
        if info is None:
            raise KeyError("No {type} found like '{name}'. Are you sure the {type} exists?".format(type=self.TYPE, name=name))
        r = self._cache[name] = self._make(full, info)
        return r

    def __getattr__(self, name):
        if name[:1] == "_":
            raise AttributeError("'" + type(self).__name__ + "' object has no attribute '" + name + "'")
        try:
            resource = self.load(name)
        except KeyError as e:
            raise AttributeError(*e.args) from None
        setattr(self, name, resource)
        return resource


class ImageLoader(ResourceLoader):
    KIND = "images"
    TYPE = "image"

    def _make(self, name, info):
        return Surface(name, (int(info[0]), int(info[1])))


images = ImageLoader()


def _image(image):
    if isinstance(image, str):
        return images.load(image)
    if isinstance(image, Surface):
        return image
    raise TypeError("argument 1 must be pygame.surface.Surface, not " + type(image).__name__)


def _blit_pos(pos):
    r = _rect4(pos)
    if r is not None:
        return r[0], r[1]
    p = _two_ints(pos)
    if p is None:
        raise TypeError("invalid destination position for blit")
    return p


# ----- text (ptext.draw / ptext.drawbox; the host measures and renders the text) -----

DEFAULT_FONT_SIZE = 24
DEFAULT_LINE_HEIGHT = 1.0
DEFAULT_COLOR = "white"
DEFAULT_OUTLINE_COLOR = "black"
DEFAULT_SHADOW_COLOR = "black"
ALPHA_RESOLUTION = 16
ANGLE_RESOLUTION_DEGREES = 3


def _resolvecolor(color, default):
    if color is None:
        color = default
    if color is None:
        return None
    try:
        return rgba(Color(color) if not isinstance(color, tuple) else color)
    except ValueError:
        return rgba(tuple(color))


def _resolvealpha(alpha):
    if alpha >= 1:
        return 1
    return max(int(round(alpha * ALPHA_RESOLUTION)) / ALPHA_RESOLUTION, 0)


def _resolveangle(angle):
    if not angle:
        return 0
    angle %= 360
    return int(round(angle / ANGLE_RESOLUTION_DEGREES)) * ANGLE_RESOLUTION_DEGREES


def _text_opts(fontname, fontsize, sysfontname, antialias, bold, italic, underline, color, background, width, widthem,
               lineheight, strip, align, owidth, ocolor, shadow, scolor, gcolor, alpha, angle):
    return {
        "fontname": fontname, "fontsize": fontsize or DEFAULT_FONT_SIZE, "sysfontname": sysfontname,
        "antialias": bool(antialias), "bold": bold, "italic": italic, "underline": underline,
        "color": _resolvecolor(color, DEFAULT_COLOR), "background": _resolvecolor(background, None),
        "width": width, "widthem": widthem, "lineheight": DEFAULT_LINE_HEIGHT if lineheight is None else lineheight,
        "strip": True if strip is None else strip, "align": align,
        "owidth": owidth, "ocolor": _resolvecolor(ocolor, DEFAULT_OUTLINE_COLOR) if owidth else None,
        "shadow": tuple(shadow) if shadow else None, "scolor": _resolvecolor(scolor, DEFAULT_SHADOW_COLOR) if shadow else None,
        "gcolor": _resolvecolor(gcolor, None), "alpha": _resolvealpha(alpha), "angle": _resolveangle(angle),
    }


def _ptext_draw(text, pos=None, fontname=None, fontsize=None, sysfontname=None, antialias=True, bold=None, italic=None,
                underline=None, color=None, background=None, top=None, left=None, bottom=None, right=None, topleft=None,
                bottomleft=None, topright=None, bottomright=None, midtop=None, midleft=None, midbottom=None,
                midright=None, center=None, centerx=None, centery=None, width=None, widthem=None, lineheight=None,
                strip=None, align=None, owidth=None, ocolor=None, shadow=None, scolor=None, gcolor=None, alpha=1.0,
                anchor=None, angle=0, surf=None, cache=True):
    if topleft:
        left, top = topleft
    if bottomleft:
        left, bottom = bottomleft
    if topright:
        right, top = topright
    if bottomright:
        right, bottom = bottomright
    if midtop:
        centerx, top = midtop
    if midleft:
        left, centery = midleft
    if midbottom:
        centerx, bottom = midbottom
    if midright:
        right, centery = midright
    if center:
        centerx, centery = center
    x, y = pos or (None, None)
    hanchor, vanchor = anchor or (None, None)
    if left is not None:
        x, hanchor = left, 0
    if centerx is not None:
        x, hanchor = centerx, 0.5
    if right is not None:
        x, hanchor = right, 1
    if top is not None:
        y, vanchor = top, 0
    if centery is not None:
        y, vanchor = centery, 0.5
    if bottom is not None:
        y, vanchor = bottom, 1
    if x is None:
        raise ValueError("Unable to determine horizontal position")
    if y is None:
        raise ValueError("Unable to determine vertical position")
    if align is None:
        align = hanchor
    if hanchor is None:
        hanchor = 0
    if vanchor is None:
        vanchor = 0
    if align in ("left", "center", "right"):
        align = {"left": 0, "center": 0.5, "right": 1}[align]
    opts = _text_opts(fontname, fontsize, sysfontname, antialias, bold, italic, underline, color, background, width,
                      widthem, lineheight, strip, align, owidth, ocolor, shadow, scolor, gcolor, alpha, angle)
    _cmd("text", (str(text), x, y, hanchor, vanchor, opts))


def _ptext_drawbox(text, rect, fontname=None, sysfontname=None, lineheight=None, anchor=None, bold=None, italic=None,
                   underline=None, strip=None, color=None, background=None, antialias=True, align=None, owidth=None,
                   ocolor=None, shadow=None, scolor=None, gcolor=None, alpha=1.0, angle=0, surf=None, cache=True):
    if lineheight is None:
        lineheight = DEFAULT_LINE_HEIGHT
    hanchor, vanchor = anchor = anchor or (0.5, 0.5)
    r = _rect4(rect)
    if r is None:
        raise TypeError("Argument must be rect style object")
    if align is None:
        align = hanchor
    if align in ("left", "center", "right"):
        align = {"left": 0, "center": 0.5, "right": 1}[align]
    opts = _text_opts(fontname, None, sysfontname, antialias, bold, italic, underline, color, background, r[2], None,
                      lineheight, strip, align, owidth, ocolor, shadow, scolor, gcolor, alpha, angle)
    opts["fontsize"] = None
    _cmd("textbox", (str(text), r[0], r[1], r[2], r[3], hanchor, vanchor, opts))


class SurfacePainter:
    """screen.draw: lines, circles, rectangles, polygons and text."""

    def __init__(self, screen):
        self._screen = screen

    def line(self, start, end, color, width=1):
        """Draw a line from start to end."""
        start = round_pos(start)
        end = round_pos(end)
        _cmd("line", (start[0], start[1], end[0], end[1], _color(color), _width(width)))

    def circle(self, pos, radius, color, width=1):
        """Draw a circle."""
        pos = round_pos(pos)
        _cmd("circle", (pos[0], pos[1], _radius(radius), _color(color), _width(width)))

    def filled_circle(self, pos, radius, color):
        """Draw a filled circle."""
        pos = round_pos(pos)
        _cmd("filled_circle", (pos[0], pos[1], _radius(radius), _color(color)))

    def polygon(self, points, color):
        """Draw a polygon."""
        try:
            iter(points)
        except TypeError:
            raise TypeError("screen.draw.filled_polygon() requires an iterable of points to draw") from None
        points = tuple(round_pos(point) for point in points)
        _cmd("polygon", (points, _color(color)))

    def filled_polygon(self, points, color):
        """Draw a filled polygon."""
        try:
            iter(points)
        except TypeError:
            raise TypeError("screen.draw.filled_polygon() requires an iterable of points to draw") from None
        points = tuple(round_pos(point) for point in points)
        _cmd("filled_polygon", (points, _color(color)))

    def rect(self, rect, color, width=1):
        """Draw a rectangle."""
        if not isinstance(rect, RECT_CLASSES):
            raise TypeError("screen.draw.rect() requires a rect to draw")
        c = _color(color)
        if width <= 1:
            r = _rect4(rect)
            _cmd("rect", (r[0], r[1], r[2], r[3], c, _width(width)))
            return
        hw = width / 2
        l, t, w, h = rect
        l1, l2 = round(l - hw), round(l + hw)
        r1, r2 = round(l + w - hw), round(l + w + hw)
        t1, t2 = round(t - hw), round(t + hw)
        b1, b2 = round(t + h - hw), round(t + h + hw)
        for x1, y1, x2, y2 in ((l1, t1, r2, t2), (l1, t2, l2, b1), (r1, t2, r2, b1), (l1, b1, r2, b2)):
            _cmd("filled_rect", (x1, y1, x2 - x1, y2 - y1, c))

    def filled_rect(self, rect, color):
        """Draw a filled rectangle."""
        if not isinstance(rect, RECT_CLASSES):
            raise TypeError("screen.draw.filled_rect() requires a rect to draw")
        r = _rect4(rect)
        _cmd("filled_rect", (r[0], r[1], r[2], r[3], _color(color)))

    def text(self, *args, **kwargs):
        """Draw text: screen.draw.text("Hi", (10, 10), color="orange", fontsize=40)."""
        _ptext_draw(*args, **kwargs)

    def textbox(self, *args, **kwargs):
        """Draw text, as large as fits into a rectangle."""
        _ptext_drawbox(*args, **kwargs)


class Screen:
    """The game window (pgzero.screen.Screen)."""

    def __init__(self, width=800, height=600):
        self.surface = None
        self.width = width
        self.height = height
        self._painter = SurfacePainter(self)

    def bounds(self):
        """Return a Rect representing the bounds of the screen."""
        return ZRect((0, 0), (self.width, self.height))

    def clear(self):
        """Clear the screen to black."""
        self.fill((0, 0, 0))

    def fill(self, color, gcolor=None):
        """Fill the screen with a colour (and a vertical gradient to gcolor)."""
        if gcolor:
            _cmd("fill", (_color(color), _color(gcolor)))
        else:
            _cmd("fill", (_color(color), None))

    def blit(self, image, pos):
        """Draw an image (a name from images/ or images.name) with its top left corner at pos."""
        img = _image(image)
        x, y = _blit_pos(pos)
        _cmd("blit", (img.name, x, y))

    @property
    def draw(self):
        return self._painter

    def __repr__(self):
        return "<Screen width={} height={}>".format(self.width, self.height)


screen = Screen()
`;var z=String.raw`
import _pgz
from math import pow
from pgzero_screen import ResourceLoader
from pgzero_rect import _f32

_cmd = _pgz.cmd


def _volume(v):
    # SDL_mixer volume: 0..128 steps, negative values are ignored
    if not isinstance(v, (int, float)):
        raise TypeError("must be real number, not " + type(v).__name__)
    return int(v * 128)


class Sound:
    """A sound from sounds/ (pygame.mixer.Sound)."""

    def __init__(self, name, length):
        self.name = name
        self._length = length
        self._volume = 128

    def play(self, loops=0, maxtime=0, fade_ms=0):
        _cmd("sound_play", (self.name, loops, maxtime, fade_ms, self._volume / 128.0))

    def stop(self):
        _cmd("sound_stop", (self.name,))

    def fadeout(self, time):
        _cmd("sound_fadeout", (self.name, int(time)))

    def set_volume(self, value):
        v = _volume(value)
        if v >= 0:
            self._volume = min(v, 128)
            _cmd("sound_volume", (self.name, self._volume / 128.0))

    def get_volume(self):
        return self._volume / 128.0

    def get_length(self):
        return _f32(self._length)

    def get_num_channels(self):
        return 0

    def __repr__(self):
        return "<Sound '" + self.name + "'>"


class SoundLoader(ResourceLoader):
    KIND = "sounds"
    TYPE = "sound"

    def _make(self, name, info):
        return Sound(name, info)


sounds = SoundLoader()


class _MusicLoader(ResourceLoader):
    KIND = "music"
    TYPE = "music"

    def _make(self, name, info):
        return name


class _Music:
    """music: one streamed track at a time from music/ (pgzero.music)."""

    def __init__(self):
        self._loader = _MusicLoader()
        self._playing = False
        self._paused = False
        self._queued = None
        self._volume = 128

    def _play(self, name, loop):
        path = self._loader.load(name)
        _cmd("music_play", (path, loop))
        self._playing = True
        self._paused = False
        self._queued = None

    def play(self, name):
        """Play a music track from music/ in a loop."""
        self._play(name, -1)

    def play_once(self, name):
        """Play a music track from music/ once."""
        self._play(name, 0)

    def queue(self, name):
        """Play this track when the current one ends."""
        path = self._loader.load(name)
        _cmd("music_queue", (path,))
        self._queued = path

    def is_playing(self, name=None):
        """True if music is playing and not paused."""
        return self._playing and not self._paused

    def pause(self):
        _cmd("music_pause", ())
        self._paused = True

    def unpause(self):
        _cmd("music_unpause", ())
        self._paused = False

    def fadeout(self, seconds):
        """Fade out over the given number of seconds, then stop."""
        _cmd("music_fadeout", (int(seconds * 1000),))

    def stop(self):
        _cmd("music_stop", ())
        self._playing = False
        self._queued = None

    def rewind(self):
        _cmd("music_rewind", ())

    def set_pos(self, pos):
        _cmd("music_set_pos", (pos,))

    def set_volume(self, value):
        v = _volume(value)
        if v >= 0:
            self._volume = min(v, 128)
            _cmd("music_volume", (self._volume / 128.0,))

    def get_volume(self):
        return self._volume / 128.0

    def _ended(self):
        # the host reported the end of a track (event 'music_end')
        if self._queued is not None:
            self._queued = None
        else:
            self._playing = False

    def __repr__(self):
        return "<module 'pgzero.music'>"


music = _Music()


# ----- tone -----

SAMPLE_RATE = 22050
NOTE_VALUE = dict(C=-9, D=-7, E=-5, F=-4, G=-2, A=0, B=2)
A4 = 440.0
TWELTH_ROOT = pow(2, (1 / 12))
DECAY = 2000
MAX_DURATION = 4


class InvalidNote(Exception):
    """The parameters passed were invalid."""


def validate_note(note):
    if len(note) == 3 and note[1] in "b#":
        name, accidental, octave = note[0], note[1], note[2]
    elif len(note) == 2:
        name, accidental, octave = note[0], "", note[1]
    else:
        name = None
    if name is None or name not in "ABCDEFG" or octave not in "012345678":
        raise InvalidNote(
            '%s is not a valid note. '
            'notes are A-F, are either normal, flat (b) or sharp (#) '
            'and of octave 0-8' % note
        )
    return name, accidental, int(octave)


def note_value(note, accidental, octave):
    value = NOTE_VALUE[note]
    if accidental:
        value += 1 if accidental == '#' else -1
    return (4 - octave) * -12 + value


def note_to_hertz(note):
    note, accidental, octave = validate_note(note)
    value = note_value(note, accidental, octave)
    return A4 * pow(TWELTH_ROOT, value)


def _convert_args(hz, duration):
    if isinstance(hz, str):
        hz = note_to_hertz(hz)
    samples = int(duration * SAMPLE_RATE)
    if not samples:
        raise InvalidNote("Note has zero duration")
    return hz, samples


class _ToneSound(Sound):
    def __init__(self, hz, samples):
        Sound.__init__(self, "", (samples + DECAY) / SAMPLE_RATE)
        self.hz = hz
        self.samples = samples

    def play(self, loops=0, maxtime=0, fade_ms=0):
        _cmd("tone", (self.hz, self.samples, self._volume / 128.0))

    def stop(self):
        pass

    def __repr__(self):
        return "<Sound tone %r Hz>" % (self.hz,)


class _Tone:
    """tone.play(pitch, duration): a note such as 'A4', 'C#5', 'Eb3' or a frequency in Hz."""

    InvalidNote = InvalidNote

    def create(self, pitch, duration):
        """A sound of the given pitch and duration, to play later."""
        return _ToneSound(*_convert_args(pitch, duration))

    def play(self, pitch, duration):
        """Play a tone of a certain length from a note or frequency in hertz (at most 4 seconds)."""
        if duration > MAX_DURATION:
            raise InvalidNote(
                'Note duration %ss is too long: notes may be at most %ss long' %
                (duration, MAX_DURATION)
            )
        hz, samples = _convert_args(pitch, duration)
        _cmd("tone", (hz, samples, 1.0))

    def note_to_hertz(self, note):
        return note_to_hertz(note)

    def __repr__(self):
        return "<module 'pgzero.tone'>"


tone = _Tone()
`;var O=String.raw`
import _pgz


def distance(a, b):
    """Damerau-Levenshtein distance with cheaper edits for '_' and case."""
    d = {}
    la = len(a)
    lb = len(b)
    for i in range(la + 1):
        d[i, 0] = i
    for j in range(1, lb + 1):
        d[0, j] = j
    for i, ca in enumerate(a, start=1):
        for j, cb in enumerate(b, start=1):
            cost = int(ca != cb)
            if ca.lower() == cb.lower():
                subst_cost = 0
            else:
                subst_cost = 1.25 * cost
            insertion_cost = 0.7 if cb == '_' else 1.0
            deletion_cost = 0.7 if ca == '_' else 1.0
            d[i, j] = min(
                d[i - 1, j] + deletion_cost,
                d[i, j - 1] + insertion_cost,
                d[i - 1, j - 1] + subst_cost,
            )
            if i > 1 and j > 1 and ca == b[j - 2] and a[i - 2] == cb:
                d[i, j] = min(d[i, j], d[i - 2, j - 2] + cost)
    return d[la, lb]


def suggest(word, candidates):
    """Good candidates as corrections for word, best first."""
    candidates_with_score = [(c, distance(word, c)) for c in candidates]
    good_candidates = [(c, d) for c, d in candidates_with_score if d < 2.6]
    good_candidates.sort(key=lambda cd: cd[1])
    return [c for c, d in good_candidates]


def compare(have, want):
    """Pairs (name we have, suggested name we want) for names that look misspelt."""
    want = set(want)
    have = set(have)
    matched = want & have
    want -= matched
    have -= matched
    out = []
    for w in sorted(have):
        suggestions = suggest(w, sorted(want))
        if suggestions:
            s = suggestions[0]
            out.append((w, s))
            want.discard(s)
    return out


HOOKS = ['draw', 'update', 'on_mouse_down', 'on_mouse_up', 'on_mouse_move', 'on_key_down', 'on_key_up', 'on_music_end']
CONSTS = ['TITLE', 'WIDTH', 'HEIGHT', 'ICON']
VALID_PARAMS = {
    'on_mouse_down': ['pos', 'button'],
    'on_mouse_up': ['pos', 'button'],
    'on_mouse_move': ['pos', 'buttons', 'rel'],
    'on_key_up': ['key', 'mod'],
    'on_key_down': ['unicode', 'key', 'mod'],
    'draw': [],
    'on_music_end': [],
}


class InvalidParameter(Exception):
    """A parameter to a hook was invalid."""


def spellcheck(namespace):
    """Warn about misspelt hooks and constants, raise InvalidParameter for wrong hook parameters."""
    funcs = {}
    consts = []
    for name, val in namespace.items():
        if callable(val) and _pgz.argnames(val) is not None:
            funcs[name] = val
        elif isinstance(val, (str, int)):
            consts.append(name)
    for found, suggestion in compare(funcs, HOOKS):
        print("Warning: found function named {found}: did you mean {suggestion}?".format(found=found, suggestion=suggestion))
    for found, suggestion in compare(consts, CONSTS):
        print("Warning: found constant named {found}: did you mean {suggestion}?".format(found=found, suggestion=suggestion))
    for name, handler in funcs.items():
        if name not in VALID_PARAMS:
            continue
        valid = VALID_PARAMS[name]
        for param in _pgz.argnames(handler):
            if param in valid:
                continue
            suggestions = suggest(param, valid)
            if suggestions:
                raise InvalidParameter("%s() hook accepts no parameter %s; did you mean %s?" % (name, param, suggestions[0]))
            raise InvalidParameter("%s() hook accepts no parameter %s" % (name, param))
`;var L=String.raw`
import _pgz
from math import radians, sin, cos, atan2, degrees, sqrt, fmod
from pgzero_rect import ZRect, Rect, _rect4, _f32, _NO
from pgzero_screen import images, Surface
from pgzero_spellcheck import compare
import pgzero_clock

_cmd = _pgz.cmd

ANCHORS = {
    'x': {
        'left': 0.0,
        'center': 0.5,
        'middle': 0.5,
        'right': 1.0,
    },
    'y': {
        'top': 0.0,
        'center': 0.5,
        'middle': 0.5,
        'bottom': 1.0,
    }
}


def calculate_anchor(value, dim, total):
    if isinstance(value, str):
        try:
            return total * ANCHORS[dim][value]
        except KeyError:
            raise ValueError(
                '%r is not a valid %s-anchor name' % (value, dim)
            )
    return float(value)


SYMBOLIC_POSITIONS = set((
    "topleft", "bottomleft", "topright", "bottomright",
    "midtop", "midleft", "midbottom", "midright",
    "center",
))

POS_TOPLEFT = None
ANCHOR_CENTER = None
MAX_ALPHA = 255


def transform_anchor(ax, ay, w, h, angle):
    """Transform anchor based upon a rotation of a surface of size w x h."""
    theta = -radians(angle)

    sintheta = sin(theta)
    costheta = cos(theta)

    tw = abs(w * costheta) + abs(h * sintheta)
    th = abs(w * sintheta) + abs(h * costheta)

    cax = ax - w * 0.5
    cay = ay - h * 0.5

    rax = cax * costheta - cay * sintheta
    ray = cax * sintheta + cay * costheta

    return (
        tw * 0.5 + rax,
        th * 0.5 + ray
    )


def rotated_size(w, h, angle):
    """Size of the image that pygame.transform.rotate(surface, angle) makes from a w x h surface."""
    if w < 1 or h < 1:
        return w, h
    a = _f32(float(angle))
    if not fmod(a, 90.0):
        turns = int(a / 90) % 4 if int(a / 90) >= 0 else -((-int(a / 90)) % 4)
        if turns < 0:
            turns += 4
        return (w, h) if turns % 2 == 0 else (h, w)
    rad = a * .01745329251994329
    s = sin(rad)
    c = cos(rad)
    cx = c * w
    cy = c * h
    sx = s * w
    sy = s * h
    nx = int(max(abs(cx + sy), abs(cx - sy), abs(-cx + sy), abs(-cx - sy)))
    ny = int(max(abs(sx + cy), abs(sx - cy), abs(-sx + cy), abs(-sx - cy)))
    return nx, ny


def _direction_to(from_x, from_y, to_x, to_y):
    dx = to_x - from_x
    dy = from_y - to_y
    angle = degrees(atan2(dy, dx))
    if angle > 0:
        return angle
    return 360 + angle


def _move(x, y, direction, distance):
    angle = radians(direction)
    return (x + distance * cos(angle), y + -distance * sin(angle))


class Actor:
    """A sprite: an image with a position (Pygame Zero's Actor)."""

    EXPECTED_INIT_KWARGS = SYMBOLIC_POSITIONS

    _anchor = _anchor_value = (0, 0)
    _angle = 0.0
    _opacity = 1.0
    _scale = 1
    _flip_x = False
    _flip_y = False
    _images = None
    _image_idx = 0
    _animate_counter = 0
    fps = 5
    direction = 0

    def __init__(self, image, pos=POS_TOPLEFT, anchor=ANCHOR_CENTER, **kwargs):
        self._handle_unexpected_kwargs(kwargs)
        self._rect = ZRect((0, 0), (0, 0))
        self.image = image
        self._init_position(pos, anchor, **kwargs)

    def __iter__(self):
        return iter(self._rect)

    def __repr__(self):
        return '<{} {!r} pos={!r}>'.format(
            type(self).__name__,
            self._image_name,
            self.pos
        )

    def _handle_unexpected_kwargs(self, kwargs):
        unexpected_kwargs = set(kwargs.keys()) - self.EXPECTED_INIT_KWARGS
        if not unexpected_kwargs:
            return
        for found, suggested in compare(unexpected_kwargs, self.EXPECTED_INIT_KWARGS):
            raise TypeError(
                "Unexpected keyword argument '{}' (did you mean '{}'?)".format(
                    found, suggested))

    def _init_position(self, pos, anchor, **kwargs):
        if anchor is None:
            anchor = ("center", "center")
        self.anchor = anchor

        symbolic_pos_args = {
            k: kwargs[k] for k in kwargs if k in SYMBOLIC_POSITIONS}

        if not pos and not symbolic_pos_args:
            self.topleft = (0, 0)
        elif pos and symbolic_pos_args:
            raise TypeError("'pos' argument cannot be mixed with 'topleft', 'topright' etc. argument.")
        elif pos:
            self.pos = pos
        else:
            self._set_symbolic_pos(symbolic_pos_args)

    def _set_symbolic_pos(self, symbolic_pos_dict):
        if len(symbolic_pos_dict) == 0:
            raise TypeError("No position-setting keyword arguments ('topleft', 'topright' etc) found.")
        if len(symbolic_pos_dict) > 1:
            raise TypeError("Only one 'topleft', 'topright' etc. argument is allowed.")
        for setter_name in symbolic_pos_dict:
            setattr(self, setter_name, symbolic_pos_dict[setter_name])

    # ----- anchor, angle, image -----

    @property
    def anchor(self):
        return self._anchor_value

    @anchor.setter
    def anchor(self, val):
        self._anchor_value = val
        self._calc_anchor()

    def _calc_anchor(self):
        ax, ay = self._anchor_value
        ow, oh = self._orig_surf.get_size()
        ax = calculate_anchor(ax, 'x', ow)
        ay = calculate_anchor(ay, 'y', oh)
        self._untransformed_anchor = ax, ay
        if self._angle == 0.0 and self._scale == 1:
            self._anchor = self._untransformed_anchor
        else:
            self._anchor = self._transformed_anchor()

    def _transformed_anchor(self):
        ax, ay = self._untransformed_anchor
        w, h = self._orig_surf.get_size()
        anchor = transform_anchor(ax, ay, w, h, self._angle)
        if self._scale != 1:
            anchor = (anchor[0] * self._scale, anchor[1] * self._scale)
        return anchor

    def _surf_size(self):
        w, h = self._orig_surf.get_size()
        if self._scale != 1:
            w = int(w * self._scale)
            h = int(h * self._scale)
            if w < 0 or h < 0:
                raise ValueError("Cannot scale to negative size")
        return rotated_size(w, h, self._angle)

    def _transform(self):
        p = self.pos
        r = self._rect
        r.w, r.h = self._surf_size()
        self._anchor = self._transformed_anchor()
        self.pos = p

    @property
    def angle(self):
        return self._angle

    @angle.setter
    def angle(self, angle):
        self._angle = angle
        self._transform()

    @property
    def scale(self):
        return self._scale

    @scale.setter
    def scale(self, scale):
        self._scale = scale
        self._transform()

    @property
    def flip_x(self):
        return self._flip_x

    @flip_x.setter
    def flip_x(self, flip_x):
        self._flip_x = flip_x

    @property
    def flip_y(self):
        return self._flip_y

    @flip_y.setter
    def flip_y(self, flip_y):
        self._flip_y = flip_y

    @property
    def opacity(self):
        """Opacity between 0.0 (invisible) and 1.0 (opaque)."""
        return self._opacity

    @opacity.setter
    def opacity(self, opacity):
        self._opacity = min(1.0, max(0.0, opacity))

    @property
    def image(self):
        return self._image_name

    @image.setter
    def image(self, image):
        if isinstance(image, Surface):
            surf = image
            image = image.name
        else:
            surf = images.load(image)
        self._image_name = image
        self._orig_surf = surf
        self._update_pos()

    def _update_pos(self):
        p = self.pos
        r = self._rect
        if self._angle == 0.0 and self._scale == 1:
            r.w, r.h = self._orig_surf.get_size()
        else:
            r.w, r.h = self._surf_size()
        self._calc_anchor()
        self.pos = p

    # ----- positions -----

    @property
    def pos(self):
        r = self._rect
        ax, ay = self._anchor
        return r.x + ax, r.y + ay

    @pos.setter
    def pos(self, pos):
        px, py = pos
        ax, ay = self._anchor
        r = self._rect
        r.x, r.y = px - ax, py - ay

    @property
    def x(self):
        return self._rect.x + self._anchor[0]

    @x.setter
    def x(self, px):
        self._rect.x = px - self._anchor[0]

    @property
    def y(self):
        return self._rect.y + self._anchor[1]

    @y.setter
    def y(self, py):
        self._rect.y = py - self._anchor[1]

    def rect(self):
        """A copy of the actor's rectangle (so that Actors work where rects are expected)."""
        return self._rect.copy()

    # rectangle attributes, delegated to the ZRect
    @property
    def left(self):
        return self._rect.x

    @left.setter
    def left(self, v):
        self._rect.x = v

    @property
    def top(self):
        return self._rect.y

    @top.setter
    def top(self, v):
        self._rect.y = v

    @property
    def width(self):
        return self._rect.w

    @width.setter
    def width(self, v):
        self._rect.w = v

    @property
    def height(self):
        return self._rect.h

    @height.setter
    def height(self, v):
        self._rect.h = v

    @property
    def right(self):
        r = self._rect
        return r.x + r.w

    @right.setter
    def right(self, v):
        self._rect.right = v

    @property
    def bottom(self):
        r = self._rect
        return r.y + r.h

    @bottom.setter
    def bottom(self, v):
        self._rect.bottom = v

    @property
    def topleft(self):
        r = self._rect
        return r.x, r.y

    @topleft.setter
    def topleft(self, v):
        self._rect.topleft = v

    @property
    def center(self):
        return self._rect.center

    @center.setter
    def center(self, v):
        self._rect.center = v

    @property
    def centerx(self):
        return self._rect.centerx

    @centerx.setter
    def centerx(self, v):
        self._rect.centerx = v

    @property
    def centery(self):
        return self._rect.centery

    @centery.setter
    def centery(self, v):
        self._rect.centery = v

    @property
    def size(self):
        return self._rect.size

    @size.setter
    def size(self, v):
        self._rect.size = v

    def colliderect(self, a=_NO, b=_NO, c=_NO, d=_NO):
        r = self._rect
        if b is _NO and a is not _NO:
            o = a._rect if a.__class__ is Actor else a
            if o.__class__ is ZRect:
                return r.x < o.x + o.w and r.y < o.y + o.h and r.x + r.w > o.x and r.y + r.h > o.y
        return r.colliderect(*[v for v in (a, b, c, d) if v is not _NO])

    def collidepoint(self, a=_NO, b=_NO):
        r = self._rect
        if b is _NO:
            x, y = a
        else:
            x = a
            y = b
        return r.x <= x < r.x + r.w and r.y <= y < r.y + r.h

    def collidelist(self, others):
        for n, other in enumerate(others):
            if self.colliderect(other):
                return n
        return -1

    def collidelistall(self, others):
        return [n for n, other in enumerate(others) if self.colliderect(other)]

    def contains(self, *other):
        return self._rect.contains(*other)

    def draw(self):
        r = self._rect
        _cmd("actor", (self._orig_surf.name, int(r.x), int(r.y), int(r.w), int(r.h), self._angle, self._scale,
                       bool(self._flip_x), bool(self._flip_y), self._opacity))

    def angle_to(self, target):
        """Return the angle from this actors position to target, in degrees."""
        if isinstance(target, Actor):
            tx, ty = target.pos
        else:
            tx, ty = target
        myx, myy = self.pos
        dx = tx - myx
        dy = myy - ty
        return degrees(atan2(dy, dx))

    def distance_to(self, target):
        """Return the distance from this actor's pos to target, in pixels."""
        if isinstance(target, Actor):
            tx, ty = target.pos
        else:
            tx, ty = target
        myx, myy = self.pos
        dx = tx - myx
        dy = ty - myy
        return sqrt(dx * dx + dy * dy)

    # ----- pgzhelper extensions -----

    def direction_to(self, target):
        """Direction to target in degrees (0 = right, 90 = up), between 0 and 360."""
        if isinstance(target, Actor):
            x, y = target.pos
        else:
            x, y = target
        return _direction_to(self.x, self.y, x, y)

    def move_towards(self, target, dist, stop_on_target=True):
        """Move dist pixels towards target (an Actor, a position or a direction in degrees)."""
        if isinstance(target, (int, float)):
            direction = target
        else:
            direction = self.direction_to(target)
            if stop_on_target:
                target_distance = self.distance_to(target)
                if (target_distance < dist) and dist > 0:
                    dist = target_distance
        self.x, self.y = _move(self.x, self.y, direction, dist)

    def point_towards(self, target):
        """Turn the actor (angle) to point at target."""
        self.angle = self.direction_to(target)

    def move_in_direction(self, dist):
        self.x, self.y = _move(self.x, self.y, self.direction, dist)

    def move_forward(self, dist):
        self.x, self.y = _move(self.x, self.y, self.angle, dist)

    def move_back(self, dist):
        self.x, self.y = _move(self.x, self.y, self.angle, -dist)

    def move_left(self, dist):
        self.x, self.y = _move(self.x, self.y, self.angle + 90, dist)

    def move_right(self, dist):
        self.x, self.y = _move(self.x, self.y, self.angle - 90, dist)

    @property
    def images(self):
        return self._images

    @images.setter
    def images(self, images):
        self._images = images
        if len(self._images) != 0:
            self.image = self._images[0]

    def next_image(self):
        """Show the next image of images; returns its index."""
        if self._images is not None:
            if self.image in self._images:
                self._image_idx = (self._images.index(self.image) + 1) % len(self._images)
                self.image = self._images[self._image_idx]
            else:
                self._image_idx = 0
                self.image = self._images[0]
        else:
            self._image_idx = 0
        return self._image_idx

    def sel_image(self, newimage):
        """Show images[newimage] (an index) or the image of that name; False if that is not possible."""
        if isinstance(newimage, int):
            if self._images is None or not -len(self._images) <= newimage < len(self._images):
                return False
            self.image = self._images[newimage]
            self._image_idx = newimage
            return True
        if self._images is None or newimage not in self._images:
            return False
        self._image_idx = self._images.index(newimage)
        self.image = newimage
        return True

    def animate(self):
        """Switch to the next image fps times per second of game time; returns the index or -1."""
        now = int(pgzero_clock.clock.t * self.fps)
        if self._animate_counter == 0:
            self._animate_counter = now
        if now != self._animate_counter:
            self._animate_counter = now
            return self.next_image()
        return -1


def _delegate(name):
    return property(lambda self: getattr(self._rect, name), lambda self, v: setattr(self._rect, name, v))


def _delegate_method(name):
    def method(self, *args, **kwargs):
        return getattr(self._rect, name)(*args, **kwargs)
    return method


for _name in ("topright", "bottomleft", "bottomright", "midtop", "midleft", "midbottom", "midright"):
    setattr(Actor, _name, _delegate(_name))
for _name in ("clamp", "clamp_ip", "clip", "clip_ip", "collidedict", "collidedictall", "copy", "fit", "inflate",
              "inflate_ip", "move", "move_ip", "normalize", "union", "union_ip", "unionall", "unionall_ip"):
    setattr(Actor, _name, _delegate_method(_name))

DELEGATED_ATTRIBUTES = sorted(a for a in ("bottom", "bottomleft", "bottomright", "center", "centerx", "centery",
                                          "clamp", "clamp_ip", "clip", "clip_ip", "collidedict", "collidedictall",
                                          "collidelist", "collidelistall", "collidepoint", "colliderect", "contains",
                                          "copy", "fit", "height", "inflate", "inflate_ip", "left", "midbottom",
                                          "midleft", "midright", "midtop", "move", "move_ip", "normalize", "right",
                                          "size", "top", "topleft", "topright", "union", "union_ip", "unionall",
                                          "unionall_ip", "width"))
Actor.DELEGATED_ATTRIBUTES = DELEGATED_ATTRIBUTES
`;var I=String.raw`
import pgzero_clock as clock
from pgzero_audio import music, tone, sounds
from pgzero_actor import Actor
from pgzero_keys import keyboard, keys, keymods, mouse
from pgzero_animation import animate
from pgzero_rect import Rect, ZRect
from pgzero_screen import images, screen


def exit():
    """End the game."""
    raise SystemExit()


__all__ = ["clock", "music", "tone", "sounds", "Actor", "keyboard", "keys", "keymods", "mouse", "animate", "Rect",
           "ZRect", "images", "screen", "exit"]


def _names():
    return {"clock": clock, "music": music, "tone": tone, "sounds": sounds, "Actor": Actor, "keyboard": keyboard,
            "keys": keys, "keymods": keymods, "mouse": mouse, "animate": animate, "Rect": Rect, "ZRect": ZRect,
            "images": images, "screen": screen, "exit": exit}
`;var j=String.raw`
import _pgz
import pgzero_clock
from pgzero_keys import keyboard, keys, mouse, keymods
from pgzero_screen import screen
from pgzero_audio import music
from pgzero_spellcheck import spellcheck

_cmd = _pgz.cmd
_main = _pgz.main_get

EVENT_HANDLERS = {
    "mouse_down": "on_mouse_down",
    "mouse_up": "on_mouse_up",
    "mouse_move": "on_mouse_move",
    "key_down": "on_key_down",
    "key_up": "on_key_up",
    "music_end": "on_music_end",
}

EVENT_FIELDS = {
    "mouse_down": ("pos", "button"),
    "mouse_up": ("pos", "button"),
    "mouse_move": ("pos", "rel", "buttons"),
    "key_down": ("key", "mod", "unicode", "scancode"),
    "key_up": ("key", "mod", "unicode", "scancode"),
    "music_end": (),
}


class Event:
    """An event as the hooks see it (pygame.event.Event): its fields are attributes."""

    def __init__(self, kind, fields):
        self.type = kind
        for k in fields:
            setattr(self, k, fields[k])

    def __getattr__(self, name):
        raise AttributeError("'pygame.event.Event' object has no attribute '" + name + "'")


def _event(ev):
    kind = ev[0]
    names = EVENT_FIELDS.get(kind, ())
    fields = {}
    for i, name in enumerate(names):
        if i + 1 < len(ev):
            fields[name] = ev[i + 1]
    if kind in ("key_down", "key_up"):
        fields.setdefault("unicode", "")
        fields.setdefault("scancode", 0)
    if "pos" in fields:
        fields["pos"] = tuple(fields["pos"])
    if "rel" in fields:
        fields["rel"] = tuple(fields["rel"])
    if "buttons" in fields:
        fields["buttons"] = tuple(fields["buttons"])
    return Event(kind, fields)


def _map_buttons(val):
    return {c for c, pressed in zip(list(mouse), val) if pressed}


EVENT_PARAM_MAPPERS = {
    "buttons": _map_buttons,
    "button": mouse,
    "key": keys,
}


def prepare_handler(handler):
    """A one-argument function handler(event) that passes the fields the program's function asks for by name."""
    param_names = _pgz.argnames(handler) or ()
    getters = []
    for name in param_names:
        getters.append((name, EVENT_PARAM_MAPPERS.get(name)))

    def new_handler(event):
        prepped = {}
        for name, mapper in getters:
            v = getattr(event, name)
            if mapper is not None:
                try:
                    v = mapper(v)
                except ValueError:
                    return None
            prepped[name] = v
        return handler(**prepped)

    return new_handler


class Game:
    def __init__(self):
        self.started = False
        self.width = None
        self.height = None
        self.title = None
        self.handlers = {}
        self.update = None
        self.draw = None
        self.need_redraw = True

    def reinit_screen(self):
        w = _main("WIDTH")
        h = _main("HEIGHT")
        title = _main("TITLE")
        if w is None:
            w = 800
        if h is None:
            h = 600
        if title is None:
            title = "Pygame Zero Game"
        changed = False
        if w != self.width or h != self.height or title != self.title:
            screen.width = w
            screen.height = h
            self.width = w
            self.height = h
            self.title = title
            _cmd("window", (w, h, str(title)))
        return changed

    def get_update_func(self):
        update = _main("update")
        if update is None:
            return None
        if len(_pgz.argnames(update) or ()) == 0:
            return lambda dt: update()
        return update

    def get_draw_func(self):
        draw = _main("draw")
        if draw is None:
            return lambda: None
        if len(_pgz.argnames(draw) or ()) != 0:
            raise TypeError("draw() must not take any arguments.")
        return draw

    def load_handlers(self):
        spellcheck(_pgz.main_vars())
        self.handlers = {}
        for kind, name in EVENT_HANDLERS.items():
            handler = _main(name)
            if callable(handler):
                self.handlers[kind] = prepare_handler(handler)

    def start(self):
        self.reinit_screen()
        self.update = self.get_update_func()
        self.draw = self.get_draw_func()
        self.load_handlers()
        self.started = True

    def dispatch_event(self, event):
        handler = self.handlers.get(event.type)
        if handler:
            self.need_redraw = True
            handler(event)

    def frame(self, events, dt):
        if not self.started:
            self.start()
        for ev in events:
            kind = ev[0]
            if kind == "quit":
                return None
            event = _event(ev)
            if kind == "key_down":
                if event.key == keys.Q and event.mod & (keymods.CTRL | keymods.META):
                    raise SystemExit(0)
                keyboard._press(event.key)
            elif kind == "key_up":
                keyboard._release(event.key)
            elif kind == "music_end":
                music._ended()
            self.dispatch_event(event)
        clock = pgzero_clock.clock
        clock.tick(dt)
        update = self.update
        if update:
            update(dt)
        screen_change = self.reinit_screen()
        if screen_change or update or clock.fired or self.need_redraw:
            self.draw()
            self.need_redraw = False
            return True
        return False


game = Game()


def start():
    """Read the window settings and the hooks (called by the host before the first frame, or by frame())."""
    if not game.started:
        game.start()


def frame(events, dt):
    """One iteration of the game loop."""
    return game.frame(events, dt)


def go():
    """The game loop: runs until the window closes ("quit"); exit() and errors end the program."""
    _pgz.go()
    try:
        start()
        drawn = False
        while True:
            events, dt = _pgz.next_frame(drawn)
            drawn = game.frame(events, dt)
            if drawn is None:
                return
    finally:
        _cmd("closed", ())
`;var P=String.raw`
import _pgz
import pgzero_builtins
import pgzero_main

_pgz.install(pgzero_builtins._names())


def go():
    """Run the program as a Pygame Zero game."""
    pgzero_main.go()
`;x({natives:v,modules:{_pgz:k}});Object.assign(w,{pgzero_rect:N,pgzero_color:E,pgzero_clock:T,pgzero_animation:A,pgzero_keys:S,pgzero_screen:R,pgzero_audio:z,pgzero_spellcheck:O,pgzero_actor:L,pgzero_builtins:I,pgzero_main:j,pgzrun:P});
