// “Die speurtrein”: ’n stoomtrein ry op drie spore. Kry die ses stukke van ’n ou kaart en pas op vir goed op die spoor.
// By elke stuk staan vlae: dit is jou kontrolepunt. Tref jy iets, kos dit ’n kans en ry jy terug na die laaste vlag, maar jy hou jou stukke.
// Is die kanse op, het jy verloor en begin jy heel voor. Net by “Eie tyd” kan ’n mens nie verloor nie: daar wag die trein.
// Die spoor en grond word met kode geteken; die trein, koeie, bome, tonnel en kaart is los prente wat net ewe veel groter of kleiner word.
import { el } from "./gedeel.js";
import { ikoonknop, stelIkoon, sterre } from "./ikone.js";
import { klank } from "./klank.js";
import { stoomwolk } from "./kruger.js";
import { meter, verloor } from "./verloor.js";

// tyd: sekondes tussen rye; twee: kans dat twee spore vol is; sprong: hoe ver die oop spoor mag skuif; elke: hoeveel rye per kaartstuk; kanse: hoeveel keer jy iets mag tref.
export const VLAKKE = {
  eie: { tyd: 1.5, twee: 0.3, sprong: 1, elke: 2, kanse: 0, wag: true },
  maklik: { tyd: 2.5, twee: 0.15, sprong: 1, elke: 2, kanse: 5 },
  medium: { tyd: 1.8, twee: 0.55, sprong: 1, elke: 3, kanse: 4 },
  moeilik: { tyd: 1.25, twee: 0.85, sprong: 2, elke: 4, kanse: 3 },
};
const STUKKE = 6, RY = 5, TONNEL = 4.5; // RY: afstand tussen rye, in spoorbreedtes
const SOORTE = ["os", "koei", "klippe", "boom", "trollie", "hooiwa"];
const kies = (a) => a[Math.floor(Math.random() * a.length)];
const beweeg = () => document.documentElement.dataset.beweging !== "af";

