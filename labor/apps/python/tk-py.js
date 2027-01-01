// tkinter für den Browser: dieselben Klassen und Methoden wie das Original, gezeichnet wird von tk.js.
// Der Weg zur Seite führt über Natters Modul _forms_host (cmd: Auftrag an die Seite, next_event: auf Ereignis warten).

const INIT = String.raw`
import _forms_host as _h
import json as _json

TkVersion = 8.6
TclVersion = 8.6
NO = OFF = False
YES = ON = True
N = "n"; S = "s"; W = "w"; E = "e"; NW = "nw"; SW = "sw"; NE = "ne"; SE = "se"; NS = "ns"; EW = "ew"; NSEW = "nsew"; CENTER = "center"
NONE = "none"; X = "x"; Y = "y"; BOTH = "both"
LEFT = "left"; TOP = "top"; RIGHT = "right"; BOTTOM = "bottom"
RAISED = "raised"; SUNKEN = "sunken"; FLAT = "flat"; RIDGE = "ridge"; GROOVE = "groove"; SOLID = "solid"
HORIZONTAL = "horizontal"; VERTICAL = "vertical"
CHAR = "char"; WORD = "word"
INSERT = "insert"; SEL = "sel"; SEL_FIRST = "sel.first"; SEL_LAST = "sel.last"; END = "end"; CURRENT = "current"; ANCHOR = "anchor"; ACTIVE = "active"; ALL = "all"
NORMAL = "normal"; DISABLED = "disabled"; HIDDEN = "hidden"; READABLE = 2; WRITABLE = 4
CASCADE = "cascade"; CHECKBUTTON = "checkbutton"; COMMAND = "command"; RADIOBUTTON = "radiobutton"; SEPARATOR = "separator"
SINGLE = "single"; BROWSE = "browse"; MULTIPLE = "multiple"; EXTENDED = "extended"
DOTBOX = "dotbox"; UNDERLINE = "underline"; PIESLICE = "pieslice"; CHORD = "chord"; ARC = "arc"; FIRST = "first"; LAST = "last"; BUTT = "butt"; PROJECTING = "projecting"; ROUND = "round"; BEVEL = "bevel"; MITER = "miter"


class TclError(Exception):
    pass


_alle = {}
_timer = {}
_nr = [0]
_wurzel = [None]
_bind_all = {}


def _neu():
    _nr[0] += 1
    return _nr[0]


def _sende(op, daten):
    return _h.cmd("tk-" + op, daten)


def _einfach(w):
    """Einen Wert so umformen, dass die Seite ihn versteht."""
    if isinstance(w, Variable):
        return {"var": w._id, "wert": w._roh()}
    if isinstance(w, Misc):
        return {"widget": w._id}
    if isinstance(w, PhotoImage):
        return {"bild": w._name}
    if isinstance(w, (list, tuple)):
        return [_einfach(x) for x in w]
    if callable(w):
        return True
    if hasattr(w, "_als_tupel"):
        return list(w._als_tupel())
    return w


def getint(s):
    return int(s)


def getdouble(s):
    return float(s)


def _standard(master):
    if master is not None:
        return master
    if _wurzel[0] is None:
        _wurzel[0] = Tk()
    return _wurzel[0]


class Event:
    def __init__(self, **werte):
        self.widget = None; self.x = 0; self.y = 0; self.x_root = 0; self.y_root = 0; self.char = ""; self.keysym = ""; self.keycode = 0; self.num = 0; self.delta = 0; self.width = 0; self.height = 0; self.state = 0; self.type = ""
        for k in werte:
            setattr(self, k, werte[k])

    def __repr__(self):
        return "<" + self.type + " event x=" + str(self.x) + " y=" + str(self.y) + (" keysym=" + self.keysym if self.keysym else "") + ">"


class Variable:
    _vorgabe = ""

    def __init__(self, master=None, value=None, name=None):
        self._id = _neu()
        self._name = name or "PY_VAR" + str(self._id)
        self._wert = self._vorgabe if value is None else value
        self._spuren = []
        _alle[self._id] = self

    def _roh(self):
        return self._wert if isinstance(self._wert, (bool, int, float, str)) else str(self._wert)

    def _setze(self, wert, von_seite=False):
        self._wert = wert
        if not von_seite:
            _sende("var", {"id": self._id, "wert": self._roh()})
        for f in list(self._spuren):
            f[1](self._name, "", "write")

    def set(self, value):
        self._setze(value)

    initialize = set

    def get(self):
        return self._wert

    def trace_add(self, mode, callback):
        n = "spur" + str(_neu())
        self._spuren.append((n, callback))
        return n

    def trace(self, mode, callback):
        return self.trace_add("write", callback)

    trace_variable = trace

    def trace_remove(self, mode, cbname):
        self._spuren = [s for s in self._spuren if s[0] != cbname]

    def __str__(self):
        return self._name


class StringVar(Variable):
    def get(self):
        return str(self._wert)


class IntVar(Variable):
    _vorgabe = 0

    def get(self):
        try:
            return int(float(self._wert))
        except ValueError:
            raise TclError('expected floating-point number but got "' + str(self._wert) + '"')


class DoubleVar(Variable):
    _vorgabe = 0.0

    def get(self):
        try:
            return float(self._wert)
        except ValueError:
            raise TclError('expected floating-point number but got "' + str(self._wert) + '"')


class BooleanVar(Variable):
    _vorgabe = False

    def get(self):
        return self._wert in (True, 1, "1", "True", "true", "yes", "on")


class PhotoImage:
    def __init__(self, name=None, cnf={}, master=None, file=None, data=None, width=0, height=0, format=None):
        self._name = str(file) if file is not None else ("data:image/png;base64," + data if data else "")
        self._groesse = (width, height)
        if self._name:
            g = _h.cmd("image", {"bild": self._name})
            if g is None:
                raise TclError('couldn\'t open "' + str(file) + '": no such file or directory')
            self._groesse = (g[0], g[1])

    def width(self):
        return self._groesse[0]

    def height(self):
        return self._groesse[1]

    def subsample(self, x, y=None):
        b = PhotoImage()
        b._name = self._name.split("|")[0] + "|" + str(self._groesse[0] // x)
        b._groesse = (self._groesse[0] // x, self._groesse[1] // (y or x))
        return b

    def zoom(self, x, y=None):
        b = PhotoImage()
        b._name = self._name.split("|")[0] + "|" + str(self._groesse[0] * x)
        b._groesse = (self._groesse[0] * x, self._groesse[1] * (y or x))
        return b


_KURZ = {"bg": "background", "fg": "foreground", "bd": "borderwidth", "bw": "borderwidth"}
_GEMEIN = ["background", "foreground", "borderwidth", "relief", "cursor", "font", "width", "height", "padx", "pady", "state", "takefocus", "highlightthickness", "highlightbackground", "highlightcolor", "activebackground", "activeforeground", "disabledforeground", "disabledbackground", "name", "class_", "style", "padding", "anchor", "justify"]


class Misc:
    _art = "frame"
    _mehr = []
    _vorgaben = {}

    def _anlegen(self, master, opt, cnf=None):
        self.master = master
        self.children = {}
        self._id = _neu()
        self._bindungen = {}
        self._opt = dict(self._vorgaben)
        self._lebt = True
        self._layout = None
        _alle[self._id] = self
        self._w = (master._w if master is not None and master._w != "." else "") + ("." if master is None else "." + self.__class__.__name__.lower() + str(self._id))
        if master is not None:
            master.children[self._w] = self
        o = dict(cnf or {})
        o.update(opt)
        _sende("neu", {"id": self._id, "art": self._art, "eltern": None if master is None else master._id, "opt": {}})
        neu = dict(self._vorgaben)
        neu.update(self._pruefe(o))
        self._opt.update(neu)
        _sende("setze", {"id": self._id, "opt": {k: _einfach(neu[k]) for k in neu}})

    def _pruefe(self, opt):
        neu = {}
        for k in opt:
            n = _KURZ.get(k, k)
            if n not in _GEMEIN and n not in self._mehr:
                raise TclError('unknown option "-' + k + '"')
            neu[n] = opt[k]
        return neu

    def configure(self, cnf=None, **opt):
        if isinstance(cnf, str):
            return (cnf, cnf, cnf, "", self.cget(cnf))
        o = dict(cnf or {})
        o.update(opt)
        if not o:
            return {k: (k, k, k, "", self._opt[k]) for k in self._opt}
        if not self._lebt:
            raise TclError('invalid command name "' + self._w + '"')
        neu = self._pruefe(o)
        self._opt.update(neu)
        _sende("setze", {"id": self._id, "opt": {k: _einfach(neu[k]) for k in neu}})

    config = configure

    def cget(self, key):
        k = _KURZ.get(key, key)
        if k not in self._opt:
            if k in _GEMEIN or k in self._mehr:
                return ""
            raise TclError('unknown option "-' + key + '"')
        return self._opt[k]

    def __getitem__(self, key):
        return self.cget(key)

    def __setitem__(self, key, value):
        self.configure({key: value})

    def keys(self):
        return list(self._opt.keys())

    def __str__(self):
        return self._w

    def _fenster(self):
        w = self
        while w.master is not None and not isinstance(w, (Tk, Toplevel)):
            w = w.master
        return w

    winfo_toplevel = _fenster

    def _root(self):
        return _wurzel[0]

    def nametowidget(self, name):
        for w in _alle.values():
            if isinstance(w, Misc) and w._w == str(name):
                return w
        raise KeyError(name)

    # Ereignisse
    def bind(self, sequence=None, func=None, add=None):
        if func is None:
            return list(self._bindungen.keys())
        if add and sequence in self._bindungen:
            self._bindungen[sequence].append(func)
        else:
            self._bindungen[sequence] = [func]
        _sende("bind", {"id": self._id, "folge": sequence})
        return sequence

    def unbind(self, sequence, funcid=None):
        self._bindungen.pop(sequence, None)

    def bind_all(self, sequence=None, func=None, add=None):
        _bind_all[sequence] = [func]
        _sende("bind", {"id": 0, "folge": sequence})

    def bind_class(self, name, sequence=None, func=None, add=None):
        self.bind_all(sequence, func)

    def event_generate(self, sequence, **kw):
        for f in self._bindungen.get(sequence, []):
            f(Event(widget=self, type=sequence.strip("<>"), **kw))

    def after(self, ms, func=None, *args):
        if func is None:
            import time
            self.update()
            time.sleep(int(ms) / 1000)
            return None
        t = _neu()
        _timer[t] = (func, args)
        _sende("nach", {"id": t, "ms": 0 if ms == "idle" else int(ms)})
        return "after#" + str(t)

    def after_idle(self, func, *args):
        return self.after(0, func, *args)

    def after_cancel(self, id):
        if id is None:
            raise ValueError("id must be a valid identifier returned from after or after_idle")
        _timer.pop(int(str(id).split("#")[-1]), None)

    def update(self):
        for e in _json.loads(_h.next_event(True)):
            _verarbeite(e)

    def update_idletasks(self):
        pass

    def mainloop(self, n=0):
        _hauptschleife()

    def quit(self):
        _schluss[0] = True

    def focus_set(self):
        _sende("fokus", {"id": self._id})

    focus = focus_set
    focus_force = focus_set

    def focus_get(self):
        return _alle.get(_fokus[0])

    def bell(self, displayof=0):
        pass

    def lift(self, aboveThis=None):
        _sende("vorn", {"id": self._id})

    tkraise = lift

    def lower(self, belowThis=None):
        _sende("hinten", {"id": self._id})

    def grab_set(self):
        pass

    def grab_release(self):
        pass

    def wait_window(self, window=None):
        w = window or self
        while w._lebt and not _schluss[0]:
            for e in _json.loads(_h.next_event(False)):
                _verarbeite(e)

    def wait_variable(self, name):
        alt = [False]
        t = name.trace_add("write", lambda *a: alt.__setitem__(0, True))
        while not alt[0]:
            for e in _json.loads(_h.next_event(False)):
                _verarbeite(e)
        name.trace_remove("write", t)

    def clipboard_clear(self):
        self._ablage = ""

    def clipboard_append(self, text):
        self._ablage = getattr(self, "_ablage", "") + text

    def register(self, func):
        return func

    def option_add(self, *a):
        pass

    def winfo_width(self):
        return _h.cmd("image", {"groesse": self._id})[0]

    def winfo_height(self):
        return _h.cmd("image", {"groesse": self._id})[1]

    winfo_reqwidth = winfo_width
    winfo_reqheight = winfo_height

    def winfo_x(self):
        return _h.cmd("image", {"lage": self._id})[0]

    def winfo_y(self):
        return _h.cmd("image", {"lage": self._id})[1]

    winfo_rootx = winfo_x
    winfo_rooty = winfo_y

    def winfo_screenwidth(self):
        return 1280

    def winfo_screenheight(self):
        return 800

    def winfo_exists(self):
        return int(self._lebt)

    def winfo_children(self):
        return list(self.children.values())

    def winfo_class(self):
        return self.__class__.__name__

    def winfo_name(self):
        return self._w.split(".")[-1]

    def winfo_ismapped(self):
        return int(self._layout is not None)

    def destroy(self):
        if not self._lebt:
            return
        for k in list(self.children.values()):
            k.destroy()
        self._lebt = False
        if self.master is not None:
            self.master.children.pop(self._w, None)
        _alle.pop(self._id, None)
        _sende("weg", {"id": self._id})

    # Gitter
    def _spur(self, art, index, opt):
        for i in (index if isinstance(index, (list, tuple)) else [index]):
            _sende("spur", {"id": self._id, "art": art, "nr": int(i), "opt": opt})

    def grid_columnconfigure(self, index, cnf={}, **opt):
        self._spur("spalten", index, opt)

    def grid_rowconfigure(self, index, cnf={}, **opt):
        self._spur("zeilen", index, opt)

    columnconfigure = grid_columnconfigure
    rowconfigure = grid_rowconfigure

    def pack_propagate(self, flag=True):
        _sende("spur", {"id": self._id, "art": "fest", "nr": 0, "opt": {"an": not flag}})

    grid_propagate = pack_propagate
    propagate = pack_propagate

    def grid_size(self):
        l = [k._layout[1] for k in self.children.values() if k._layout and k._layout[0] == "grid"]
        return (max([int(o.get("column", 0)) + 1 for o in l] + [0]), max([int(o.get("row", 0)) + 1 for o in l] + [0]))

    def grid_slaves(self, row=None, column=None):
        return [k for k in self.children.values() if k._layout and k._layout[0] == "grid" and (row is None or k._layout[1].get("row") == row) and (column is None or k._layout[1].get("column") == column)]

    def pack_slaves(self):
        return [k for k in self.children.values() if k._layout and k._layout[0] == "pack"]


_LAYOUT = {
    "pack": ["side", "fill", "expand", "anchor", "padx", "pady", "ipadx", "ipady", "after", "before", "in_"],
    "grid": ["row", "column", "rowspan", "columnspan", "sticky", "padx", "pady", "ipadx", "ipady", "in_"],
    "place": ["x", "y", "relx", "rely", "width", "height", "relwidth", "relheight", "anchor", "in_", "bordermode"],
}


class Widget(Misc):
    def __init__(self, master=None, cnf={}, **opt):
        self._anlegen(_standard(master), opt, cnf)

    def _ordne(self, art, opt):
        for k in opt:
            if k not in _LAYOUT[art]:
                raise TclError('bad option "-' + k + '": must be ' + ", ".join(["-" + x for x in _LAYOUT[art] if x[-1] != "_"]))
        if art != "place":
            for g in self.master.children.values():
                if g is not self and g._layout and g._layout[0] in ("pack", "grid") and g._layout[0] != art:
                    raise TclError("cannot use geometry manager " + art + " inside " + self.master._w + " which already has slaves managed by " + g._layout[0])
        alt = dict(self._layout[1]) if self._layout and self._layout[0] == art else {}
        alt.update(opt)
        if art == "grid" and "row" not in alt:
            alt["row"] = self.master.grid_size()[1]
        self._layout = (art, alt)
        _sende("ordne", {"id": self._id, "art": art, "opt": {k: _einfach(alt[k]) for k in alt}})

    def pack(self, cnf={}, **opt):
        o = dict(cnf); o.update(opt)
        self._ordne("pack", o)

    def grid(self, cnf={}, **opt):
        o = dict(cnf); o.update(opt)
        self._ordne("grid", o)

    def place(self, cnf={}, **opt):
        o = dict(cnf); o.update(opt)
        self._ordne("place", o)

    pack_configure = pack
    grid_configure = grid
    place_configure = place

    def _vergiss(self):
        self._layout = None
        _sende("ordne", {"id": self._id, "art": "", "opt": {}})

    pack_forget = grid_forget = place_forget = grid_remove = forget = _vergiss

    def _info(self):
        return dict(self._layout[1]) if self._layout else {}

    pack_info = grid_info = place_info = _info

    def invoke(self):
        f = self._opt.get("command")
        if f and self._opt.get("state") != "disabled":
            return f()

    def _wert(self, w):
        pass


class Wm:
    def title(self, string=None):
        if string is None:
            return self._titel
        self._titel = str(string)
        _sende("setze", {"id": self._id, "opt": {"titel": self._titel}})

    wm_title = title

    def geometry(self, newGeometry=None):
        if newGeometry is None:
            return str(self.winfo_width()) + "x" + str(self.winfo_height()) + "+0+0"
        g = str(newGeometry).split("+")[0].split("-")[0]
        if g:
            t = g.split("x")
            if len(t) != 2 or not t[0].strip().isdigit() or not t[1].strip().isdigit():
                raise TclError('bad geometry specifier "' + str(newGeometry) + '"')
            _sende("setze", {"id": self._id, "opt": {"breite": int(t[0]), "hoehe": int(t[1])}})

    wm_geometry = geometry

    def resizable(self, width=None, height=None):
        pass

    def minsize(self, width=None, height=None):
        _sende("setze", {"id": self._id, "opt": {"minbreite": width, "minhoehe": height}})

    def maxsize(self, width=None, height=None):
        pass

    def protocol(self, name=None, func=None):
        self._protokoll[name] = func

    wm_protocol = protocol

    def attributes(self, *a, **k):
        pass

    wm_attributes = attributes

    def iconbitmap(self, *a, **k):
        pass

    iconphoto = iconbitmap
    overrideredirect = iconbitmap
    transient = iconbitmap
    state = iconbitmap

    def withdraw(self):
        _sende("setze", {"id": self._id, "opt": {"versteckt": True}})

    iconify = withdraw

    def deiconify(self):
        _sende("setze", {"id": self._id, "opt": {"versteckt": False}})


class Tk(Misc, Wm):
    _art = "fenster"
    _mehr = ["menu"]

    def __init__(self, screenName=None, baseName=None, className="Tk", useTk=True, sync=False, use=None):
        self._protokoll = {}
        self._titel = "tk"
        self._anlegen(None, {})
        if _wurzel[0] is None or not _wurzel[0]._lebt:
            _wurzel[0] = self
        self.title("tk")

    def destroy(self):
        Misc.destroy(self)
        if _wurzel[0] is self:
            _wurzel[0] = None
            _schluss[0] = True

    def report_callback_exception(self, exc, val, tb=None):
        _sende("fehler", {"fehler": val})


class Toplevel(Misc, Wm):
    _art = "fenster"
    _mehr = ["menu"]

    def __init__(self, master=None, cnf={}, **opt):
        self._protokoll = {}
        self._titel = "tk"
        self._anlegen(_standard(master), opt, cnf)
        self.title("tk")


class Frame(Widget):
    pass


class LabelFrame(Widget):
    _art = "labelframe"
    _mehr = ["text", "labelanchor"]


class Label(Widget):
    _art = "label"
    _mehr = ["text", "textvariable", "image", "compound", "wraplength", "underline"]


class Message(Label):
    _mehr = ["text", "textvariable", "aspect"]


class Button(Widget):
    _art = "button"
    _mehr = ["text", "textvariable", "image", "compound", "command", "wraplength", "underline", "default", "overrelief", "repeatdelay", "repeatinterval"]

    def _ereignis(self, e):
        self.invoke()

    def flash(self):
        pass


class Checkbutton(Widget):
    _art = "check"
    _mehr = ["text", "textvariable", "variable", "onvalue", "offvalue", "command", "image", "indicatoron", "selectcolor", "wraplength", "compound"]
    _vorgaben = {"onvalue": 1, "offvalue": 0}

    def __init__(self, master=None, cnf={}, **opt):
        if "variable" not in opt:
            opt["variable"] = IntVar()
        Widget.__init__(self, master, cnf, **opt)

    def _ereignis(self, e):
        self._opt["variable"]._setze(self._opt["onvalue"] if e["an"] else self._opt["offvalue"])
        self.invoke_command()

    def invoke_command(self):
        f = self._opt.get("command")
        if f:
            f()

    def select(self):
        self._opt["variable"].set(self._opt["onvalue"])

    def deselect(self):
        self._opt["variable"].set(self._opt["offvalue"])

    def toggle(self):
        v = self._opt["variable"]
        v.set(self._opt["offvalue"] if v._wert == self._opt["onvalue"] else self._opt["onvalue"])

    def invoke(self):
        self.toggle()
        self.invoke_command()


class Radiobutton(Widget):
    _art = "radio"
    _mehr = ["text", "textvariable", "variable", "value", "command", "image", "indicatoron", "selectcolor", "wraplength", "compound"]
    _vorgaben = {"value": ""}

    def _ereignis(self, e):
        v = self._opt.get("variable")
        if v is not None:
            v._setze(self._opt["value"])
        f = self._opt.get("command")
        if f:
            f()

    def select(self):
        self._opt["variable"].set(self._opt["value"])

    def deselect(self):
        self._opt["variable"].set("")

    def invoke(self):
        self._ereignis(None)


def _stelle(i, laenge, cursor=0):
    if i == "end":
        return laenge
    if i in ("insert", "active"):
        return cursor
    return max(0, min(laenge, int(i)))


class Entry(Widget):
    _art = "entry"
    _mehr = ["textvariable", "show", "insertbackground", "selectbackground", "selectforeground", "readonlybackground", "validate", "validatecommand", "vcmd", "invalidcommand", "exportselection", "insertwidth", "xscrollcommand", "text"]

    def __init__(self, master=None, cnf={}, **opt):
        self._text = ""
        self._cursor = 0
        Widget.__init__(self, master, cnf, **opt)

    def _setze_text(self, t, von_seite=False):
        v = self._opt.get("textvariable")
        if v is not None:
            v._setze(t, von_seite)
        else:
            self._text = t
            if not von_seite:
                _sende("wert", {"id": self._id, "wert": t})

    def _ereignis(self, e):
        self._cursor = e.get("cursor", 0)
        self._setze_text(e["wert"], True)
        self._geaendert()

    def _geaendert(self):
        pass

    def get(self):
        v = self._opt.get("textvariable")
        return str(v._wert) if v is not None else self._text

    def insert(self, index, string):
        t = self.get()
        i = _stelle(index, len(t), self._cursor)
        self._setze_text(t[:i] + str(string) + t[i:])

    def delete(self, first, last=None):
        t = self.get()
        a = _stelle(first, len(t), self._cursor)
        b = a + 1 if last is None else _stelle(last, len(t), self._cursor)
        self._setze_text(t[:a] + t[b:])

    def index(self, index):
        return _stelle(index, len(self.get()), self._cursor)

    def icursor(self, index):
        self._cursor = self.index(index)

    def select_range(self, start, end):
        _sende("markiere", {"id": self._id})

    selection_range = select_range

    def selection_clear(self):
        pass

    def xview(self, *a):
        pass


class Spinbox(Entry):
    _art = "spin"
    _mehr = Entry._mehr + ["from_", "to", "increment", "values", "wrap", "command", "format"]
    _vorgaben = {"from_": 0, "to": 100, "increment": 1}

    def __init__(self, master=None, cnf={}, **opt):
        Entry.__init__(self, master, cnf, **opt)
        if self.get() == "":
            w = self._opt.get("values")
            self._setze_text(str(w[0]) if w else str(self._opt["from_"]))

    def _geaendert(self):
        f = self._opt.get("command")
        if f:
            f()


class Scale(Widget):
    _art = "scale"
    _mehr = ["from_", "to", "resolution", "orient", "command", "variable", "label", "showvalue", "tickinterval", "length", "sliderlength", "troughcolor", "digits", "sliderrelief", "repeatdelay", "repeatinterval", "bigincrement", "value"]
    _vorgaben = {"from_": 0, "to": 100, "resolution": 1, "orient": "vertical", "showvalue": 1}

    def __init__(self, master=None, cnf={}, **opt):
        self._w0 = opt.get("value", opt.get("from_", self._vorgaben["from_"]))
        Widget.__init__(self, master, cnf, **opt)
        if self._opt.get("variable") is None:
            _sende("wert", {"id": self._id, "wert": self._w0})

    def _zahl(self, w):
        w = float(w)
        return int(w) if w == int(w) and float(self._opt["resolution"]) == int(float(self._opt["resolution"])) and float(self._opt["resolution"]) != 0 else w

    def _ereignis(self, e):
        w = self._zahl(e["wert"])
        self._w0 = w
        v = self._opt.get("variable")
        if v is not None:
            v._setze(w, True)
        f = self._opt.get("command")
        if f:
            f(str(w))

    def get(self):
        v = self._opt.get("variable")
        return self._zahl(v._wert if v is not None and v._wert != "" else self._w0)

    def set(self, value):
        a, b = float(self._opt["from_"]), float(self._opt["to"])
        value = max(min(a, b), min(max(a, b), float(value)))
        self._w0 = value
        v = self._opt.get("variable")
        if v is not None:
            v._setze(self._zahl(value))
        else:
            _sende("wert", {"id": self._id, "wert": value})


class Listbox(Widget):
    _art = "listbox"
    _mehr = ["selectmode", "listvariable", "yscrollcommand", "xscrollcommand", "selectbackground", "selectforeground", "exportselection", "activestyle"]

    def __init__(self, master=None, cnf={}, **opt):
        self._zeilen = []
        self._wahl = []
        Widget.__init__(self, master, cnf, **opt)
        v = self._opt.get("listvariable")
        if v is not None:
            self._zeilen = [str(x) for x in v._wert]
            self._zeige()

    def _zeige(self):
        _sende("liste", {"id": self._id, "zeilen": self._zeilen, "wahl": self._wahl})

    def _i(self, i):
        if i == "end":
            return len(self._zeilen)
        if i in ("active", "anchor"):
            return self._wahl[0] if self._wahl else 0
        return int(i)

    def _ereignis(self, e):
        self._wahl = e["wahl"]
        for f in self._bindungen.get("<<ListboxSelect>>", []):
            f(Event(widget=self, type="VirtualEvent"))

    def insert(self, index, *elements):
        i = self._i(index)
        self._zeilen[i:i] = [str(x) for x in elements]
        self._wahl = [w if w < i else w + len(elements) for w in self._wahl]
        self._zeige()

    def delete(self, first, last=None):
        a = min(self._i(first), len(self._zeilen) - 1) if first == "end" else self._i(first)
        b = a if last is None else self._i(last)
        del self._zeilen[a:b + 1]
        self._wahl = []
        self._zeige()

    def get(self, first, last=None):
        if last is None:
            i = self._i(first)
            i = i - 1 if first == "end" else i
            return self._zeilen[i] if 0 <= i < len(self._zeilen) else ""
        return tuple(self._zeilen[self._i(first):self._i(last) + 1])

    def size(self):
        return len(self._zeilen)

    def curselection(self):
        return tuple(self._wahl)

    def selection_set(self, first, last=None):
        n = list(range(self._i(first), (self._i(first) if last is None else self._i(last)) + 1))
        self._wahl = sorted(set(self._wahl + [i for i in n if i < len(self._zeilen)]))
        self._zeige()

    select_set = selection_set

    def selection_clear(self, first, last=None):
        b = self._i(first) if last is None else self._i(last)
        self._wahl = [w for w in self._wahl if not self._i(first) <= w <= b]
        self._zeige()

    select_clear = selection_clear

    def selection_includes(self, i):
        return self._i(i) in self._wahl

    def index(self, i):
        return self._i(i)

    def nearest(self, y):
        return self._wahl[0] if self._wahl else 0

    def activate(self, i):
        pass

    def itemconfig(self, index, **opt):
        pass

    itemconfigure = itemconfig

    def see(self, index):
        pass

    def yview(self, *a):
        pass

    def xview(self, *a):
        pass


class Text(Widget):
    _art = "text"
    _mehr = ["wrap", "yscrollcommand", "xscrollcommand", "undo", "spacing1", "spacing2", "spacing3", "insertbackground", "selectbackground", "selectforeground", "tabs", "maxundo", "exportselection", "insertwidth"]

    def __init__(self, master=None, cnf={}, **opt):
        self._text = ""
        self._cursor = 0
        Widget.__init__(self, master, cnf, **opt)

    def _pos(self, i):
        i = str(i)
        if i == "end":
            return len(self._text) + 1
        if i == "insert":
            return self._cursor
        teile = i.split()
        rest = i[len(teile[0]):].strip()
        if teile[0] in ("end", "insert"):
            p = self._pos(teile[0])
        elif teile[0].endswith("-1c") or teile[0].endswith("+1c"):
            return self._pos(teile[0][:-3]) + (1 if "+" in teile[0] else -1)
        else:
            if "." not in teile[0]:
                raise TclError('bad text index "' + i + '"')
            z, s = teile[0].split(".")
            zeilen = self._text.split("\n")
            n = int(z) - 1
            if n >= len(zeilen):
                return len(self._text) + 1
            n = max(0, n)
            p = sum([len(x) + 1 for x in zeilen[:n]]) + (len(zeilen[n]) if s == "end" else min(int(s), len(zeilen[n])))
        if rest:
            r = rest.replace(" ", "")
            if r.endswith("c") or r.endswith("chars"):
                p += int(r.replace("chars", "").replace("c", ""))
            elif r == "lineend":
                k = self._text.find("\n", p)
                p = len(self._text) if k < 0 else k
            elif r == "linestart":
                p = self._text.rfind("\n", 0, p) + 1
        return max(0, p)

    def _zeige(self):
        _sende("wert", {"id": self._id, "wert": self._text})

    def _ereignis(self, e):
        self._text = e["wert"]
        self._cursor = e.get("cursor", 0)

    def insert(self, index, chars, *args):
        if self._opt.get("state") == "disabled":
            return
        p = min(self._pos(index), len(self._text))
        self._text = self._text[:p] + str(chars) + self._text[p:]
        self._cursor = p + len(str(chars))
        self._zeige()

    def delete(self, index1, index2=None):
        if self._opt.get("state") == "disabled":
            return
        a = self._pos(index1)
        b = a + 1 if index2 is None else self._pos(index2)
        self._text = self._text[:a] + self._text[b:]
        self._zeige()

    def replace(self, index1, index2, chars, *args):
        self.delete(index1, index2)
        self.insert(index1, chars)

    def get(self, index1, index2=None):
        a = self._pos(index1)
        b = a + 1 if index2 is None else self._pos(index2)
        return (self._text + "\n")[a:b]

    def index(self, index):
        p = min(self._pos(index), len(self._text))
        v = self._text[:p]
        return str(v.count("\n") + 1) + "." + str(p - (v.rfind("\n") + 1))

    def see(self, index):
        _sende("zeige", {"id": self._id})

    def yview(self, *a):
        pass

    def xview(self, *a):
        pass

    def mark_set(self, name, index):
        if name == "insert":
            self._cursor = self._pos(index)

    def tag_configure(self, tag, **opt):
        pass

    tag_config = tag_configure

    def tag_add(self, *a):
        pass

    tag_remove = tag_add
    tag_delete = tag_add

    def edit_undo(self):
        pass


class Scrollbar(Widget):
    _art = "scrollbar"
    _mehr = ["orient", "command", "troughcolor", "jump"]

    def set(self, *a):
        pass


class Menu(Widget):
    _art = "menu"
    _mehr = ["tearoff", "title", "postcommand"]

    def __init__(self, master=None, cnf={}, **opt):
        self._eintraege = []
        Widget.__init__(self, master, cnf, **opt)

    def _zeige(self):
        _sende("menue", {"id": self._id, "eintraege": [{k: _einfach(e[k]) for k in e if k != "command"} for e in self._eintraege]})

    def add(self, itemType, cnf={}, **opt):
        e = dict(cnf); e.update(opt); e["typ"] = itemType
        self._eintraege.append(e)
        self._zeige()

    def add_command(self, cnf={}, **opt):
        self.add("command", cnf, **opt)

    def add_cascade(self, cnf={}, **opt):
        self.add("cascade", cnf, **opt)

    def add_separator(self, cnf={}, **opt):
        self.add("separator", cnf, **opt)

    def add_checkbutton(self, cnf={}, **opt):
        self.add("checkbutton", cnf, **opt)

    def add_radiobutton(self, cnf={}, **opt):
        self.add("radiobutton", cnf, **opt)

    def _i(self, index):
        if index in ("end", "last"):
            return len(self._eintraege) - 1
        if isinstance(index, str) and not index.isdigit():
            for i in range(len(self._eintraege)):
                if self._eintraege[i].get("label") == index:
                    return i
            raise TclError('bad menu entry index "' + index + '"')
        return int(index)

    def entryconfigure(self, index, cnf=None, **opt):
        self._eintraege[self._i(index)].update(opt)
        self._zeige()

    entryconfig = entryconfigure

    def delete(self, index1, index2=None):
        a = self._i(index1)
        b = a if index2 is None else self._i(index2)
        del self._eintraege[a:b + 1]
        self._zeige()

    def _ereignis(self, e):
        x = self._eintraege[e["nr"]]
        v = x.get("variable")
        if v is not None:
            if x["typ"] == "radiobutton":
                v.set(x.get("value", x.get("label")))
            else:
                v.set(x.get("offvalue", 0) if v._wert == x.get("onvalue", 1) else x.get("onvalue", 1))
        if x.get("command"):
            x["command"]()

    def post(self, x, y):
        _sende("popup", {"id": self._id, "x": x, "y": y})

    tk_popup = post


def _flach(l):
    out = []
    for x in l:
        if isinstance(x, (list, tuple)):
            out += _flach(x)
        else:
            out.append(x)
    return out


class Canvas(Widget):
    _art = "canvas"
    _mehr = ["scrollregion", "xscrollcommand", "yscrollcommand", "closeenough", "confine", "insertbackground", "selectbackground"]
    _vorgaben = {"width": 378, "height": 265}

    def __init__(self, master=None, cnf={}, **opt):
        self._dinge = {}
        self._dnr = 0
        self._tagbind = {}
        Widget.__init__(self, master, cnf, **opt)

    def _neues(self, art, punkte, opt):
        self._dnr += 1
        t = opt.pop("tags", opt.pop("tag", ()))
        t = tuple(t.split()) if isinstance(t, str) else tuple(t)
        p = [float(x) for x in _flach(punkte)]
        n = len(p)
        if art in ("rectangle", "oval", "arc") and n != 4:
            raise TclError("wrong # coordinates: expected 4, got " + str(n))
        if art in ("text", "image", "window") and n != 2:
            raise TclError("wrong # coordinates: expected 2, got " + str(n))
        if art == "line" and n < 4:
            raise TclError("wrong # coordinates: expected at least 4, got " + str(n))
        if art in ("line", "polygon") and n % 2:
            raise TclError("wrong # coordinates: expected an even number, got " + str(n))
        self._dinge[self._dnr] = {"art": art, "p": p, "opt": opt, "tags": t}
        _sende("ding", {"id": self._id, "nr": self._dnr, "art": art, "p": p, "opt": {k: _einfach(opt[k]) for k in opt}})
        return self._dnr

    def create_line(self, *p, **opt):
        return self._neues("line", p, opt)

    def create_rectangle(self, *p, **opt):
        return self._neues("rectangle", p, opt)

    def create_oval(self, *p, **opt):
        return self._neues("oval", p, opt)

    def create_polygon(self, *p, **opt):
        return self._neues("polygon", p, opt)

    def create_arc(self, *p, **opt):
        return self._neues("arc", p, opt)

    def create_text(self, *p, **opt):
        return self._neues("text", p, opt)

    def create_image(self, *p, **opt):
        return self._neues("image", p, opt)

    def create_window(self, *p, **opt):
        w = opt.get("window")
        q = _flach(p)
        if w is not None:
            w._ordne("place", {"x": q[0], "y": q[1], "anchor": opt.get("anchor", "center")})
        return self._neues("window", p, {})

    def _finde(self, t):
        if t == "all":
            return list(self._dinge.keys())
        if isinstance(t, int):
            return [t] if t in self._dinge else []
        if t == "current":
            return [self._jetzt] if getattr(self, "_jetzt", None) in self._dinge else []
        if str(t).isdigit():
            return self._finde(int(t))
        return [n for n in self._dinge if t in self._dinge[n]["tags"]]

    def _schicke(self, n):
        d = self._dinge[n]
        _sende("ding", {"id": self._id, "nr": n, "art": d["art"], "p": d["p"], "opt": {k: _einfach(d["opt"][k]) for k in d["opt"]}})

    def move(self, t, dx, dy):
        for n in self._finde(t):
            p = self._dinge[n]["p"]
            self._dinge[n]["p"] = [p[i] + (dy if i % 2 else dx) for i in range(len(p))]
            self._schicke(n)

    def moveto(self, t, x="", y=""):
        b = self.bbox(t)
        if b:
            self.move(t, 0 if x == "" else x - b[0], 0 if y == "" else y - b[1])

    def coords(self, t, *p):
        l = self._finde(t)
        if not l:
            return []
        if not p:
            return list(self._dinge[l[0]]["p"])
        self._dinge[l[0]]["p"] = [float(x) for x in _flach(p)]
        self._schicke(l[0])

    def itemconfigure(self, t, cnf=None, **opt):
        for n in self._finde(t):
            if "tags" in opt:
                tg = opt["tags"]
                self._dinge[n]["tags"] = tuple(tg.split()) if isinstance(tg, str) else tuple(tg)
            self._dinge[n]["opt"].update({k: opt[k] for k in opt if k != "tags"})
            self._schicke(n)

    itemconfig = itemconfigure

    def itemcget(self, t, option):
        l = self._finde(t)
        return self._dinge[l[0]]["opt"].get(option, "") if l else ""

    def delete(self, *ts):
        for t in ts:
            for n in self._finde(t):
                del self._dinge[n]
                _sende("dingweg", {"id": self._id, "nr": n})

    def bbox(self, *ts):
        b = None
        for t in ts:
            for n in self._finde(t):
                d = self._dinge[n]
                if d["art"] in ("text", "image"):
                    g = _h.cmd("image", {"ding": n, "groesse": self._id}) or (0, 0)
                    a = str(d["opt"].get("anchor", "center"))
                    x = d["p"][0] - (0 if "w" in a else g[0] if "e" in a and a != "center" else g[0] / 2)
                    y = d["p"][1] - (0 if "n" in a and a != "center" else g[1] if "s" in a else g[1] / 2)
                    r = [x, y, x + g[0], y + g[1]]
                else:
                    r = [min(d["p"][0::2]), min(d["p"][1::2]), max(d["p"][0::2]), max(d["p"][1::2])]
                b = r if b is None else [min(b[0], r[0]), min(b[1], r[1]), max(b[2], r[2]), max(b[3], r[3])]
        return tuple([int(round(x)) for x in b]) if b else None

    def find_withtag(self, t):
        return tuple(self._finde(t))

    def find_all(self):
        return tuple(self._dinge.keys())

    def find_overlapping(self, x1, y1, x2, y2):
        out = []
        for n in self._dinge:
            b = self.bbox(n)
            if b and b[0] <= max(x1, x2) and b[2] >= min(x1, x2) and b[1] <= max(y1, y2) and b[3] >= min(y1, y2):
                out.append(n)
        return tuple(out)

    def find_closest(self, x, y, halo=None, start=None):
        beste = None
        for n in self._dinge:
            b = self.bbox(n)
            if b:
                dx = max(b[0] - x, 0, x - b[2]); dy = max(b[1] - y, 0, y - b[3])
                if beste is None or dx * dx + dy * dy <= beste[0]:
                    beste = (dx * dx + dy * dy, n)
        return (beste[1],) if beste else ()

    def gettags(self, t):
        l = self._finde(t)
        return self._dinge[l[0]]["tags"] if l else ()

    def addtag_withtag(self, neu, t):
        for n in self._finde(t):
            self._dinge[n]["tags"] = self._dinge[n]["tags"] + (neu,)

    def dtag(self, t, weg=None):
        for n in self._finde(t):
            self._dinge[n]["tags"] = tuple([x for x in self._dinge[n]["tags"] if x != (weg or t)])

    def tag_bind(self, t, sequence=None, func=None, add=None):
        self._tagbind.setdefault(t, {})[sequence] = [func]
        _sende("bind", {"id": self._id, "folge": sequence})

    def tag_raise(self, t, above=None):
        for n in self._finde(t):
            self._dinge[n] = self._dinge.pop(n)
            _sende("dingvorn", {"id": self._id, "nr": n, "vorn": True})

    lift = tkraise = tag_raise

    def tag_lower(self, t, below=None):
        for n in self._finde(t):
            d = {n: self._dinge.pop(n)}
            d.update(self._dinge)
            self._dinge = d
            _sende("dingvorn", {"id": self._id, "nr": n, "vorn": False})

    lower = tag_lower

    def canvasx(self, x, gridspacing=None):
        return float(x)

    def canvasy(self, y, gridspacing=None):
        return float(y)

    def xview(self, *a):
        pass

    def yview(self, *a):
        pass


# Ereignisse zuordnen
_schluss = [False]
_fokus = [None]
_MAUS = {"ButtonPress": ["Button", "ButtonPress"], "ButtonRelease": ["ButtonRelease"]}
_ZEICHEN = {"plus": "+", "minus": "-", "period": ".", "comma": ","}


def _passt(folge, e):
    """Wie genau passt eine Bindung wie <Control-s> oder <Button-1>? 0 heißt gar nicht."""
    f = str(folge)
    art = e["art"]
    if not f.startswith("<"):
        return 2 if art == "KeyPress" and e.get("char") == f else 0
    if f.startswith("<<"):
        return 0
    t = f[1:-1].split("-")
    if f == "<-->":
        t = ["-"]
    mod = []
    while len(t) > 1 and t[0] in ("Control", "Shift", "Alt", "Double", "Triple", "B1", "B2", "B3", "Button1", "Any", "Command", "Mod1", "Lock"):
        mod.append(t.pop(0))
    if "Control" in mod and not e.get("strg"):
        return 0
    if "Shift" in mod and not e.get("shift"):
        return 0
    if "Alt" in mod and not e.get("alt"):
        return 0
    if "Double" in mod and e.get("mal", 1) < 2:
        return 0
    g = 1 + len(mod)
    n, d = t[0], t[1] if len(t) > 1 else None
    if n in ("Key", "KeyPress", "KeyRelease"):
        if art != ("KeyRelease" if n == "KeyRelease" else "KeyPress"):
            return 0
        return g if d is None else (g + 1 if e.get("keysym") == d else 0)
    if n in ("1", "2", "3") and d is None:
        return g + 1 if art == "ButtonPress" and e.get("num") == int(n) else 0
    if n in ("Button", "ButtonPress", "ButtonRelease"):
        if art != ("ButtonRelease" if n == "ButtonRelease" else "ButtonPress"):
            return 0
        return g if d is None else (g + 1 if e.get("num") == int(d) else 0)
    if n == "Motion":
        if art != "Motion":
            return 0
        k = [m for m in mod if m in ("B1", "B2", "B3", "Button1")]
        return g if not k or e.get("num") == int(k[0][-1]) else 0
    if n in ("Enter", "Leave", "FocusIn", "FocusOut", "Configure", "MouseWheel", "Destroy", "Map"):
        return g if art == n else 0
    return g + 1 if art == "KeyPress" and e.get("keysym") == n else 0


def _rufe(bindungen, w, e):
    beste, wo = 0, None
    for f in bindungen:
        p = _passt(f, e)
        if p > beste:
            beste, wo = p, f
    if not wo:
        return None
    ev = Event(widget=w, type=e["art"])
    for k in ("x", "y", "x_root", "y_root", "char", "keysym", "keycode", "num", "delta", "width", "height", "state"):
        if k in e:
            setattr(ev, k, e[k])
    erg = None
    for fn in list(bindungen[wo]):
        erg = fn(ev)
    return erg


def _verarbeite(e):
    # Wie im echten tkinter: ein Fehler in einer Ereignismethode wird gemeldet, das Fenster läuft weiter.
    try:
        _behandle(e)
    except Exception as f:
        r = _wurzel[0]
        if r is None:
            _sende("fehler", {"fehler": f})
        else:
            r.report_callback_exception(type(f), f, None)


def _behandle(e):
    a = e["a"]
    if a == "timer":
        t = _timer.pop(e["id"], None)
        if t:
            t[0](*t[1])
        return
    w = _alle.get(e["id"])
    if w is None:
        return
    if a == "wert":
        w._ereignis(e)
    elif a == "zu":
        f = w._protokoll.get("WM_DELETE_WINDOW")
        if f:
            f()
        else:
            w.destroy()
    elif a == "ereignis":
        if e["art"] == "FocusIn":
            _fokus[0] = w._id
        if e.get("ding") is not None:
            w._jetzt = e["ding"]
            for t in [e["ding"]] + list(w._dinge[e["ding"]]["tags"] if e["ding"] in w._dinge else ()) + ["all"]:
                if t in w._tagbind:
                    _rufe(w._tagbind[t], w, e)
        if _rufe(w._bindungen, w, e) == "break":
            return
        if w._lebt and e["art"] not in ("Enter", "Leave", "FocusIn", "FocusOut", "Configure"):
            f = w._fenster()
            if f is not w:
                if _rufe(f._bindungen, w, e) == "break":
                    return
            _rufe(_bind_all, w, e)


def _hauptschleife():
    if _wurzel[0] is None:
        return
    _schluss[0] = False
    _sende("schleife", {})
    while not _schluss[0]:
        for e in _json.loads(_h.next_event(False)):
            _verarbeite(e)
            if _schluss[0]:
                break


mainloop = _hauptschleife


def _dialog(art, titel, text, start=None):
    return _h.dialog("tk-" + art, str(titel or ""), str(text or ""), start)
`;

