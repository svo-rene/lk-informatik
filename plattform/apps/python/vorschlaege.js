// Vorschlagsliste im Editor: eigene Namen und die Wörter aus dem Unterricht, passend zum Wortanfang.
// Die Liste von CodeMirror bringt sonst alle eingebauten Namen und Fehlerklassen mit (breakpoint, ZeroDivisionError, __import__).
const EINGEBAUT = new Set('False None True abs all any bool chr dict enumerate float input int isinstance len list max min open ord print range reversed round set sorted str sum super tuple type zip'.split(' '));
// Fehlerklassen nur dort, wo man eine braucht: hinter except und raise
const AUSNAHMEN = new Set('Exception FileNotFoundError IndexError KeyError TypeError ValueError ZeroDivisionError'.split(' '));

export function vorschlaege(context) {
  const quellen = context.state.languageDataAt('autocomplete', context.pos), liste = new Map();
  let von = null;
  for (const quelle of quellen) {
    const r = quelle(context); if (!r?.options) continue;
    const getippt = context.state.sliceDoc(r.from, context.pos), klein = getippt.toLowerCase();
    // Vorlagen (def, for, while …) nur am Zeilenanfang, sonst stünde nach „x in“ plötzlich eine ganze Schleife bereit
    const davor = context.state.sliceDoc(context.state.doc.lineAt(r.from).from, r.from), amAnfang = !/\S/.test(davor), ausnahme = /^\s*(except|raise)[ (]+$/.test(davor);
    const ausPython = r.options.some((o) => o.label === 'print' && o.type === 'function');
    for (const o of r.options) {
      if (o.label === getippt || !o.label.toLowerCase().startsWith(klein) || o.label.startsWith('__')) continue;
      if (ausPython && (o.type === 'keyword' ? !amAnfang : !EINGEBAUT.has(o.label) && !(ausnahme && AUSNAHMEN.has(o.label)))) continue;
      if (!liste.has(o.label)) liste.set(o.label, o);
    }
    von = r.from;
  }
  return liste.size ? { from: von, options: [...liste.values()] } : null;
}
