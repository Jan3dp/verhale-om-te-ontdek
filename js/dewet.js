// Christiaan de Wet se effekte: kyk op teen die berg, die bobbejaan, Adriaan se lang gesig, die bosse en die gladde klip.
// Net los uitgesnyde figure skuif of draai; die geskilderde prente self bly soos hulle is.
import { klank, speel } from "./klank.js";

const beweeg = () => document.documentElement.dataset.beweging !== "af";
function maak(klas) {
  const e = document.createElement("div");
  e.className = `effek dewet ${klas}`;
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
/** Waar in die prent is geraak, in persentasies? null met die sleutelbord. */
function plek(e, ev) {
  if (!ev || (ev.type === "click" && ev.detail === 0)) return null;
  const r = e.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 };
}
const naaste = (lys, p) => lys.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a));
/** Een aanraking tel een keer; ’n vee wat aanhou, gee intussen dieselfde antwoord. */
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

/** Drie plekke op die berg. Elkeen sê hoekom dit nie werk nie, en die woorde bly staan. */
export function geenpad({ look }) {
  const e = maak("geenpad");
  const plekke = look.spots.map((p) => {
    const w = document.createElement("span");
    w.className = "klank";
    w.textContent = p.word;
    w.style.cssText = `left:${p.lx ?? p.x}%;top:${p.y}%`;
    e.append(w);
    return { ...p, w };
  });
  const gesien = (q) => q.w.classList.contains("wys");
  e.raakEffek = eenkeer(350, (ev) => {
    const p = plek(e, ev);
    const q = p ? naaste(plekke, p) : plekke.find((x) => !gesien(x)) ?? plekke[0];
    q.w.classList.remove("wys");
    void q.w.offsetWidth;
    q.w.classList.add("wys");
    speel([["wind"]], { lyn: "raak", krag: 0.7, rus: 3 });
    return plekke.every(gesien) ? look.done : q.text;
  });
  return e;
}

/** ’n Bobbejaan kom agter die rotse uit en roep. Met elke aanraking sit hy op ’n ander plek. */
export function bobbejaan({ baboon }, adres) {
  const e = maak("bobbejaan");
  const woord = document.createElement("span");
  woord.className = "klank";
  woord.textContent = baboon.word;
  let n = 0;
  e.raakEffek = eenkeer(600, () => {
    const p = baboon.spots[n % baboon.spots.length];
    const gat = document.createElement("div"); // wat onder die rand van die rots is, sien ’n mens nie
    gat.className = "gat";
    gat.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.w}%`;
    gat.append(figuur(adres(p.asset_id)));
    woord.style.cssText = `left:${p.x + (p.dx ?? 0)}%;top:${p.y + (p.dy ?? 0)}%`;
    e.replaceChildren(gat, woord);
    klank.bobbejaan?.(); // stil totdat daar ’n regte opname is (OPNAMES in klank.js)
    n += 1;
    return p.text;
  });
  return e;
}

/** Adriaan lag, en dan trek hy ’n lang gesig. Twee aparte prente ruil; niks word gebuig nie. */
export function langgesig({ faces }, adres) {
  const e = maak("langgesig");
  const f = faces.map((g, i) => {
    const b = figuur(adres(g.asset_id), i ? "" : "wys");
    b.style.cssText = `left:${g.x}%;bottom:${g.b}%;height:${g.h}%`;
    e.append(b);
    return b;
  });
  let nou = 0;
  e.raakEffek = eenkeer(500, () => {
    nou = (nou + 1) % f.length;
    f.forEach((b, i) => b.classList.toggle("wys", i === nou));
    if (faces[nou].sound) klank[faces[nou].sound](0.9);
    return faces[nou].text;
  });
  return e;
}

/** Die bosse in die kloof ritsel en wieg. By die derde aanraking loer daar iemand uit. */
export function bosse({ bushes }, adres) {
  const e = maak("bosse");
  const lys = bushes.spots.map((p) => {
    const h = document.createElement("div");
    h.className = "struik";
    h.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.w}%`;
    if (p.peek) h.append(figuur(adres(p.peek), "loer"));
    h.append(figuur(adres(p.asset_id), "blare"));
    e.append(h);
    return { ...p, h };
  });
  let n = 0;
  e.raakEffek = eenkeer(450, (ev) => {
    const p = plek(e, ev), b = p ? naaste(lys, p) : lys[n % lys.length];
    n += 1;
    klank.ritsel();
    if (beweeg()) {
      b.h.lastChild.animate([0, -3, 2.4, -1.6, 1, 0].map((d) => ({ rotate: `${d}deg` })), { duration: 900, easing: "ease-in-out" });
    }
    const loer = lys.find((x) => x.peek);
    loer?.h.classList.toggle("uit", n % 3 === 0);
    return n % 3 === 0 ? bushes.peek : bushes.says[(n % 3) - 1];
  });
  return e;
}

/** Die gladde klip: ’n man en sy perd gly ’n entjie terug, staan en klim weer. Die derde keer is hulle oor. */
export function gladdeklip({ slab }, adres) {
  const e = maak("gladdeklip");
  let paar = 0, tree = 0, b = null, besig = false, laaste = "";
  const staan = ([x, y, d]) => {
    b.style.left = `${x}%`;
    b.style.top = `${y}%`;
    b.style.rotate = `${d}deg`;
  };
  const nuwe = () => {
    b = figuur(adres(slab.pairs[paar % slab.pairs.length]), "paar");
    staan(slab.steps[0].path[0]);
    e.replaceChildren(b);
  };
  nuwe();
  e.raakEffek = () => {
    if (besig) return laaste;
    if (tree === slab.steps.length) { paar += 1; tree = 0; nuwe(); }
    const s = slab.steps[tree], hierdie = b;
    tree += 1;
    laaste = s.text;
    speel([[s.sound]], { lyn: "raak", krag: 0.8 });
    if (s.also) speel([[s.also]], { lyn: "ook", krag: 0.5, wag: 1 });
    const klaar = () => {
      staan(s.path.at(-1));
      hierdie.classList.toggle("oor", tree === slab.steps.length);
      besig = false;
    };
    if (!beweeg()) { klaar(); return laaste; }
    besig = true;
    hierdie.animate(s.path.map(([x, y, d, offset]) => ({ left: `${x}%`, top: `${y}%`, rotate: `${d}deg`, offset: offset ?? null, easing: "ease-in-out" })), { duration: s.ms })
      .finished.then(klaar, klaar);
    return laaste;
  };
  return e;
}