const TTK = String.raw`
import tkinter as _tk
from tkinter import TclError, Widget as _Widget

class Style:
    def __init__(self, master=None):
        pass
    def configure(self, style, query_opt=None, **kw):
        pass
    def map(self, style, query_opt=None, **kw):
        return {}
    def theme_use(self, themename=None):
        return "clam"
    def theme_names(self):
        return ("clam", "alt", "default", "classic")


class _Zustand:
    def state(self, statespec=None):
        if statespec:
            for s in statespec:
                if s == "disabled":
                    self.configure(state="disabled")
                elif s == "!disabled":
                    self.configure(state="normal")
        return ()

    def instate(self, statespec, callback=None, *args):
        return (self._opt.get("state") == "disabled") == ("disabled" in statespec)


class Widget(_Zustand, _Widget):
    pass

class Frame(_Zustand, _tk.Frame):
    pass

class LabelFrame(_Zustand, _tk.LabelFrame):
    pass
Labelframe = LabelFrame

class Label(_Zustand, _tk.Label):
    pass

class Button(_Zustand, _tk.Button):
    pass

class Checkbutton(_Zustand, _tk.Checkbutton):
    pass

class Radiobutton(_Zustand, _tk.Radiobutton):
    pass

class Entry(_Zustand, _tk.Entry):
    pass

class Spinbox(_Zustand, _tk.Spinbox):
    pass

class Scrollbar(_Zustand, _tk.Scrollbar):
    pass

class Scale(_Zustand, _tk.Scale):
    _vorgaben = {"from_": 0, "to": 1.0, "resolution": 0, "orient": "horizontal", "showvalue": 0}


class Combobox(_Zustand, _tk.Entry):
    _art = "combo"
    _mehr = _tk.Entry._mehr + ["values", "postcommand"]

    def _geaendert(self):
        for f in self._bindungen.get("<<ComboboxSelected>>", []):
            f(_tk.Event(widget=self, type="VirtualEvent"))

    def set(self, value):
        self._setze_text(str(value))

    def current(self, newindex=None):
        w = [str(x) for x in (self._opt.get("values") or [])]
        if newindex is None:
            return w.index(self.get()) if self.get() in w else -1
        if not 0 <= newindex < len(w):
            raise TclError("Index " + str(newindex) + " out of range")
        self.set(w[newindex])


class Progressbar(_Zustand, _Widget):
    _art = "progress"
    _mehr = ["orient", "length", "mode", "maximum", "value", "variable"]
    _vorgaben = {"orient": "horizontal", "length": 100, "maximum": 100, "value": 0}

    def step(self, amount=1.0):
        v = self._opt.get("variable")
        if v is not None:
            v.set((v.get() + amount) % self._opt["maximum"])
        else:
            self.configure(value=(self._opt["value"] + amount) % self._opt["maximum"])

    def start(self, interval=None):
        self._laeuft = True
        def weiter():
            if self._laeuft and self._lebt:
                self.step(1)
                self.after(interval or 50, weiter)
        weiter()

    def stop(self):
        self._laeuft = False


class Separator(_Zustand, _Widget):
    _art = "separator"
    _mehr = ["orient"]


class Sizegrip(_Zustand, _tk.Frame):
    pass


class Notebook(_Zustand, _Widget):
    _art = "notebook"

    def add(self, child, text="", **kw):
        self._seiten = getattr(self, "_seiten", [])
        self._seiten.append([child, text])
        child._layout = ("notebook", {})
        self._zeige()
        if len(self._seiten) == 1:
            self.select(0)

    def _zeige(self):
        _tk._sende("seiten", {"id": self._id, "seiten": [[s[0]._id, s[1]] for s in self._seiten]})

    def _ereignis(self, e):
        self._offen = e["nr"]
        for f in self._bindungen.get("<<NotebookTabChanged>>", []):
            f(_tk.Event(widget=self, type="VirtualEvent"))

    def index(self, tab):
        if tab == "current":
            return getattr(self, "_offen", 0)
        if tab == "end":
            return len(self._seiten)
        if isinstance(tab, int):
            return tab
        for i in range(len(self._seiten)):
            if self._seiten[i][0] is tab or self._seiten[i][0]._w == str(tab):
                return i
        raise TclError("Slave index out of bounds")

    def select(self, tab=None):
        if tab is None:
            return self._seiten[self.index("current")][0]._w
        self._offen = self.index(tab)
        _tk._sende("seite", {"id": self._id, "nr": self._offen})

    def tab(self, tab, option=None, **kw):
        s = self._seiten[self.index(tab)]
        if "text" in kw:
            s[1] = kw["text"]
            self._zeige()
        return s[1] if option == "text" else {"text": s[1]}

    def tabs(self):
        return tuple([s[0]._w for s in self._seiten])


class Treeview(_Zustand, _Widget):
    _art = "tree"
    _mehr = ["columns", "show", "displaycolumns", "selectmode", "yscrollcommand", "xscrollcommand"]
    _vorgaben = {"columns": (), "show": "tree headings"}

    def __init__(self, master=None, **opt):
        self._knoten = {"": {"kinder": [], "text": "", "values": (), "eltern": None, "open": True}}
        self._koepfe = {}
        self._breiten = {}
        self._wahl = []
        self._zaehler = 0
        _Widget.__init__(self, master, **opt)

    def _zeige(self):
        out = []
        def geh(k, tiefe):
            for i in self._knoten[k]["kinder"]:
                x = self._knoten[i]
                out.append([i, tiefe, str(x["text"]), [str(v) for v in x["values"]], x["open"], len(x["kinder"]) > 0])
                if x["open"]:
                    geh(i, tiefe + 1)
        geh("", 0)
        _tk._sende("baum", {"id": self._id, "zeilen": out, "koepfe": {k: self._koepfe[k][0] for k in self._koepfe}, "breiten": self._breiten, "wahl": self._wahl})

    def heading(self, column, option=None, text="", command=None, anchor=None, **kw):
        self._koepfe[str(column)] = (text or column, command)
        self._zeige()

    def column(self, column, option=None, width=None, **kw):
        if width is not None:
            self._breiten[str(column)] = width
            self._zeige()

    def insert(self, parent, index, iid=None, text="", values=(), open=False, **kw):
        self._zaehler += 1
        i = str(iid) if iid is not None else "I%03X" % self._zaehler
        self._knoten[i] = {"kinder": [], "text": text, "values": tuple(values) if not isinstance(values, str) else (values,), "eltern": parent, "open": open}
        k = self._knoten[parent]["kinder"]
        k.insert(len(k) if index == "end" else int(index), i)
        self._zeige()
        return i

    def delete(self, *items):
        for i in items:
            for c in list(self._knoten[i]["kinder"]):
                self.delete(c)
            self._knoten[self._knoten[i]["eltern"]]["kinder"].remove(i)
            del self._knoten[i]
            self._wahl = [w for w in self._wahl if w != i]
        self._zeige()

    def get_children(self, item=""):
        return tuple(self._knoten[item or ""]["kinder"])

    def item(self, item, option=None, **kw):
        k = self._knoten[item]
        if kw:
            k.update({x: kw[x] for x in kw})
            self._zeige()
        elif option:
            return k[option]
        else:
            return {"text": k["text"], "values": list(k["values"]), "open": k["open"]}

    def set(self, item, column=None, value=None):
        k = self._knoten[item]
        s = list(self._opt["columns"])
        if value is None:
            d = {s[i]: v for i, v in enumerate(k["values"])}
            return d if column is None else d[column]
        v = list(k["values"]) + [""] * (len(s) - len(k["values"]))
        v[s.index(column)] = value
        k["values"] = tuple(v)
        self._zeige()

    def selection(self):
        return tuple(self._wahl)

    def selection_set(self, *items):
        self._wahl = list(_tk._flach(items))
        self._zeige()

    def focus(self, item=None):
        return self._wahl[0] if self._wahl else ""

    def parent(self, item):
        return self._knoten[item]["eltern"]

    def yview(self, *a):
        pass

    def _ereignis(self, e):
        if "kopf" in e:
            f = self._koepfe.get(e["kopf"], (None, None))[1]
            if f:
                f()
            return
        if "auf" in e:
            self._knoten[e["auf"]]["open"] = not self._knoten[e["auf"]]["open"]
            self._zeige()
            return
        self._wahl = e["wahl"]
        for f in self._bindungen.get("<<TreeviewSelect>>", []):
            f(_tk.Event(widget=self, type="VirtualEvent"))
`;

