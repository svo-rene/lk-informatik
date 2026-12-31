// Schaltungen aus LogicSim 2.x (.lsim) lesen. Das Format ist ein serialisiertes Java-Objekt,
// deshalb steckt hier ein kleiner Leser für den Java-Serialisierungsstrom (nur Daten, es wird nichts ausgeführt).

export function liesJava(puffer) {
  // Bricht die Datei mittendrin ab, liest der Leser ins Leere (RangeError, TypeError): das in Worten sagen
  try { return lies(puffer); } catch (e) { if (e instanceof RangeError || e instanceof TypeError) throw new Error('Die Datei ist leer oder unvollständig. Speichere sie in LogicSim neu und öffne sie noch einmal.'); throw e; }
}
function lies(puffer) {
  const v = new DataView(puffer);
  let p = 0;
  const u8 = () => v.getUint8(p++), u16 = () => { p += 2; return v.getUint16(p - 2); }, i32 = () => { p += 4; return v.getInt32(p - 4); };
  const utf = (n = u16()) => { const s = new TextDecoder().decode(new Uint8Array(puffer, p, n)); p += n; return s; };
  if (u16() !== 0xaced || u16() !== 5) throw new Error('Das ist keine LogicSim-Datei.');
  const griffe = [], merke = (x) => { griffe.push(x); return x; };
  const prim = { B: () => { p += 1; return v.getInt8(p - 1); }, C: () => String.fromCharCode(u16()), D: () => { p += 8; return v.getFloat64(p - 8); }, F: () => { p += 4; return v.getFloat32(p - 4); }, I: i32, J: () => { p += 8; return Number(v.getBigInt64(p - 8)); }, S: () => { p += 2; return v.getInt16(p - 2); }, Z: () => !!u8() };
  const klasse = () => {
    const t = u8();
    if (t === 0x70) return null;
    if (t === 0x71) return griffe[i32() - 0x7e0000];
    if (t !== 0x72) throw new Error('Unbekannter Aufbau der Datei.');
    const k = merke({ name: utf(), felder: [] });
    p += 8;
    k.flags = u8();
    for (let n = u16(); n; n--) { const typ = String.fromCharCode(u8()), name = utf(); if (typ === 'L' || typ === '[') inhalt(); k.felder.push([typ, name]); }
    zusatz();
    k.ober = klasse();
    return k;
  };
  const zusatz = () => { const l = []; for (;;) { if (v.getUint8(p) === 0x78) { p++; return l; } const t = v.getUint8(p); if (t === 0x77) { p++; const n = u8(); p += n; continue; } if (t === 0x7a) { p++; const n = i32(); p += n; continue; } l.push(inhalt()); } };
  function inhalt() {
    const t = u8();
    switch (t) {
      case 0x70: return null;
      case 0x71: return griffe[i32() - 0x7e0000];
      case 0x74: { const i = griffe.length; griffe.push(null); return (griffe[i] = utf()); }
      case 0x72: p--; return klasse();
      case 0x75: { const k = klasse(), a = merke([]), n = i32(), typ = k.name[1]; for (let i = 0; i < n; i++) a.push(prim[typ] ? prim[typ]() : inhalt()); return a; }
      case 0x73: {
        const k = klasse(), o = merke({ $: k.name }), kette = [];
        for (let x = k; x; x = x.ober) kette.unshift(x);
        for (const x of kette) {
          for (const [typ, name] of x.felder) o[name] = prim[typ] ? prim[typ]() : inhalt();
          if (x.flags & 1) { const l = zusatz(); if (l.length) (o.$zusatz ??= []).push(...l); }
        }
        return o;
      }
      case 0x7e: { const k = klasse(), o = merke({ $: k.name }); o.wert = inhalt(); return o; }
      default: throw new Error('Unbekannter Aufbau der Datei (0x' + t.toString(16) + ').');
    }
  }
  return inhalt();
}
