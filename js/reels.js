// Die reëls van “Pad deur die branders”, sonder enige skerm. Die speletjie, die bordmaker en die toets gebruik almal hierdie lêer.
// ’n Bord is ’n vierkant van n × n vakkies: . water  R rots  ^ > v < stroom  B begin (strand)  S skip.
export const D = { "^": [-1, 0], ">": [0, 1], v: [1, 0], "<": [0, -1] };
export const KANTE = Object.keys(D);
const TEEN = { "^": "v", v: "^", "<": ">", ">": "<" };

export function lees(rye) {
  const n = rye.length, vak = rye.join("");
  return { n, vak, strand: vak.indexOf("B"), skip: vak.indexOf("S") };
}
export function buur({ n }, c, kant) {
  const r = Math.floor(c / n) + D[kant][0], k = (c % n) + D[kant][1];
  return r < 0 || k < 0 || r >= n || k >= n ? -1 : r * n + k;
}
/** Een swemslag: waar kom die perd tot rus, en deur watter vakkies? Of hoekom kan hy nie? */
export function swem(b, c, kant) {
  let t = buur(b, c, kant);
  if (t < 0) return { kan: false, hoekom: "rand" };
  if (b.vak[t] === "R") return { kan: false, hoekom: "rots" };
  if (b.vak[t] === TEEN[kant]) return { kan: false, hoekom: "teen" };
  const deur = [t];
  while (D[b.vak[t]] && deur.length < 60) {
    t = buur(b, t, b.vak[t]);
    if (t < 0 || b.vak[t] === "R") return { kan: false, hoekom: "rots" };
    deur.push(t);
  }
  return t === c || deur.length >= 60 ? { kan: false, hoekom: "teen" } : { kan: true, na: t, deur };
}
/** Die kortste pad, as ’n lys van { kant, na, deur }. null as daar geen pad is nie. */
export function kortste(b, van, na) {
  const kom = new Map([[van, null]]), ry = [van];
  for (const c of ry) {
    if (c === na) {
      const pad = [];
      for (let x = c; kom.get(x); x = kom.get(x).van) pad.unshift(kom.get(x));
      return pad;
    }
    for (const kant of KANTE) {
      const s = swem(b, c, kant);
      if (s.kan && !kom.has(s.na)) { kom.set(s.na, { van: c, kant, na: s.na, deur: s.deur }); ry.push(s.na); }
    }
  }
  return null;
}