/** Die reëls, sonder enige tekening. sê(sleutel, getal, getal) kry ’n boodskap; hoor(naam) ’n klank. minder: spring van spoor tot spoor. */
export function maakRit(vlak, sê = () => {}, hoor = () => {}, minder = false) {
  const v = VLAKKE[vlak];
  const s = { v, rye: [], gemaak: 0, gelê: 0, oop: 1, z: 0, baan: 1, x: 1, steek: 0, stukke: 0, vlieg: [], tonnel: null, stasie: null, donker: 0, klaar: false, kaart: 0,
    merk: { z: 0, baan: 1 }, terug: null, kanse: v.kanse, verloor: false, pouse: false, wag: false };
  const leeg = (z, oop) => s.rye.push({ z, goed: [], oop, stuk: null });
  function nuweRy() {
    const n = s.gemaak++, z = 9 + n * RY, vorige = s.oop;
    if (s.tonnel === null && s.gelê >= STUKKE / 2) { s.tonnel = z; leeg(z, vorige); return; }
    if (s.stukke >= STUKKE) { s.stasie ??= z; leeg(z, vorige); return; }
    const oop = kies([0, 1, 2].filter((b) => Math.abs(b - vorige) <= v.sprong && (b !== vorige || Math.random() < 0.4)).concat(vorige === 1 ? [] : [1]));
    const ander = [0, 1, 2].filter((b) => b !== oop);
    const eerste = ander.includes(vorige) ? vorige : kies(ander); // die spoor waar jy was, is vol: daar is altyd iets om te doen
    const vol = Math.random() < v.twee ? ander : [eerste];
    const stuk = n % v.elke === 1 ? oop : null;
    if (stuk !== null) s.gelê++;
    s.rye.push({ z, oop, goed: vol.map((b) => ({ b, soort: kies(SOORTE) })), stuk, vlag: stuk !== null });
    s.oop = oop;
  }
  for (let i = 0; i < 6; i++) nuweRy();
  function naVlag() {
    s.steek = 0;
    s.wag = false;
    s.baan = s.merk.baan;
    s.terug = { van: s.z, vx: s.x, t: 0 };
    if (minder) { s.z = s.merk.z; s.x = s.baan; s.terug = { van: s.z, vx: s.x, t: 0.6 }; }
    sê(s.merk.z ? "vlagtoe" : "begintoe", s.kanse);
  }
  const inTonnel = () => {
    const d = s.tonnel === null ? -1 : s.z - s.tonnel;
    s.donker = d < 0 || d > TONNEL ? 0 : Math.min(1, d / 0.5, (TONNEL - d) / 0.8);
    return d;
  };
  s.stuur = (d) => { if (!s.verloor && !s.klaar && !s.pouse && !s.terug) s.baan = Math.max(0, Math.min(2, s.baan + d)); };
  s.stap = (dt) => {
    if (s.pouse || s.verloor) return;
    if (s.klaar) { s.kaart = Math.min(1, s.kaart + dt / 1.4); return; }
    if (s.terug) { // eers terug, dan ’n oomblik wag, dan weer ry
      const q = s.terug;
      q.t += dt / 1.3;
      const e = Math.min(1, q.t / 0.6), k = e * e * (3 - 2 * e);
      s.z = q.van + (s.merk.z - q.van) * k;
      s.x = q.vx + (s.merk.baan - q.vx) * k;
      inTonnel();
      if (q.t >= 1) { s.terug = null; sê("weer"); hoor("weer"); }
      return;
    }
    s.x = minder ? s.baan : s.x + Math.max(-dt * 6, Math.min(dt * 6, s.baan - s.x));
    s.vlieg = s.vlieg.filter((f) => (f.t += dt / 0.6) < 1);
    while (s.rye.length && s.rye[0].z < Math.min(s.z, s.merk.z) - 3) s.rye.shift();
    while (s.rye.at(-1).z < s.z + 7 * RY) nuweRy();
    const ry = s.rye.find((r) => r.z + 0.7 > s.z);
    const voor = ry?.goed.find((o) => o.b === s.baan);
    const swaai = ry && !voor && Math.abs(s.x - s.baan) > 0.45 && ry.goed.some((o) => o.b === Math.round(s.x)); // nog besig om oor te skuif
    if (s.steek > 0) { // die trein staan ’n oomblik, sodat jy sien wat jy getref het
      s.steek -= dt;
      if (s.steek > 0) return;
      if (s.kanse > 0) return naVlag();
      s.verloor = true;
      s.steek = 0;
      sê("verloor", s.stukke, STUKKE);
      return hoor("verloor");
    }
    let nuut = s.z + (RY / v.tyd) * dt;
    if (swaai && s.z <= ry.z - 0.5) nuut = Math.max(s.z, Math.min(nuut, ry.z - 1));
    if (voor && nuut > ry.z - 1.6 && s.z <= ry.z - 0.5) {
      if (v.wag) {
        s.z = Math.max(s.z, Math.min(nuut, ry.z - 1.6));
        if (!s.wag) sê("wag");
        s.wag = true;
        return;
      }
      if (nuut > ry.z - 1) {
        s.z = Math.max(s.z, ry.z - 1);
        s.steek = 0.9;
        s.kanse--;
        sê(voor.soort);
        return hoor("tref");
      }
    } else if (s.wag) { s.wag = false; sê("mooi"); }
    s.z = nuut;
    for (const r of s.rye) if (r.vlag && r.z + 0.8 > s.merk.z && s.z >= r.z + 0.8) { // die vlag self staan ’n entjie verder, sodat jy sien hoe hy geel word
      s.merk = { z: r.z + 0.8, baan: r.oop };
      if (r.stuk !== null) sê("vlag");
    }
    for (const r of s.rye) if (r.stuk !== null && Math.abs(r.z - s.z) < 0.45 && Math.abs(r.stuk - s.x) < 0.5 && s.stukke < STUKKE) {
      s.vlieg.push({ b: r.stuk, t: 0, n: s.stukke });
      r.stuk = null;
      s.stukke++;
      hoor("stuk");
      const oor = STUKKE - s.stukke;
      if (!oor) { // die spoor voor is nou oop, tot by die stasie
        s.rye = s.rye.filter((q) => q.z < s.z + RY * 1.5);
        s.rye.forEach((q) => { q.stuk = null; });
        s.gemaak = Math.round((s.rye.at(-1).z - 9) / RY) + 1;
      }
      sê(oor ? "stuk" : "alses", oor);
    }
    const d = inTonnel();
    if (d > 0 && d < 1) sê("tonnel");
    if (d > TONNEL && d < TONNEL + 0.5) sê("laeveld");
    if (s.stasie !== null && s.z > s.stasie - 1.4) {
      s.klaar = true;
      s.baan = 1;
      if (minder) s.kaart = 1;
      sê("klaar");
      hoor("klaar");
    }
  };
  return s;
}

