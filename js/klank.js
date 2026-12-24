// Alle klanke van die werf. Die blaaier maak hulle self; daar is geen klanklêers of lisensies nie.
// ’n Foon se luidspreker speel amper niks onder 300 Hz nie. Lae slae kry daarom ook hoër bolyn (sien slag()).
// Luister na almal: gereedskap/maak_klankblad.py. Watter woord watter klank maak: js/klankwoord.js.
import { lees, stoor } from "./gedeel.js";
import { besig as leesVoor } from "./voorlees.js";

// ---- Boustene. Alles kry die konteks self, sodat dieselfde klank ook na ’n lêer geteken kan word. ----
const ruisbank = new WeakMap();
function ruisbuffer(c) {
  if (!ruisbank.has(c)) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ruisbank.set(c, b);
  }
  return ruisbank.get(c);
}
/** Vinnig op tot v (aan sekondes), en dan weg oor die res van d. */
function omhulsel(g, t, d, v, aan) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + aan);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
}
/** ’n Vinnige bewing in die sterkte, soos flapperende lippe of ’n doek in die wind. */
function bewing(c, param, t, d, f, diepte) {
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.value = f;
  g.gain.value = diepte;
  o.connect(g).connect(param);
  o.start(t);
  o.stop(t + d);
}
function eindig(c, bron, uit, t, d, v, aan, bewe) {
  const g = c.createGain();
  omhulsel(g, t, d, v, aan);
  let laaste = bron;
  if (bewe) {
    const b = c.createGain();
    b.gain.value = 0.5;
    bewing(c, b.gain, t, d, bewe, 0.5);
    laaste = bron.connect(b);
  }
  laaste.connect(g).connect(uit);
}
/** Filters: [[tipe, frekwensie, na, q]], agter mekaar. */
function deur(c, bron, t, d, filters) {
  return filters.reduce((b, [tipe, f, na = f, q = 0.8]) => {
    const x = c.createBiquadFilter();
    x.type = tipe;
    x.Q.value = q;
    x.frequency.setValueAtTime(f, t);
    x.frequency.exponentialRampToValueAtTime(na, t + d);
    return b.connect(x);
  }, bron);
}
function toon({ c, uit }, t, d, v, f, na = f, { tipe = "sine", aan = 0.012, filters = [], bewe, vibrato } = {}) {
  const o = c.createOscillator();
  o.type = tipe;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(na, t + d);
  if (vibrato) bewing(c, o.frequency, t, d, vibrato[0], vibrato[1]);
  eindig(c, deur(c, o, t, d, filters), uit, t, d, v, aan, bewe);
  o.start(t);
  o.stop(t + d + 0.05);
}
function ruis({ c, uit }, t, d, v, filters, { aan = 0.01, bewe } = {}) {
  const s = c.createBufferSource();
  s.buffer = ruisbuffer(c);
  s.loop = true;
  eindig(c, deur(c, s, t, d, filters), uit, t, d, v, aan, bewe);
  s.start(t, Math.random() * 1.5);
  s.stop(t + d + 0.05);
}
/** ’n Dowwe slag wat ook op ’n foon hoorbaar is: ’n lae toon, ’n kort hoër toon en ’n bietjie ruis. */
function slag(k, t, v, f, d = 0.18, dof = 700) {
  toon(k, t, d, v * 0.8, f * 1.7, f * 0.8, { aan: 0.006 });
  toon(k, t, d * 0.75, v * 0.75, f * 4.2, f * 2.4, { tipe: "triangle", aan: 0.006 });
  ruis(k, t, d * 0.45, v * 0.9, [["lowpass", dof, dof * 0.5]], { aan: 0.004 });
}
/** ’n Sagte klaviernoot. Die bolyne sterf vinniger weg as die grondtoon, soos by ’n regte snaar. */
function klavier(k, t, midi, v, d = 2.2) {
  const f = 440 * 2 ** ((midi - 69) / 12);
  [[1, 1, 1], [2.001, 0.42, 0.7], [3.004, 0.2, 0.45], [4.01, 0.09, 0.3], [5.02, 0.04, 0.2]].forEach(([n, sterk, lank]) =>
    toon(k, t, d * lank, v * sterk, f * n, f * n, { aan: 0.007 }));
  ruis(k, t, 0.04, v * 0.12, [["lowpass", 1400]], { aan: 0.003 }); // die hamertjie
}
// Ons eie wysie vir Denise se klavier: [sekonde, noot, krag]. Stadig, met ’n sagte linkerhand onder 60.
export const WYSIE = [
  [0, 69, 0.8], [0, 53, 0.4], [0.5, 57, 0.28], [1, 72, 0.85], [1, 60, 0.26], [1.5, 77, 0.95],
  [2.25, 76, 0.8], [2.25, 48, 0.4], [2.75, 55, 0.28], [3.25, 74, 0.75], [3.75, 72, 0.8],
  [4.5, 70, 0.75], [4.5, 46, 0.4], [5, 53, 0.28], [5.5, 74, 0.8], [6, 72, 0.7], [6.25, 48, 0.36],
  [6.75, 67, 0.65], [7.4, 69, 0.6], [8.2, 65, 0.65], [8.2, 53, 0.36], [8.2, 57, 0.26],
];
const wissel = (n) => 1 + (Math.random() * 2 - 1) * n; // geen twee slae klink presies dieselfde nie
const elk = (dele, f) => { for (let i = 0; i < dele; i++) f(i); };

