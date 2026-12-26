// Die Kruger-miljoene se effekte: die vergrootglas, kissies op die wa, die trein, Oom Paul se venster, die blinding, die storie wat groei en goud wat brood word.
// Net los uitgesnyde figure skuif, draai of ruil; die geskilderde prente self bly soos hulle is.
import { klank, speel } from "./klank.js";

const beweeg = () => document.documentElement.dataset.beweging !== "af";
function maak(klas, naam = "div") {
  const e = document.createElement(naam);
  e.className = `effek kruger ${klas}`;
  e.setAttribute("aria-hidden", "true");
  return e;
}
function figuur(bron, klas = "") {
  const b = document.createElement("img");
  b.src = bron;
  b.alt = "";
  b.draggable = false;
  b.className = klas;
  return b;
}
const vak = (klas, { x, y, w, h }) => {
  const d = document.createElement("div");
  d.className = klas;
  Object.assign(d.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: h ? `${h}%` : "" });
  return d;
};
/** Waar in die prent is geraak, in persentasies? null met die sleutelbord. */
function plek(e, ev) {
  if (!ev || (ev.type === "click" && ev.detail === 0)) return null;
  const r = e.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 };
}
/** ’n Vee wat aanhou, tel nie as nog ’n aanraking nie. */
function eenkeer(ms, doen) {
  let laas = -1e9, laaste = "";
  return (ev) => {
    const nou = performance.now();
    if (nou - laas < ms) return laaste;
    laas = nou;
    laaste = doen(ev);
    return laaste;
  };
}
const opspring = (b, van = "scale(.5)") => beweeg() && b.animate([{ transform: van, opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { duration: 450, easing: "ease-out" });

/** ’n Los vergrootglas. Onder die glas is dieselfde prent, net groter, en drie ink-tekeninge wat ’n mens nêrens anders sien nie.
 *  Kry die kind een, kom dit bo in ’n sirkel en die sin sê wat dit is. Voor dit bly die wenk staan. */
export function vergrootglas({ asset_id, glass }, adres) {
  const e = maak("vergrootglas");
  const lens = document.createElement("div"), ruit = document.createElement("div"), bo = document.createElement("div");
  lens.className = "lens";
  ruit.className = "ruit";
  bo.className = "vondse";
  lens.style.width = `${glass.w}%`;
  ruit.style.backgroundImage = `url("${adres(asset_id)}")`;
  const g = glass.w * 0.92; // hoe breed die ruit is, in persentasie van die prent
  ruit.style.backgroundSize = `${(glass.zoom * 1e4) / g}%`;
  const vondse = glass.finds.map((v) => {
    const b = figuur(adres(v.asset_id)), sirkel = document.createElement("span");
    b.style.width = `${(v.w * glass.zoom * 100) / g}%`;
    ruit.append(b);
    sirkel.textContent = "?";
    bo.append(sirkel);
    return { ...v, b, sirkel, gekry: false };
  });
  lens.append(ruit, figuur(adres(glass.asset_id)));
  e.append(lens, bo);
  const [x0, y0, x1, y1] = glass.area;
  let p, n = 0, sin = "";
  /** Is daar nou iets nuuts in die middel van die glas? */
  function kyk() {
    const v = vondse.find((q) => !q.gekry && Math.hypot(q.x - p.x, q.y - p.y) < (g / glass.zoom) * 0.34);
    if (!v) return false;
    v.gekry = true;
    const b = figuur(adres(v.asset_id));
    v.sirkel.replaceChildren(b);
    v.sirkel.classList.add("wys");
    opspring(b);
    klank.poef(0.6);
    const oor = vondse.filter((q) => !q.gekry).length;
    sin = oor ? `${v.text} ${glass.left.replace("{}", oor)}` : glass.done;
    return true;
  }
  const sit = (x, y) => {
    p = { x: Math.min(x1, Math.max(x0, x)), y: Math.min(y1, Math.max(y0, y)) };
    lens.style.left = `${p.x}%`;
    lens.style.top = `${p.y}%`;
    const pos = (v) => ((glass.zoom * v - g / 2) / (glass.zoom * 100 - g)) * 100;
    ruit.style.backgroundPosition = `${pos(p.x)}% ${pos(p.y)}%`;
    for (const v of vondse) {
      v.b.style.left = `${50 + ((v.x - p.x) * glass.zoom * 100) / g}%`;
      v.b.style.top = `${50 + ((v.y - p.y) * glass.zoom * 100) / g}%`;
    }
  };
  sit(...glass.start);
  let af = null, meld = false;
  const roep = () => { meld = true; e.closest(".raam")?.querySelector(".raak")?.click(); }; // die sin verskyn, soos by enige ander aanraking
  lens.addEventListener("pointerdown", (ev) => {
    const q = plek(e, ev);
    af = { x: p.x - q.x, y: p.y - q.y };
    lens.setPointerCapture(ev.pointerId);
    lens.classList.add("vas");
    speel([["blaai"]], { lyn: "raak", krag: 0.5, rus: 2 });
  });
  lens.addEventListener("pointermove", (ev) => {
    if (!af) return;
    const q = plek(e, ev);
    sit(q.x + af.x, q.y + af.y);
    if (kyk()) roep();
  });
  const los = () => { af = null; lens.classList.remove("vas"); };
  lens.addEventListener("pointerup", los);
  lens.addEventListener("pointercancel", los);
  e.raakEffek = (ev) => {
    if (meld) { meld = false; return sin; }
    const q = plek(e, ev);
    if (q) sit(q.x, q.y);
    else { const v = vondse.find((w) => !w.gekry) ?? vondse[n++ % vondse.length]; sit(v.x, v.y); } // sleutelbord: spring na die volgende een
    if (!kyk()) speel([["blaai"]], { lyn: "raak", krag: 0.5, rus: 2 });
    return sin;
  };
  return e;
}

/** Elke aanraking sit nog ’n kissie op die wa. Is die wa vol, ry dit weg en ’n leë een wag. */
export function kissies({ boxes }, adres) {
  const e = maak("kissies");
  const lys = boxes.spots.map(([x, y, w]) => {
    const b = vak("staan", { x, y, w });
    b.append(figuur(adres(boxes.asset_id)));
    e.append(b);
    return b;
  });
  let n = 0;
  e.raakEffek = eenkeer(350, () => {
    if (n === lys.length) { n = 0; lys.forEach((b) => b.classList.remove("wys")); }
    const b = lys[n];
    n += 1;
    b.classList.add("wys");
    if (beweeg()) b.firstChild.animate([{ transform: "translateY(-120%)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", easing: "ease-out" }, { transform: "translateY(-5%)", offset: 0.85 }, { transform: "none" }], { duration: 480, easing: "ease-in" });
    klank.boems(0.8);
    return n === lys.length ? boxes.full : boxes.says[(n - 1) % boxes.says.length];
  });
  return e;
}

/** ’n Sagte wolkie stoom, een keer geteken en dan oral gebruik. */
export function stoomwolk(rgb = "250 250 248") {
  const c = document.createElement("canvas"), q = c.getContext("2d");
  c.width = c.height = 128;
  for (const [x, y, r] of [[64, 66, 58], [42, 56, 34], [88, 54, 36], [58, 86, 34], [80, 84, 30]]) {
    const v = q.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, `rgb(${rgb} / .62)`);
    v.addColorStop(0.5, `rgb(${rgb} / .3)`);
    v.addColorStop(1, `rgb(${rgb} / 0)`);
    q.fillStyle = v;
    q.fillRect(0, 0, 128, 128);
  }
  return c;
}

// Waar die lokomotief se wiele en stang sit, as breuke van sy prent (uit gereedskap/kruger-miljoene/1_prente.py).
const LOK = { b: 560, h: 324, wiele: [[0.3017, 0.8464], [0.5113, 0.8464], [0.7195, 0.8464]], skyf: 0.175, stang: [0.5075, 0.8724, 0.4615], krukas: 0.026, skoorsteen: [0.829, 0.03], spoor: 0.985 };
/** klaar() word geroep as die trein oor is. Die trein ry van links na regs oor die prent. Die wiele draai so vinnig as wat hy ry, en die stang loop saam. */
export function trein({ train }, adres, klaar = null) {
  const e = maak("trein", "canvas"), g = e.getContext("2d");
  const P = {};
  const wa = train.cars.map((naam) => [naam, ""]);
  for (const naam of ["kr-lok", "kr-stang", "kr-wiel", ...train.cars]) {
    P[naam] = new Image();
    P[naam].addEventListener("load", () => { nag.clear(); if (!loop) teken(); });
    P[naam].src = adres(naam);
  }
  let B = 0, x = null, loop = 0, vorige = 0, wolke = [], puf = 0;
  const nag = new Map(), stoom = stoomwolk(train.night ? "184 196 222" : "252 252 250");
  /** In die nag is die trein donker en blou, maar die vensters gloei. */
  function kleur(naam) {
    const b = P[naam];
    if (!train.night || !b?.naturalWidth) return b;
    if (!nag.has(naam)) {
      const c = document.createElement("canvas"), q = c.getContext("2d");
      c.width = b.naturalWidth;
      c.height = b.naturalHeight;
      q.drawImage(b, 0, 0);
      q.globalCompositeOperation = "multiply";
      q.fillStyle = "#6f7fa8";
      q.fillRect(0, 0, c.width, c.height);
      q.globalCompositeOperation = "destination-in";
      q.drawImage(b, 0, 0);
      q.globalCompositeOperation = "source-over";
      for (const [a, d, w, h] of train.windows?.[naam] ?? []) q.drawImage(b, a * c.width, d * c.height, w * c.width, h * c.height, a * c.width, d * c.height, w * c.width, h * c.height);
      nag.set(naam, c);
    }
    return nag.get(naam);
  }
  const lb = () => (train.w / 100) * B, lengte = () => lb() * (1 + wa.length * 1.08);
  function teken() {
    const b = Math.min(1200, Math.round(e.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    if (b && e.width !== b) e.width = e.height = b;
    B = e.width;
    g.clearRect(0, 0, B, B);
    if (x === null) return;
    const L = lb(), y = (train.y / 100) * B, h = (L * LOK.h) / LOK.b, bo = y - h * LOK.spoor, hoek = x / ((LOK.skyf * L) / 2);
    let k = x - L;
    // Die waens het dieselfde skaal as die lokomotief: almal kom van een vel.
    for (const [naam] of wa) {
      const p = kleur(naam);
      if (!p?.width) continue;
      const w = L * (naam === "kr-wa" ? 1.153 : 1.16), hh = (w * p.height) / p.width;
      k -= w * 0.985;
      g.drawImage(p, k, y - hh * 0.99, w, hh);
    }
    const lok = kleur("kr-lok");
    if (lok?.width) g.drawImage(lok, x - L, bo, L, h);
    const wiel = kleur("kr-wiel"), d = LOK.skyf * L;
    if (wiel?.width) for (const [a, c] of LOK.wiele) { g.save(); g.translate(x - L + a * L, bo + c * h); g.rotate(hoek); g.drawImage(wiel, -d / 2, -d / 2, d, d); g.restore(); }
    const stang = kleur("kr-stang");
    if (stang?.width) {
      const w = LOK.stang[2] * L, hh = (w * stang.height) / stang.width, r = LOK.krukas * L;
      g.drawImage(stang, x - L + LOK.stang[0] * L - w / 2 + Math.cos(hoek) * r, bo + LOK.wiele[0][1] * h - hh / 2 + Math.sin(hoek) * r, w, hh);
    }
    for (const w of wolke) {
      const r = w.r * 1.9;
      g.globalAlpha = (1 - w.t) ** 1.2;
      g.drawImage(stoom, w.x - r, w.y - r, 2 * r, 2 * r);
    }
    g.globalAlpha = 1;
  }
  function slag(nou) {
    const dt = Math.min(0.05, (nou - vorige) / 1000);
    vorige = nou;
    x += ((B + lengte() * 1.02) / train.secs) * dt;
    puf -= dt;
    if (puf <= 0 && x < B + lb()) {
      puf = 0.13;
      wolke.push({ x: x - lb() * (1 - LOK.skoorsteen[0]), y: (train.y / 100) * B - ((lb() * LOK.h) / LOK.b) * 0.97, r: lb() * 0.045, t: 0 });
    }
    for (const w of wolke) { w.t += dt / 2.4; w.r += lb() * 0.05 * dt; w.y -= lb() * 0.2 * dt; w.x += lb() * 0.06 * dt; }
    wolke = wolke.filter((w) => w.t < 1);
    const oor = x > B + lengte();
    if (oor && (klaar || !wolke.length)) { x = null; loop = 0; wolke = []; teken(); klaar?.(); return; }
    teken();
    loop = e.isConnected && !document.hidden ? requestAnimationFrame(slag) : 0;
    if (!loop) { x = null; wolke = []; }
  }
  new ResizeObserver(() => { if (!loop) teken(); }).observe(e);
  let n = 0;
  e.raakEffek = eenkeer(500, () => {
    if (loop) return train.says[0];
    klank.trein(0.9);
    n += 1;
    if (beweeg()) { teken(); x = 0; wolke = []; puf = 0; vorige = performance.now(); loop = requestAnimationFrame(slag); } else {
      x = n % 2 ? B * 0.97 : null; // sonder beweging staan die trein net daar, en die volgende keer is hy weg
      teken();
    }
    return train.says[Math.min(n, train.says.length) - 1];
  });
  return e;
}

/** ’n Venster: raak dit en iemand kyk uit, raak weer en hy groet met sy hoed op. Twee aparte prente. */
export function venster({ window: v }, adres) {
  const e = maak("venster");
  const gat = vak("gat", v);
  const f = v.faces.map((q) => {
    const b = figuur(adres(q.asset_id));
    b.style.width = `${q.w}%`;
    b.style.top = `${q.top}%`;
    gat.append(b);
    return b;
  });
  e.append(gat);
  let n = -1;
  e.raakEffek = eenkeer(500, () => {
    n = (n + 1) % f.length;
    f.forEach((b, i) => b.classList.toggle("wys", i === n));
    if (n === 0 && beweeg()) f[0].animate([{ transform: "translate(-50%, 90%)" }, { transform: "translate(-50%, 0)" }], { duration: 600, easing: "ease-out" });
    if (v.faces[n].sound) klank[v.faces[n].sound](0.8);
    return v.faces[n].text;
  });
  return e;
}

/** Die blinding skuif agter die raam in en uit; dit word nooit gerek nie. */
export function blinding({ blind }, adres) {
  const e = maak("blinding");
  const gat = vak("gat", blind);
  const b = figuur(adres(blind.asset_id));
  gat.append(b);
  e.append(gat);
  let toe = false;
  e.raakEffek = eenkeer(700, () => {
    toe = !toe;
    e.toe = toe;
    gat.classList.toggle("toe", toe);
    klank.blinding(0.8);
    return toe ? blind.down : blind.up;
  });
  return e;
}

/** Twee prente in een toneel: die trein ry oor die brug, en dan sien ’n mens Oom Paul binne-in by die venster. Ná die blinding begin dit weer. */
export function brugvenster(toneel, adres) {
  const e = maak("brugvenster");
  let binne = false, n = 0, laas = 0;
  const raak = () => e.closest(".raam")?.querySelector(".raak")?.click();
  const brug = trein(toneel, adres, () => { binne = true; raak(); }); // die prent en die sin ruil vanself
  const kamer = document.createElement("div"), venster = blinding(toneel.then, adres), agter = figuur("", "agter");
  kamer.className = "kamer";
  kamer.append(agter, venster);
  e.append(brug, kamer);
  e.raakEffek = (ev) => {
    if (!agter.getAttribute("src")) agter.src = adres(toneel.then.asset_id);
    if (!binne) {
      n += 1;
      if (!beweeg() && n % 2 === 0) { brug.raakEffek(ev); binne = true; } else return brug.raakEffek(ev); // sonder beweging: eers die trein, dan die venster
    }
    if (!kamer.classList.contains("wys")) { kamer.classList.add("wys"); n = 0; laas = performance.now(); return toneel.then.text; }
    if (performance.now() - laas < 700) return n % 2 ? toneel.then.blind.down : n ? toneel.then.blind.up : toneel.then.text; // ’n vee tel een keer
    laas = performance.now();
    if (n >= 2) { // af en weer op was daar: terug na die brug
      binne = false;
      n = 1;
      kamer.classList.remove("wys");
      return brug.raakEffek(ev);
    }
    const sê = venster.raakEffek(ev);
    n = venster.toe ? 1 : n + 1;
    return sê;
  };
  return e;
}

/** Elkeen vertel, en bo sy kop word die skat groter: sakkie, kis, berg. */
export function groei({ grow }, adres) {
  const e = maak("skatgroei");
  const lys = grow.spots.map((s) => {
    const b = vak("staan", s);
    b.append(figuur(adres(s.asset_id)));
    e.append(b);
    return { ...s, b };
  });
  const oop = (s) => s.b.classList.contains("wys");
  e.raakEffek = eenkeer(400, (ev) => {
    if (lys.every(oop)) lys.forEach((s) => s.b.classList.remove("wys"));
    const p = plek(e, ev);
    const s = p ? lys.reduce((a, c) => (Math.abs(c.px - p.x) < Math.abs(a.px - p.x) ? c : a)) : lys.find((q) => !oop(q));
    s.b.classList.add("wys");
    opspring(s.b.firstChild);
    klank.krap(0.8);
    return lys.every(oop) ? grow.done : s.text;
  });
  return e;
}

/** Een ding op die tafel word die volgende: goud, meel, brood. */
export function word({ become }, adres) {
  const e = maak("wordbrood");
  const f = become.items.map((q, i) => {
    const b = vak(i ? "staan" : "staan wys", { ...become, w: q.w });
    b.append(figuur(adres(q.asset_id)));
    e.append(b);
    return b;
  });
  let n = 0;
  e.raakEffek = eenkeer(450, () => {
    n = (n + 1) % f.length;
    f.forEach((b, i) => b.classList.toggle("wys", i === n));
    opspring(f[n].firstChild);
    klank.poef(0.7);
    return become.items[n].text;
  });
  return e;
}