const KLANK = { tref: ["fluit", 0.8], stuk: ["blaai", 0.6], weer: ["tjoef", 0.6], verloor: ["pfff", 0.7], klaar: ["fluit", 0.8] };
// Los prente. b: breedte in spoorbreedtes. anker: waar die middel van die voete is, as breuk van die breedte.
const PRENT = {
  reguit: { b: 0.74 }, links: { b: 0.99, anker: 0.665 }, regs: { b: 0.96, anker: 0.345 },
  os: { b: 0.8 }, koei: { b: 0.86 }, klippe: { b: 0.86 }, boom: { b: 0.96 }, trollie: { b: 0.84 }, hooiwa: { b: 0.8 },
  doringboom: { b: 2 }, gras: { b: 0.5 }, aalwyn: { b: 0.8 }, miershoop: { b: 0.75 },
  groenboom: { b: 1.9 }, koorsboom: { b: 1.9 }, piesang: { b: 1.35 }, bos: { b: 0.95 },
  tonnel: { b: 4.9 }, stasie: { b: 3.1 }, kaartstuk: { b: 0.42 }, rooivlag: { b: 0.31, anker: 0.16 }, geelvlag: { b: 0.765, anker: 0.06 },
  hoeveld: {}, laeveld: {}, kaart: {},
};
const HOEVELD = ["gras", "doringboom", "gras", "aalwyn", "gras", "miershoop"], LAEVELD = ["bos", "groenboom", "piesang", "bos", "koorsboom", "bos"];
const SKOOR = { reguit: 0.5, links: 0.33, regs: 0.655 }; // waar die skoorsteen is