// ---- Die klanke. (k, t, krag, dele) => hoe lank voor die volgende een. dele: “doef-doef” is 2. ----
export const KLANKE = {
  // Hart
  hart: (k, t, s, dele = 2) => {
    slag(k, t, 0.62 * s, 88, 0.2, 620);
    if (dele > 1) slag(k, t + 0.25, 0.46 * s, 108, 0.16, 760);
    return dele > 1 ? 0.82 : 0.7;
  },
  moeg: (k, t, s) => { // Louis se ou hart: sag, dof, en te lank tussenin
    slag(k, t, 0.42 * s, 74, 0.3, 430);
    slag(k, t + 0.4, 0.2 * s, 84, 0.24, 430);
    return 1.75;
  },
  // Perde en beeste
  perde: (k, t, s, dele = 2) => {
    elk(dele, (i) => slag(k, t + i * 0.15, (i ? 0.62 : 0.46) * s, 105 * wissel(0.08), 0.13, 1100));
    return 0.17 * dele + 0.14;
  },
  galop: (k, t, s) => { // drie ruiters kom nader en jaag verby
    for (let perd = 0; perd < 3; perd++) {
      for (let i = 0; i < 9; i++) {
        const tyd = 0.13 * perd + i * (0.47 + 0.012 * perd), sterk = 0.12 + 0.42 * Math.sin((Math.PI * (tyd + 0.5)) / 5.4) ** 2;
        [0, 0.11, 0.23].forEach((d, j) => slag(k, t + tyd + d * wissel(0.07), sterk * s * (j === 2 ? 1 : 0.65), (92 + perd * 14) * wissel(0.07), 0.12, 1000));
      }
    }
    return 5;
  },
  klop: (k, t, s, dele = 2) => { // ’n perd wat stap
    elk(dele, (i) => {
      toon(k, t + i * 0.23, 0.09, 0.4 * s, (i % 2 ? 620 : 760) * wissel(0.04), 380, { tipe: "triangle", aan: 0.003 });
      ruis(k, t + i * 0.23, 0.05, 0.4 * s, [["bandpass", 1300, 800, 1.5]], { aan: 0.002 });
    });
    return 0.23 * dele + 0.1;
  },
  pote: (k, t, s, dele = 1) => { // beeste op harde grond
    elk(dele, (i) => {
      toon(k, t + i * 0.3, 0.1, 0.4 * s, 430 * wissel(0.1), 240, { tipe: "triangle", aan: 0.004 });
      ruis(k, t + i * 0.3, 0.07, 0.42 * s, [["lowpass", 900]], { aan: 0.003 });
    });
    return 0.32 * dele;
  },
  moe: (k, t, s) => {
    const f = 148 * wissel(0.13);
    toon(k, t, 1.5, 0.5 * s, f, f * 0.84, { tipe: "sawtooth", aan: 0.28, vibrato: [5, 2.5], filters: [["lowpass", 420, 900, 3]] });
    toon(k, t + 0.1, 1.25, 0.16 * s, f, f * 0.84, { tipe: "sawtooth", aan: 0.3, vibrato: [5, 2.5], filters: [["bandpass", 700, 1000, 4]] });
    return 1.5;
  },
  me: (k, t, s) => {
    for (const [f, v] of [[850, 0.5], [1750, 0.3]]) toon(k, t, 0.8, v * s, 330, 285, { tipe: "sawtooth", aan: 0.05, bewe: 9, filters: [["bandpass", f, f * 0.92, 4]] });
    return 0.9;
  },
  proes: (k, t, s) => { // ’n perd wat deur sy neus blaas
    ruis(k, t, 0.85, 0.75 * s, [["bandpass", 900, 480, 0.9]], { aan: 0.05, bewe: 23 });
    return 0.9;
  },
  olifant: (k, t, s) => {
    toon(k, t, 0.95, 0.26 * s, 370, 640, { tipe: "sawtooth", aan: 0.06, vibrato: [27, 34], filters: [["bandpass", 900, 1500, 1.2]] });
    toon(k, t, 0.95, 0.09 * s, 560, 955, { tipe: "square", aan: 0.08, vibrato: [27, 50], filters: [["lowpass", 2200]] });
    return 1;
  },
  // Wind, water en weer
  wind: (k, t, s) => {
    ruis(k, t, 1.2, 0.5 * s, [["bandpass", 380, 950, 1.6]], { aan: 0.8 });
    ruis(k, t + 0.75, 1.7, 0.5 * s, [["bandpass", 950, 340, 1.6]], { aan: 0.35 });
    ruis(k, t + 0.15, 2, 0.45 * s, [["bandpass", 700, 560, 14]], { aan: 0.8 });
    return 2.3;
  },
  sjoe: (k, t, s, dele = 1) => { // sagter wind, vol sneeu
    elk(dele, (i) => ruis(k, t + i * 0.62, 0.85, 0.34 * s, [["bandpass", 1500, 620, 1]], { aan: 0.25 }));
    return 0.62 * dele + 0.2;
  },
  brander: (k, t, s) => {
    slag(k, t, 0.5 * s, 70, 0.35, 500);
    ruis(k, t, 1.7, 0.62 * s, [["lowpass", 1900, 420]], { aan: 0.09 });
    return 1.5;
  },
  plas: (k, t, s) => {
    ruis(k, t, 0.42, 0.6 * s, [["bandpass", 700, 2400, 0.7]], { aan: 0.02 });
    [0.1, 0.17, 0.27].forEach((d) => toon(k, t + d, 0.08, 0.14 * s, 480 * wissel(0.2), 1150 * wissel(0.2)));
    return 0.55;
  },
  blub: (k, t, s) => {
    toon(k, t, 0.15, 0.5 * s, 230 * wissel(0.1), 560 * wissel(0.1), { aan: 0.02 });
    toon(k, t + 0.13, 0.08, 0.18 * s, 420, 820);
    return 0.32;
  },
  // Slae en skote
  boem: (k, t, s) => {
    slag(k, t, 0.85 * s, 62, 0.7, 900);
    ruis(k, t, 1.6, 0.6 * s, [["lowpass", 1100, 180]], { aan: 0.006 });
    ruis(k, t + 0.45, 1.3, 0.14 * s, [["lowpass", 600, 200]], { aan: 0.1 }); // eggo teen die berg
    return 1.6;
  },
  kraak: (k, t, s) => {
    let d = 0;
    for (let i = 0; i < 15; i++) {
      ruis(k, t + d, 0.05, (0.9 - i * 0.035) * s, [["bandpass", 1500 * wissel(0.45), 700, 2.5]], { aan: 0.002 });
      d += 0.022 + Math.random() * 0.05;
    }
    toon(k, t + 0.05, 0.7, 0.16 * s, 135, 72, { tipe: "sawtooth", vibrato: [31, 22], filters: [["bandpass", 800, 500, 1.5]] });
    return 1;
  },
  stamp: (k, t, s) => {
    slag(k, t, 0.62 * s, 80, 0.17, 800);
    ruis(k, t + 0.02, 0.14, 0.16 * s, [["highpass", 2200]], { aan: 0.01 });
    return 0.5;
  },
  boems: (k, t, s) => {
    slag(k, t, 0.85 * s, 78, 0.3, 700);
    slag(k, t + 0.24, 0.32 * s, 95, 0.16, 600);
    return 0.7;
  },
  rol: (k, t, s) => { // die hoed bons teen die berg af
    [0, 0.26, 0.48, 0.66, 0.8, 0.91].forEach((d, i) => slag(k, t + d, (0.55 - i * 0.07) * s, 125 + i * 9, 0.11, 900));
    return 1.1;
  },
  // Rook, asem en hoes
  poef: (k, t, s) => {
    slag(k, t, 0.36 * s, 85, 0.2, 600);
    ruis(k, t, 0.6, 0.62 * s, [["lowpass", 1100, 350]], { aan: 0.05 });
    return 0.65;
  },
  paf: (k, t, s) => {
    slag(k, t, 0.5 * s, 130, 0.12, 1800);
    ruis(k, t, 0.38, 0.6 * s, [["bandpass", 1900, 800, 0.7]], { aan: 0.006 });
    return 0.6;
  },
  uche: (k, t, s) => {
    [[0, 0.7], [0.21, 1]].forEach(([d, v]) => {
      ruis(k, t + d, 0.17, 0.62 * v * s, [["bandpass", 1350, 850, 1.1]], { aan: 0.008 });
      toon(k, t + d, 0.13, 0.34 * v * s, 185, 120, { tipe: "sawtooth", aan: 0.008, filters: [["bandpass", 720, 560, 2]] });
    });
    return 0.62;
  },
  pfff: (k, t, s) => {
    ruis(k, t, 0.95, 0.26 * s, [["highpass", 2600, 1500]], { aan: 0.03 });
    toon(k, t + 0.1, 0.7, 0.1 * s, 210, 95, { tipe: "sawtooth", bewe: 19, filters: [["lowpass", 900]] });
    return 1;
  },
  sjuut: (k, t, s) => { ruis(k, t, 0.75, 0.13 * s, [["bandpass", 3300, 2700, 1.2]], { aan: 0.12 }); return 0.8; },
  // Goed wat ’n mens vat
  krap: (k, t, s) => { ruis(k, t, 0.24, 0.5 * s, [["bandpass", 2300, 1500, 1.2]], { aan: 0.05, bewe: 47 }); return 0.36; },
  fladder: (k, t, s) => { ruis(k, t, 0.42, 0.75 * s, [["bandpass", 850, 600, 0.8]], { aan: 0.03, bewe: 15 }); return 0.44; },
  ritsel: (k, t, s) => {
    for (let i = 0; i < 11; i++) ruis(k, t + Math.random() * 0.42, 0.03 + Math.random() * 0.05, 0.4 * s * Math.random() + 0.08 * s, [["highpass", 1900 + Math.random() * 1800]], { aan: 0.004 });
    return 0.6;
  },
  blaai: (k, t, s) => { ruis(k, t, 0.36, 0.3 * s, [["bandpass", 1400, 4200, 0.9]], { aan: 0.14 }); return 0.4; },
  skrop: (k, t, s) => { ruis(k, t, 0.18, 0.4 * s, [["bandpass", 2300, 1500, 0.8]], { aan: 0.05 }); return 0.2; },
  // Die operasiesaal en die radio
  woesj: (k, t, s) => { ruis(k, t, 0.95, 0.6 * s, [["bandpass", 420, 820, 0.9]], { aan: 0.36 }); return 1.05; },
  zap: (k, t, s) => {
    toon(k, t, 0.38, 0.2 * s, 210, 80, { tipe: "sawtooth", vibrato: [50, 40], filters: [["lowpass", 2600]] });
    ruis(k, t, 0.3, 0.2 * s, [["highpass", 2500]], { aan: 0.004, bewe: 50 });
    return 0.8;
  },
  krr: (k, t, s) => { ruis(k, t, 0.32, 0.4 * s, [["bandpass", 1700, 1300, 1.2]], { aan: 0.02, bewe: 31 }); return 0.35; },
  gloep: (k, t, s) => { toon(k, t, 0.24, 0.32 * s, 230, 470, { aan: 0.03 }); return 0.3; },
  // Denise se kamer
  noot: (k, t, s, midi = 69) => { klavier(k, t, midi, 0.3 * s); return 0.4; },
  wysie: (k, t, s) => { WYSIE.forEach(([d, midi, v]) => klavier(k, t + d, midi, 0.3 * v * s, 2.6)); return WYSIE.at(-1)[0] + 2.6; },
  lap: (k, t, s) => { ruis(k, t, 0.7, 0.2 * s, [["bandpass", 1100, 1900, 0.8]], { aan: 0.25 }); ruis(k, t + 0.45, 0.7, 0.13 * s, [["bandpass", 1700, 1000, 0.8]], { aan: 0.2 }); return 1.2; },
  // Klein tekens
  klik: (k, t, s) => { toon(k, t, 0.07, 0.16 * s, 620, 400, { tipe: "triangle", aan: 0.004 }); return 0.1; },
  vind: (k, t, s) => { [659, 988].forEach((f, i) => toon(k, t + i * 0.11, 0.45, 0.13 * s, f, f, { tipe: "triangle" })); return 0.5; },
  gloei: (k, t, s) => { [523, 784].forEach((f) => toon(k, t, 1.1, 0.085 * s, f, f, { aan: 0.09 })); return 0.8; },
  helder: (k, t, s) => { [392, 494, 587].forEach((f, i) => toon(k, t + i * 0.13, 0.5, 0.14 * s, f, f, { tipe: "triangle" })); return 0.8; },
};