const BOX = String.raw`
from tkinter import _dialog

def showinfo(title=None, message=None, **o):
    _dialog("info", title, message)
    return "ok"

def showwarning(title=None, message=None, **o):
    _dialog("warnung", title, message)
    return "ok"

def showerror(title=None, message=None, **o):
    _dialog("fehler", title, message)
    return "ok"

def askyesno(title=None, message=None, **o):
    return _dialog("janein", title, message) == "ja"

def askquestion(title=None, message=None, **o):
    return "yes" if _dialog("janein", title, message) == "ja" else "no"

def askokcancel(title=None, message=None, **o):
    return _dialog("okabbruch", title, message) == "ja"

def askretrycancel(title=None, message=None, **o):
    return _dialog("nochmal", title, message) == "ja"

def askyesnocancel(title=None, message=None, **o):
    a = _dialog("janeinabbruch", title, message)
    return True if a == "ja" else False if a == "nein" else None
`;
const EINFACH = String.raw`
from tkinter import _dialog, messagebox as _m

def askstring(title, prompt, initialvalue="", **o):
    return _dialog("text", title, prompt, initialvalue or "")

def _zahl(f, wie, title, prompt, o):
    start = o.get("initialvalue")
    while True:
        a = _dialog("text", title, prompt, "" if start is None else str(start))
        if a is None:
            return None
        try:
            z = f(a)
        except ValueError:
            _m.showwarning("Eingabe passt nicht", "Das ist keine " + wie + ". Bitte noch einmal.")
            continue
        if o.get("minvalue") is not None and z < o["minvalue"]:
            _m.showwarning("Zu klein", "Die kleinste erlaubte Zahl ist " + str(o["minvalue"]) + ". Bitte noch einmal.")
        elif o.get("maxvalue") is not None and z > o["maxvalue"]:
            _m.showwarning("Zu groß", "Die größte erlaubte Zahl ist " + str(o["maxvalue"]) + ". Bitte noch einmal.")
        else:
            return z

def askinteger(title, prompt, **o):
    return _zahl(int, "ganze Zahl", title, prompt, o)

def askfloat(title, prompt, **o):
    return _zahl(float, "Zahl (Kommazahlen mit Punkt)", title, prompt, o)
`;
const FONT = String.raw`
NORMAL = "normal"; BOLD = "bold"; ITALIC = "italic"; ROMAN = "roman"

class Font:
    def __init__(self, root=None, font=None, name=None, exists=False, family="Segoe UI", size=9, weight="normal", slant="roman", underline=0, overstrike=0):
        self._d = {"family": family, "size": size, "weight": weight, "slant": slant, "underline": underline}

    def _als_tupel(self):
        d = self._d
        return (d["family"], d["size"], " ".join([x for x in (d["weight"], d["slant"], "underline" if d["underline"] else "") if x not in ("normal", "roman", "")]))

    def configure(self, **o):
        self._d.update(o)

    config = configure

    def cget(self, k):
        return self._d[k]

    def measure(self, text):
        return int(len(text) * abs(self._d["size"]) * 0.75)

    def metrics(self, k=None):
        return int(abs(self._d["size"]) * 1.7)
`;
const ROLLTEXT = `from tkinter import Text\n\nclass ScrolledText(Text):\n    pass\n`;
const KONST = `from tkinter import *\n`;
const DATEI = String.raw`
def _nicht(*a, **k):
    raise RuntimeError("Dateidialoge gibt es im Browser nicht. Öffne eine Datei mit open('name.txt').")

askopenfilename = asksaveasfilename = askopenfile = asksaveasfile = askdirectory = askopenfilenames = _nicht
`;
export const TK = { 'tkinter': INIT, 'tkinter.ttk': TTK, 'tkinter.messagebox': BOX, 'tkinter.simpledialog': EINFACH, 'tkinter.font': FONT, 'tkinter.scrolledtext': ROLLTEXT, 'tkinter.constants': KONST, 'tkinter.filedialog': DATEI };
/** Für Natters readModule: Quelltext eines tkinter-Moduls. */
export const liesTk = (name) => (name in TK ? { source: TK[name], file: name === 'tkinter' ? 'tkinter/__init__.py' : name.replace('.', '/') + '.py', package: name === 'tkinter' } : null);