export function speurtrein({ W: T, raam, plek: onder, adres, sê }) {
  const doek = el("canvas", { "aria-hidden": "true" }), g = doek.getContext("2d");
  const veld = el("div", { class: "veld", role: "application", tabindex: "0", "aria-label": T.board }, doek);
  raam.replaceChildren(veld);
  const kanse = meter({ raam, plek: onder, label: T.chances, ikoon: "hart" });
  let haalWeg = () => {};
  let vlak = beweeg() ? "maklik" : "eie", s, tyd = 0;
  const P = {}, stoom = stoomwolk();

  const vul = (t, ...n) => n.reduce((a, x) => a.replace("{}", x), t);
  function praat(k, a, b) {
    if (k === "stuk") return sê(a === 1 ? T.piece1 : vul(T.piece, a));
    if (k === "vlagtoe" || k === "begintoe") return sê(`${T.says[k]} ${a === 1 ? T.chance1 : vul(T.chance, a)}`);
    if (k === "verloor") {
      const teks = vul(T.lost, a, b);
      haalWeg = verloor({ raam, teks, knop: T.retry, weer: () => { begin(); veld.focus({ preventScroll: true }); } });
      return sê(teks);
    }
    if (k in T.hits) kanse.stel(s.kanse);
    sê(T.hits[k] ?? T.says[k]);
  }
  const hoor = (n) => { const [naam, krag] = KLANK[n]; klank[naam](krag); };

  // ---- Knoppies ----
  const wag = ikoonknop("wag", T.pause, () => stelPouse(!s.pouse));
  const nog = ikoonknop("volgende", T.again, () => { begin(); veld.focus({ preventScroll: true }); }, "groot volgende");
  const ry = el("div", { class: "knopry" }, ikoonknop("links", T.left, () => s.stuur(-1), "pyl"), wag, ikoonknop("oor", T.restart, () => begin()), ikoonknop("regs", T.right, () => s.stuur(1), "pyl"));
  const vlakke = Object.keys(VLAKKE).map((n, i) => {
    const b = el("button", { type: "button", title: T.levels[n], "aria-label": T.levels[n] }, sterre(i));
    b.addEventListener("click", () => { vlak = n; begin(); });
    b.dataset.vlak = n;
    return b;
  });
  onder.append(nog, ry, el("div", { class: "vlakry", role: "group", "aria-label": T.pick }, ...vlakke));

  function stelPouse(aan) {
    if (s.klaar || s.verloor) return;
    s.pouse = aan;
    stelIkoon(wag, aan ? "gaan" : "wag", aan ? T.resume : T.pause);
    sê(aan ? T.paused : T.on);
  }
  function begin() {
    s = maakRit(vlak, praat, hoor, !beweeg());
    veld.spel = s; // vir toetse
    vlakke.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vlak === vlak)));
    stelIkoon(wag, "wag", T.pause);
    haalWeg();
    kanse.begin(s.v.kanse);
    nog.hidden = true;
    ry.hidden = false;
    sê(T.starts[vlak] ?? T.start);
    teken();
  }

  // ---- Teken ----
  let B = 0, H = 0, L = 0, HOR = 0, BAS = 0;
  const K = 3.2, VER = 34, diep = (d) => K / (d + K); // d: spoorbreedtes voor die trein
  const Y = (d) => HOR + (BAS - HOR) * diep(d), X = (b, d) => B / 2 + (b - 1) * L * diep(d), wyd = (b, d, r) => X(b, d) + r * L * diep(d);
  const vorm = (kleur, ...p) => { g.fillStyle = kleur; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const ovaal = (x, y, a, b, kleur) => { g.fillStyle = kleur; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const lot = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  /** ’n Los prent met sy voete op (x, y); u is een spoorbreedte. */
  function sit(naam, x, y, u) {
    const p = P[naam], { b, anker = 0.5 } = PRENT[naam];
    if (!p?.naturalWidth) return;
    const w = b * u, h = (w * p.naturalHeight) / p.naturalWidth;
    g.drawImage(p, x - w * anker, y - h, w, h);
  }
  /** Lug, berge en veld: die geskilderde prent, met sy horison op ons horison. */
  function agter(naam, einder, boKleur, onderKleur) {
    const p = P[naam], gr = g.createLinearGradient(0, HOR, 0, H);
    gr.addColorStop(0, boKleur);
    gr.addColorStop(1, onderKleur);
    g.fillStyle = gr;
    g.fillRect(0, HOR - 1, B, H - HOR + 1);
    if (!p?.naturalWidth) { g.fillStyle = "#a9c9e6"; g.fillRect(0, 0, B, HOR); return; }
    const w = Math.max(B, (HOR / einder) * (p.naturalWidth / p.naturalHeight)), h = (w * p.naturalHeight) / p.naturalWidth;
    const eind = HOR + h * (1 - einder);
    g.save();
    g.beginPath();
    g.rect(0, 0, B, eind);
    g.clip();
    g.drawImage(p, (B - w) / 2, HOR - h * einder, w, h);
    g.restore();
    const oor = g.createLinearGradient(0, HOR, 0, eind); // die geverfde gras gaan sag oor in die grond
    oor.addColorStop(0, `${boKleur}00`);
    oor.addColorStop(0.75, boKleur);
    oor.addColorStop(1, boKleur);
    g.fillStyle = oor;
    g.fillRect(0, HOR, B, eind - HOR);
    g.fillStyle = gr;
    g.fillRect(0, eind - 1, B, H - eind + 1);
  }
  function spoor() {
    const na = -1.4;
    for (const b of [0, 1, 2]) {
      const strook = (kleur, a, c) => vorm(kleur, [wyd(b, VER, a), Y(VER)], [wyd(b, VER, c), Y(VER)], [wyd(b, na, c), Y(na)], [wyd(b, na, a), Y(na)]);
      strook("rgb(96 78 58 / .35)", -0.47, 0.47);
      strook("#a89983", -0.43, 0.43);
      for (let i = Math.ceil((s.z + na) / 0.5); i * 0.5 - s.z < 20; i++) {
        const d = i * 0.5 - s.z, u = L * diep(d);
        if (d < 7) for (let j = 0; j < 7; j++) { // gruis
          const r = lot(i * 31 + j * 7 + b * 101), dd = d + 0.25 + 0.2 * lot(i + j * 3);
          ovaal(wyd(b, dd, (r - 0.5) * 0.84), Y(dd), u * (0.012 + 0.014 * lot(j + i)), u * 0.011, j % 2 ? "#8b7d69" : "#c2b5a0");
        }
        const y0 = Y(d + 0.2), y1 = Y(d), dik = Math.max(0.6, u * 0.035);
        vorm(["#6d4d33", "#765539", "#64462e"][Math.abs(i) % 3], [wyd(b, d + 0.2, -0.37), y0], [wyd(b, d + 0.2, 0.37), y0], [wyd(b, d, 0.37), y1], [wyd(b, d, -0.37), y1]);
        g.fillStyle = "#46301f";
        g.fillRect(wyd(b, d, -0.37), y1, 0.74 * u, dik);
      }
      for (const r of [-0.27, 0.27]) {
        strook("rgb(40 30 22 / .45)", r - 0.036, r + 0.044);
        strook("#5a5f66", r - 0.027, r + 0.027);
        strook("#c3c9cf", r - 0.012, r + 0.008);
      }
    }
  }
  function heuwel(x, y, u) { // die berg waardeur die tonnel gaan
    g.fillStyle = "#8d7a4e";
    g.beginPath();
    g.moveTo(x - 11 * u, y);
    g.bezierCurveTo(x - 7 * u, y - 2.5 * u, x - 4 * u, y - 5.6 * u, x, y - 5.4 * u);
    g.bezierCurveTo(x + 4 * u, y - 5.6 * u, x + 7 * u, y - 2.5 * u, x + 11 * u, y);
    g.fill();
    for (let i = 0; i < 9; i++) sit(i % 3 ? "bos" : "gras", x + (i - 4) * 1.25 * u, y - (4.3 - Math.abs(i - 4) * 0.55 + lot(i) * 0.3) * u, u * 1.3);
  }
  function kaartjie(x, y, k, q) { // die ses vakkies, en die stukke wat jy het
    const m = P.kaart;
    for (let i = 0; i < STUKKE; i++) {
      const a = x + (i % 3) * k, b = y + Math.floor(i / 3) * k;
      if (i < s.stukke && m?.naturalWidth) { const d = m.naturalWidth / 3; g.drawImage(m, (i % 3) * d, Math.floor(i / 3) * d, d, d, a, b, k, k); } else { g.fillStyle = "rgb(255 255 255 / .6)"; g.fillRect(a, b, k, k); }
      if (q < 0.95) { g.strokeStyle = "#7a5a30"; g.lineWidth = 1.5; g.strokeRect(a, b, k, k); }
    }
  }
  function groot(teks, y, grootte) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `bold ${grootte}px Georgia, serif`;
    g.lineWidth = grootte * 0.16;
    g.lineJoin = "round";
    g.strokeStyle = "rgb(18 48 71 / .85)";
    g.strokeText(teks, B / 2, y);
    g.fillStyle = "#fff";
    g.fillText(teks, B / 2, y);
  }
  function teken() {
    if (!B || !s) return;
    const lae = s.tonnel !== null && s.z > s.tonnel + 2, af = !beweeg();
    if (lae) agter("laeveld", 0.716, "#8a9a3c", "#5f7d2b"); else agter("hoeveld", 0.71, "#d2a35a", "#b9853f");
    // vlekke in die gras wat saam met die grond verbyskuif
    for (let i = Math.floor((s.z - 1.4) / 0.7); i * 0.7 - s.z < 14; i++) for (let j = 0; j < 4; j++) {
      const r = lot(i * 17 + j * 5), k = j % 2 ? 1 : -1, d = i * 0.7 - s.z + 0.3 * r;
      if (d > -1.3) ovaal(wyd(1, d, k * (1.6 + r * 5)), Y(d), L * diep(d) * (0.16 + 0.3 * lot(i + j)), L * diep(d) * 0.028, lae ? (j < 2 ? "rgb(56 88 24 / .3)" : "rgb(190 200 90 / .28)") : (j < 2 ? "rgb(140 92 36 / .3)" : "rgb(248 214 140 / .35)"));
    }
    spoor();
    const goed = [], by = (d, f) => { if (d > -1.6 && d < VER) goed.push([d, f]); };
    for (let i = Math.floor((s.z - 1.6) / 1.25); i * 1.25 < s.z + VER; i++) for (const k of [-1, 1]) {
      const r = lot(i * 2 + (k > 0)), r2 = lot(i * 5 + (k > 0) + 0.5), d = i * 1.25 - s.z;
      const naam = (lae ? LAEVELD : HOEVELD)[Math.floor(r2 * 6)], b = PRENT[naam].b;
      if (s.tonnel !== null && s.z < s.tonnel && i * 1.25 > s.tonnel - 0.6) continue; // agter die tonnel sien ’n mens nog niks
      by(d, () => { const u = L * diep(d), x = wyd(1, d, k * (1.62 + b / 2 + r * 2.6)); ovaal(x, Y(d), u * b * 0.3, u * 0.05, "rgb(40 30 10 / .22)"); sit(naam, x, Y(d) + u * 0.03, u); });
    }
    for (const r of s.rye) {
      const d = r.z - s.z;
      if (s.tonnel !== null && s.z < s.tonnel && r.z > s.tonnel) continue;
      for (const o of r.goed) by(d, () => { const u = L * diep(d); ovaal(X(o.b, d), Y(d), u * 0.42, u * 0.07, "rgb(20 14 8 / .32)"); sit(o.soort, X(o.b, d), Y(d) + u * 0.02, u); });
      if (r.vlag) for (const k of [-1, 1]) by(d + 1.9, () => sit(s.merk.z >= r.z + 0.8 ? "geelvlag" : "rooivlag", wyd(1, d + 1.9, k * 1.6), Y(d + 1.9), L * diep(d + 1.9)));
      if (r.stuk !== null) by(d, () => {
        const u = L * diep(d), x = X(r.stuk, d), y = Y(d), hop = af ? 0 : Math.sin(tyd * 4) * 0.04 * u;
        ovaal(x, y, u * 0.2, u * 0.05, "rgb(20 14 8 / .3)");
        const gl = g.createRadialGradient(x, y - 0.45 * u + hop, 0, x, y - 0.45 * u + hop, 0.48 * u);
        gl.addColorStop(0, "rgb(255 236 150 / .95)");
        gl.addColorStop(0.5, "rgb(255 226 120 / .6)");
        gl.addColorStop(1, "rgb(255 226 120 / 0)");
        g.fillStyle = gl;
        g.fillRect(x - 0.5 * u, y - u + hop, u, u);
        sit("kaartstuk", x, y - 0.23 * u + hop, u);
      });
    }
    if (s.tonnel !== null && s.z < s.tonnel) { const d = s.tonnel - s.z; by(d, () => { const u = L * diep(d); heuwel(B / 2, Y(d), u); sit("tonnel", B / 2, Y(d), u); }); }
    if (s.stasie !== null) { const d = s.stasie - s.z; by(d + 0.1, () => sit("stasie", wyd(1, d, 3.05), Y(d), L * diep(d))); }
    const ryNou = !s.verloor && !s.terug && !s.pouse && !s.wag && !s.klaar && s.steek <= 0;
    by(0, () => {
      const x = X(s.x, 0), kant = s.baan - s.x, naam = af || Math.abs(kant) < 0.12 ? "reguit" : kant < 0 ? "links" : "regs";
      ovaal(x, BAS, L * 0.44, L * 0.07, "rgb(20 14 8 / .38)");
      sit(naam, x, BAS + L * 0.04 + (ryNou && !af ? Math.sin(tyd * 24) * L * 0.006 : 0), L);
      const { b, anker = 0.5 } = PRENT[naam], sx = x + (SKOOR[naam] - anker) * b * L;
      for (let i = 0; i < 9; i++) {
        const q = af ? i / 9 : (tyd * (ryNou ? 1.1 : 0.35) + i / 9) % 1, r = L * (0.1 + q * 0.24);
        g.globalAlpha = 1 - q;
        g.drawImage(stoom, sx + Math.sin(i * 2 + q * 3) * L * 0.12 * q - r, BAS - L * (1.4 + q * 0.75) - r, 2 * r, 2 * r);
      }
      g.globalAlpha = 1;
    });
    goed.sort((a, b) => b[0] - a[0]).forEach(([, f]) => f());
    if (s.donker > 0) {
      const x = X(s.x, 0), y = BAS - L * 0.6, k = g.createRadialGradient(x, y, L * 0.3, x, y, L * 2.6);
      k.addColorStop(0, `rgb(20 16 12 / ${s.donker * 0.15})`);
      k.addColorStop(1, `rgb(14 11 9 / ${s.donker * 0.97})`);
      g.fillStyle = k;
      g.fillRect(0, 0, B, H);
    }
    if (s.steek > 0) {
      const x = X(s.x, 0) + L * 0.45, y = BAS - L * 1.3, r = Math.max(14, L * 0.17);
      ovaal(x, y, r, r, "#fff");
      g.fillStyle = "#c8402c";
      g.font = `bold ${r * 1.5}px Georgia, serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("!", x, y + 1);
    }
    // die kaart: ses vakkies bo, en groot aan die einde
    const q = s.klaar ? 1 - (1 - s.kaart) ** 3 : 0, k0 = 27, k1 = (B * 0.9) / 3, k = k0 + (k1 - k0) * q;
    const x0 = (B - 3 * k0 - 12) * (1 - q) + ((B - 3 * k1) / 2) * q, y0 = 12 * (1 - q) + ((H - 2 * k1) / 2) * q;
    if (q) { g.fillStyle = `rgb(18 48 71 / ${0.6 * q})`; g.fillRect(0, 0, B, H); }
    if (!s.verloor) kaartjie(x0, y0, k, q);
    if (q > 0.9) groot("?", H / 2, k * 0.95);
    for (const f of s.vlieg) {
      const e = f.t;
      sit("kaartstuk", X(f.b, 0) * (1 - e) + (x0 + ((f.n % 3) + 0.5) * k) * e, (BAS - L * 0.4) * (1 - e) + (y0 + k) * e, L * (1.3 - 0.7 * e));
    }
  }
  function maat() {
    const d = Math.min(devicePixelRatio || 1, 2);
    B = raam.clientWidth;
    H = raam.clientHeight;
    if (!B) return;
    L = Math.min(B * 0.3, H * 0.27);
    HOR = H * 0.27;
    BAS = H * 0.93;
    if (doek.width !== Math.round(B * d) || doek.height !== Math.round(H * d)) { doek.width = Math.round(B * d); doek.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0);
    teken();
  }

  // ---- Vee, tik links of regs van die trein, of pyltjies ----
  let af = null;
  veld.addEventListener("pointerdown", (e) => { af = { x: e.clientX, y: e.clientY, op: false }; veld.setPointerCapture(e.pointerId); });
  veld.addEventListener("pointermove", (e) => {
    if (!af || Math.abs(e.clientX - af.x) < 32) return;
    s.stuur(Math.sign(e.clientX - af.x));
    af = { x: e.clientX, y: e.clientY, op: true };
  });
  veld.addEventListener("pointerup", (e) => {
    if (af && !af.op && Math.hypot(e.clientX - af.x, e.clientY - af.y) < 14) {
      const d = e.clientX - veld.getBoundingClientRect().left - X(s.baan, 0);
      if (Math.abs(d) > L * 0.4) s.stuur(Math.sign(d));
    }
    af = null;
  });
  veld.addEventListener("pointercancel", () => { af = null; });
  raam.closest("dialog, section")?.addEventListener("keydown", pyltjie);
  veld.addEventListener("keydown", pyltjie);
  function pyltjie(e) {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || e.defaultPrevented) return;
    e.preventDefault();
    s.stuur(d);
  }

  // ---- Die klok loop net as die speletjie op die skerm is. Is ’n mens weg, staan die trein en wag. ----
  let raf = 0, vorige = 0, sigbaar = false;
  const slag = (nou) => {
    raf = requestAnimationFrame(slag);
    const dt = Math.min(0.05, (nou - vorige) / 1000);
    vorige = nou;
    tyd += dt;
    s.stap(dt);
    teken();
    if (s.klaar && nog.hidden) { ry.hidden = true; nog.hidden = false; raam.dispatchEvent(new Event("spelklaar", { bubbles: true })); }
  };
  const loop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (sigbaar && !document.hidden) { vorige = performance.now(); raf = requestAnimationFrame(slag); }
  };
  new IntersectionObserver((r) => {
    const was = sigbaar;
    sigbaar = r.at(-1).isIntersecting;
    if (was && !sigbaar && !s.pouse) stelPouse(true); // die speletjie is toegemaak
    loop();
  }).observe(raam);
  document.addEventListener("visibilitychange", () => { if (document.hidden && sigbaar) stelPouse(true); loop(); });
  new ResizeObserver(maat).observe(raam);

  for (const n of Object.keys(PRENT)) {
    P[n] = new Image();
    P[n].src = adres(`st-${n}`);
  }
  begin();
}