// Hoe hard elke klank teenoor die ander is. Klink een te sag of te hard, verander net die getal hier.
const STERKTE = {
  me: 2.6, proes: 2, olifant: 1.3, wind: 1.9, sjoe: 1.8, plas: 1.6, boem: 0.6, boems: 0.8, kraak: 2.6, uche: 1.9, krap: 2,
  fladder: 1.9, woesj: 1.7, krr: 2, sjuut: 1.4, blaai: 1.5, skrop: 1.3, zap: 1.3, noot: 0.7, wysie: 0.7, lap: 1.6,
};

// Net hierdie klanke mag speel. Die ander klink te veel soos ’n rekenaar en wag vir regte opnames; sit dan hul naam hier by.
const GEREED = new Set(["noot", "wysie"]);
export const gereed = (ry) => ry.every(([naam]) => GEREED.has(naam));

// ---- Speel ----
let ac = null, bus = null;
const lyne = new Map(); // naam van die lyn -> die sterkteknop van wat laas daarop gespeel het
const laas = new Map();

export const klankAan = () => lees("klank") !== "af";
export function stelKlank(aan) {
  stoor("klank", aan ? "aan" : "af");
  if (!aan) stil();
  dispatchEvent(new Event("klankverander"));
}
function konteks() {
  if (!klankAan() || document.hidden) return null;
  try {
    if (!ac) {
      ac = new AudioContext();
      bus = ac.createDynamicsCompressor(); // keer dat baie klanke saam kraak
      bus.threshold.value = -10;
      bus.connect(ac.destination);
    }
    return ac;
  } catch { return null; }
}
const loop = () => ac?.state === "running";
const wek = () => { if (konteks() && !loop()) ac.resume().catch(() => {}); };
// ’n Blaaier laat klank eers toe ná ’n aanraking, en ’n iPhone maak dit weer toe as die skerm afgaan.
for (const s of ["pointerup", "touchend", "click", "keydown"]) addEventListener(s, wek, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) stil(); });
addEventListener("voorleesbegin", () => stil());

/** Maak een lyn stil, of alles. Klanke wat nog wag, speel dan ook nie meer nie. */
export function stil(lyn) {
  for (const [naam, g] of lyne) {
    if (lyn && naam !== lyn) continue;
    g.gain.setTargetAtTime(0, ac.currentTime, 0.03);
    setTimeout(() => g.disconnect(), 250);
    lyne.delete(naam);
  }
}

/** Speel ’n ry klanke: [[naam, dele?, krag?], …]. Dieselfde lyn begin oor; verskillende lyne speel saam.
 *  wag: sekondes. rus: speel nie weer voor soveel sekondes verby is nie. */
export function speel(ry, { lyn = "ding", krag = 1, wag = 0, rus = 0 } = {}) {
  if (!gereed(ry)) return;
  const nou = performance.now();
  if (rus && nou - (laas.get(lyn) ?? -1e9) < rus * 1000) return;
  if (!konteks()) return;
  laas.set(lyn, nou);
  const begin = () => {
    if (performance.now() - nou > 900 || !klankAan()) return; // te laat: dit pas nie meer by die aanraking nie
    stil(lyn);
    const g = ac.createGain();
    g.gain.value = krag * (leesVoor() ? 0.35 : 1); // moenie bo-oor die voorlees praat nie
    g.connect(bus);
    lyne.set(lyn, g);
    let t = ac.currentTime + 0.02 + wag;
    for (const [naam, dele, sterk = 1] of ry) t += KLANKE[naam]?.({ c: ac, uit: g }, t, sterk * (STERKTE[naam] ?? 1), dele) ?? 0;
  };
  if (loop()) begin(); else ac.resume().then(begin, () => {});
}
/** Net as daar reeds klank mag wees en niemand voorlees nie: vir klank wat nie self deur ’n aanraking kom nie. */
export const magVanself = () => klankAan() && loop() && !leesVoor() && !document.hidden;

/** Een klank, vir die speletjies en effekte: klank.plas(), klank.hart(0.6). */
export const klank = Object.fromEntries(Object.keys(KLANKE).map((naam) =>
  [naam, (krag = 1) => speel([[naam]], { krag, lyn: naam })]));
