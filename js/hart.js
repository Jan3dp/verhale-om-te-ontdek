// Chris Barnard: “Die lang nag”. Sewe klein stappe, versprei oor drie tonele. Die woorde is in die JSON.
// Vaste reëls: geen tyd of punte; net die bloedpad kan verloor word; geen bloed op mense; Louis gaan nooit dood oor wat ’n kind doen nie.
// Oral waar ’n kind kan sleep, werk ’n gewone tik en die groot knop ook.
import { el } from "./gedeel.js";
import * as voorlees from "./voorlees.js";
import { bloedpad } from "./bloedpad.js";
import { stelIkoon } from "./ikone.js";
import { klank, klankAan, speel, stil } from "./klank.js";

const beweeg = () => document.documentElement.dataset.beweging !== "af";
const klem = (v, laag, hoog) => Math.min(hoog, Math.max(laag, v));
const NS = "http://www.w3.org/2000/svg";
function svg(naam, attr = {}, ...kinders) {
  const e = document.createElementNS(NS, naam);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  e.append(...kinders);
  return e;
}
const doek = (...kinders) => svg("svg", { viewBox: "0 0 100 100", class: "tekening", "aria-hidden": "true" }, ...kinders);

/** Waar in die prent is die vinger, in persentasies? */
function punt(houer, ev) {
  const r = houer.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 };
}

// Alles wat ’n kind in die speletjie aanraak, is ’n prent met dieselfde lig en verf as die storieprente
// (gereedskap/chris-barnard/2_speletjie.py).
function ding(k, naam, x, y, w, klas = "") {
  const e = el("img", { class: `ding ${klas}`, src: k.adres(naam), alt: "", draggable: "false" });
  e.style.left = `${x}%`;
  e.style.top = `${y}%`;
  e.style.width = `${w}%`;
  return e;
}

// ---- Stap 1: was hande ----
const KIEME = [[27, 39], [47, 33], [60, 42], [54, 52], [70, 49], [66, 33], [38, 56], [30, 67], [45, 68], [38, 79]];

function hande(k) {
  const { stap } = k;
  k.agter("hande");
  const skuim = el("div", { class: "skuimlaag" });
  const kieme = KIEME.map(([x, y], i) => {
    const e = ding(k, `kiem${(i % 3) + 1}`, x, y, 13.5, "kiem");
    e.style.animationDelay = `${-i * 0.31}s`;
    return { x, y, weg: false, e };
  });
  const vlak = el("div", { class: "vryf" });
  k.bord.append(skuim, ...kieme.map((m) => m.e), vlak);
  let vryf = false, laas = 0;
  const oor = () => kieme.filter((m) => !m.weg);

  function weg(m) {
    m.weg = true;
    m.e.classList.add("weg");
    const i = kieme.indexOf(m);
    const s = ding(k, "skuim", m.x + (i % 2 ? 2 : -2), m.y + 1, 25 + (i % 3) * 3);
    s.style.rotate = `${i * 77}deg`;
    skuim.append(s);
    klank.skrop();
    const n = oor().length;
    if (n) return k.sê(n === 1 ? stap.one : stap.count.replace("{}", n));
    skuim.classList.add("spoel");
    vlak.remove();
    k.bord.append(el("div", { class: "blink" }, ...[[30, 36], [52, 27], [68, 45], [34, 72], [52, 62]].map(([x, y], j) => {
      const v = el("i", {});
      v.style.cssText = `left:${x}%;top:${y}%;animation-delay:${0.5 + j * 0.18}s`;
      return v;
    })));
    k.klaar();
  }
  function raak(ev, r) {
    const p = punt(k.bord, ev);
    const m = oor().map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.y) })).sort((a, b) => a.d - b.d)[0];
    if (m && m.d < r) weg(m.q);
  }
  vlak.addEventListener("pointerdown", (ev) => { vryf = true; vlak.setPointerCapture(ev.pointerId); raak(ev, 9); });
  vlak.addEventListener("pointermove", (ev) => {
    if (!vryf || performance.now() - laas < 70) return;
    laas = performance.now();
    raak(ev, 6);
  });
  for (const s of ["pointerup", "pointercancel"]) vlak.addEventListener(s, () => { vryf = false; });
  k.knop(stap.go, () => weg(oor()[0]));
}

// ---- Stap 3 tot 7: die hart ----
function maakHart(k, x, y, w) {
  const koueprent = el("img", { class: "koue", src: k.adres("kouehart"), alt: "", draggable: "false" });
  const h = el("div", { class: "hartjie" }, el("div", { class: "spier" }, el("img", { src: k.adres("hart"), alt: "", draggable: "false" }), koueprent));
  h.plek = (px, py, pw = w) => { h.style.left = `${px}%`; h.style.top = `${py}%`; h.style.width = `${pw}%`; };
  h.koud = (n) => { koueprent.style.opacity = n; };
  /** sekondes per klop; 0 = stil */
  h.klop = (s, krag = 1) => {
    h.classList.toggle("klop", !!s);
    h.style.setProperty("--slag", `${s || 1}s`);
    h.style.setProperty("--krag", String(1 + 0.07 * krag));
  };
  h.een = () => { if (beweeg()) h.animate([{ transform: "translate(-50%,-50%)" }, { transform: "translate(-50%,-50%) scale(1.09)" }, { transform: "translate(-50%,-50%)" }], { duration: 420 }); };
  h.plek(x, y, w);
  return h;
}

function koud(k) {
  const { stap } = k;
  k.agter("lappe");
  const water = ding(k, "water", 50, 50, 97, "yswater");
  const ys = [[25, 33, 17, 0], [20, 56, 15, 40], [34, 76, 16, 200], [67, 78, 17, 75], [81, 58, 15, 10], [75, 31, 16, 120]].map(([x, y, w, r], i) => {
    const e = ding(k, `ys${(i % 2) + 1}`, x, y, w, "ysblok");
    e.style.rotate = `${r}deg`;
    return e;
  });
  const h = maakHart(k, 50, 49, 34);
  const skuif = el("input", { type: "range", min: 0, max: 10, value: 0, step: 1, "aria-label": stap.slider });
  const ry = el("div", { class: "koudry" }, el("span", { text: stap.warm }), skuif, el("span", { text: stap.cold }));
  k.bord.append(ding(k, "bak", 50, 50, 97), water, ...ys, h);
  h.classList.add("inwater");
  k.ekstra(ry);
  h.klop(0.9);
  function stel() {
    const n = skuif.value / 10;
    water.style.opacity = n;
    ys.forEach((e, i) => e.classList.toggle("in", n * 6.5 > i + 0.5)); // die blokkies val een vir een in
    h.koud(n);
    h.klop(n < 1 ? 0.9 + n * 2.2 : 0, 1 - n * 0.6);
    if (n && n < 1) speel([[n > 0.5 ? "moeg" : "hart"]], { lyn: "hart", krag: 1 - n * 0.6, rus: 0.8 });
    skuif.style.setProperty("--n", `${n * 100}%`);
    if (n === 1) { skuif.disabled = true; stil("hart"); klank.helder(); k.klaar(); } else if (n) k.sê(n > 0.5 ? stap.slow : stap.start);
  }
  skuif.addEventListener("input", stel);
  k.knop(stap.go, () => { skuif.value = Number(skuif.value) + 2; klank.klik(); stel(); });
}

function insit(k) {
  const { stap } = k;
  const merk = el("div", { class: "hartplek" }, el("img", { src: k.adres("hart"), alt: "", draggable: "false" }));
  const h = maakHart(k, 21, 74, 26);
  h.koud(1);
  h.classList.add("sleep");
  k.bord.append(merk, h);
  let sleep = null, klaar = false;
  const plaas = (p) => h.plek(p.x, p.y, 26 + 14 * klem(1 - Math.hypot(p.x - 50, p.y - 50) / 38, 0, 1));
  function sit() {
    if (klaar) return;
    klaar = true;
    h.classList.remove("sleep");
    h.classList.add("gly");
    merk.classList.add("vol");
    h.plek(50, 50, 40);
    klank.gloep();
    k.klaar();
  }
  h.addEventListener("pointerdown", (ev) => {
    if (klaar) return;
    const p = punt(k.bord, ev);
    sleep = { dx: Number.parseFloat(h.style.left) - p.x, dy: Number.parseFloat(h.style.top) - p.y, x: ev.clientX, y: ev.clientY };
    h.setPointerCapture(ev.pointerId);
    h.classList.add("vas");
  });
  h.addEventListener("pointermove", (ev) => {
    if (!sleep || klaar) return;
    const p = punt(k.bord, ev);
    const q = { x: klem(p.x + sleep.dx, 8, 92), y: klem(p.y + sleep.dy, 12, 88) };
    plaas(q);
    if (Math.hypot(q.x - 50, q.y - 50) < 9) { sleep = null; sit(); }
  });
  h.addEventListener("pointerup", (ev) => {
    h.classList.remove("vas");
    if (!sleep || klaar) return;
    const tik = Math.hypot(ev.clientX - sleep.x, ev.clientY - sleep.y) < 8;
    sleep = null;
    if (tik) sit(); else k.sê(stap.near); // die hart bly net waar die kind dit neersit
  });
  h.addEventListener("pointercancel", () => { sleep = null; h.classList.remove("vas"); });
  merk.addEventListener("click", sit);
  k.knop(stap.go, sit);
}

// Vier nate: linkerboesem, regterboesem, longslagaar en aorta. Punte in die hart se eie pixels.
const NATE = [
  [[395, 345], [430, 272], [478, 350], [518, 285]],
  [[45, 305], [98, 235], [150, 308], [205, 240]],
  [[338, 262], [378, 178], [420, 250], [462, 178]],
  [[192, 228], [228, 160], [275, 232], [312, 168]],
];
function nate(k) {
  const { stap } = k;
  const h = maakHart(k, 50, 6 + (43 * 868) / 560, 86);
  h.koud(0.7);
  const na = ([x, y]) => [7 + x / 6.51, 6 + y / 6.51];
  const lae = NATE.map(() => svg("g", { class: "naat" }));
  // Chirurgiese draad: skaduwee, donker kant, ligte kant en ’n fyn draai. Die gate lê in die hart.
  const draad = (d) => [["#3a1216", 1.7, 0.45, "translate(.5 .8)"], ["#5b4a34", 1.3, 1], ["#d9c9a4", 0.95, 1], ["#fff8e2", 0.35, 0.9, "translate(-.15 -.2)"]].map(([stroke, breed, sterk, transform]) =>
    svg("path", { d, stroke, "stroke-width": breed, "stroke-opacity": sterk, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...(transform ? { transform } : {}) }))
    .concat(svg("path", { d, stroke: "#8f7a55", "stroke-width": 0.9, "stroke-dasharray": ".2 .75", "stroke-opacity": 0.45, fill: "none" }));
  const gaatjie = ([x, y]) => [svg("ellipse", { cx: x, cy: y, rx: 1.35, ry: 1.1, fill: "#4a1218", "fill-opacity": 0.75 }), svg("ellipse", { cx: x + 0.25, cy: y + 0.35, rx: 1.3, ry: 1, fill: "none", stroke: "#ffd9c8", "stroke-width": 0.3, "stroke-opacity": 0.7 })];
  const boog = (punte) => punte.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = punte[i - 1], l = Math.hypot(x - a, y - b) || 1, r = i % 2 ? 1.3 : -1.3;
    return `${d}Q${(a + x) / 2 - ((y - b) / l) * r} ${(b + y) / 2 + ((x - a) / l) * r} ${x} ${y}`;
  }, "");
  const los = svg("g", { class: "losdraad" });
  const naald = svg("g", { class: "naald" },
    svg("path", { d: "M0 0Q5 -1.500 7 -7", stroke: "#2c1c16", "stroke-opacity": 0.4, "stroke-width": 1.5, fill: "none", "stroke-linecap": "round", transform: "translate(.6 .9)" }),
    svg("path", { d: "M0 0Q5 -1.500 7 -7", stroke: "#6d6459", "stroke-width": 1.3, fill: "none", "stroke-linecap": "round" }),
    svg("path", { d: "M0.300 -.3Q4.800 -1.900 6.800 -7", stroke: "#fbf4e4", "stroke-width": 0.45, fill: "none", "stroke-linecap": "round" }));
  const gloed = svg("radialGradient", { id: "ln-gloed" }, svg("stop", { offset: 0, "stop-color": "#fffbe6" }), svg("stop", { offset: 0.35, "stop-color": "#ffdf8c", "stop-opacity": 0.95 }), svg("stop", { offset: 1, "stop-color": "#ffc04d", "stop-opacity": 0 }));
  const kol = svg("g", { class: "kol" }, svg("circle", { r: 8, fill: "url(#ln-gloed)" }), svg("circle", { class: "puls", r: 9, fill: "url(#ln-gloed)" }), svg("circle", { r: 1.5, fill: "#5a1a1e" }));
  const bord = doek(svg("defs", {}, gloed), ...lae, svg("g", { class: "kolhouer" }, kol), los, naald);
  const vlak = el("div", { class: "vryf nael" });
  k.bord.append(h, bord, vlak);
  let n = 0, p = 0, trek = false;
  const houer = bord.querySelector(".kolhouer");
  function wys() {
    const [x, y] = na(NATE[n][p]);
    houer.setAttribute("transform", `translate(${x} ${y})`);
    los.replaceChildren();
    naald.setAttribute("transform", p ? `translate(${na(NATE[n][p - 1]).join(" ")})` : `translate(${x + 5} ${y - 3})`);
  }
  function steek() {
    p += 1;
    const punte = NATE[n].slice(0, p).map(na);
    lae[n].replaceChildren(...punte.flatMap(gaatjie), ...draad(boog(punte)));
    klank.klik();
    if (p < NATE[n].length) { k.sê(stap.numbers[p - 1]); return wys(); }
    lae[n].classList.add("vas");
    klank.helder();
    n += 1;
    p = 0;
    if (n < NATE.length) { k.sê(stap.seams[n - 1]); return wys(); }
    houer.remove();
    los.remove();
    naald.remove();
    vlak.remove();
    trek = false;
    k.klaar();
  }
  const naby = (ev, r) => {
    const q = punt(k.bord, ev), [x, y] = na(NATE[n][p]);
    return Math.hypot(q.x - x, q.y - y) < r;
  };
  vlak.addEventListener("pointerdown", (ev) => { if (naby(ev, 13)) { trek = true; vlak.setPointerCapture(ev.pointerId); steek(); } });
  vlak.addEventListener("pointermove", (ev) => {
    if (!trek) return;
    if (naby(ev, 5)) return steek();
    if (!p) return;
    const q = punt(k.bord, ev), [x, y] = na(NATE[n][p - 1]);
    los.replaceChildren(...draad(`M${x} ${y}L${q.x} ${q.y}`));
    naald.setAttribute("transform", `translate(${q.x} ${q.y})`);
  });
  for (const s of ["pointerup", "pointercancel"]) vlak.addEventListener(s, () => { trek = false; if (n < NATE.length) wys(); });
  wys();
  k.knop(stap.go, steek);
}

function wakker(k) {
  const { stap } = k;
  const h = maakHart(k, 50, 50, 40);
  h.koud(0.7);
  const flits = el("div", { class: "flits" });
  const woord = el("span", { class: "klank zap", text: stap.sound, hidden: true });
  k.bord.append(h, flits, woord);
  let tel = 0;
  const doen = () => {
    if (tel < stap.numbers.length) {
      k.sê(stap.numbers[tel]);
      tel += 1;
      klank.klik();
      if (tel === stap.numbers.length) k.knop(stap.zap, doen, "zapknop");
      return;
    }
    k.knop(null);
    klank.zap();
    const laai = klankAan() ? 750 : 0; // die masjien laai eers hoorbaar op, dan kom die skok
    k.later(() => {
      woord.hidden = false;
      flits.classList.add("aan");
      h.classList.add("bewe");
      k.sê(stap.shake);
    }, laai);
    k.later(() => { h.classList.remove("bewe"); woord.hidden = true; h.koud(0.25); h.een(); speel([["hart", 1]], { krag: 0.6 }); }, laai + 1500);
    k.later(() => { h.koud(0); h.klop(1.5, 0.6); speel([["hart"], ["hart"]], { krag: 0.75 }); k.klaar(); }, laai + 2900);
  };
  k.knop(stap.go, doen);
}

function masjienAf(k) {
  const { stap } = k;
  const h = maakHart(k, 50, 45, 38);
  const wiele = ["links", "regs"].map((kant) => el("img", { class: `mwiel ${kant}`, src: k.adres("wiel"), alt: "" }));
  const teken = el("div", { class: "masjientjie" }, el("div", { class: "mprent" }, el("img", { src: k.adres("masjientjie"), alt: "" }), ...wiele), el("span", { class: "mteks" }));
  const son = el("img", { class: "agterprent dagbreek", src: k.adres("klop"), alt: "" });
  k.bord.append(h, teken);
  const masjien = (aan) => {
    teken.classList.toggle("aan", aan);
    teken.querySelector(".mteks").textContent = aan ? stap.on : stap.off;
    if (aan) speel([["woesj"], ["woesj"]], { lyn: "masjien" });
    else stil("masjien");
  };
  let poging = 0, slae = 0;
  masjien(true);
  h.klop(1.5, 0.6);
  function hou() { // die derde keer: die kind klop saam, en die hart hou aan
    if (slae >= stap.beats) return;
    slae += 1;
    h.een();
    klank.hart(0.8 + slae * 0.03);
    const w = el("span", { class: "klank zap", text: stap.beat });
    w.style.left = `${slae % 2 ? 26 : 74}%`;
    k.bord.append(w);
    k.later(() => w.remove(), 700);
    if (slae < stap.beats) return k.sê(stap.along.replace("{}", stap.beats - slae));
    h.classList.remove("raakbaar");
    h.klop(0.85, 1);
    k.knop(null);
    k.sê(stap.holds);
    speel([["hart"], ["hart"], ["hart"], ["hart"], ["helder"]], { lyn: "hart" }); // nou klop dit alleen, en sterk
    k.later(() => { k.bord.append(son); k.klaar(); }, beweeg() ? 1800 : 600);
  }
  function af() {
    poging += 1;
    masjien(false);
    if (poging <= stap.tries.length) {
      k.knop(null);
      h.klop(3, 0.3);
      k.sê(stap.weak);
      speel([["moeg"], ["moeg"]], { lyn: "hart" });
      k.later(() => { masjien(true); h.klop(1.5 - poging * 0.2, 0.6 + poging * 0.1); k.sê(stap.tries[poging - 1]); k.knop(stap.again, af); }, 2600);
      return;
    }
    h.klop(0);
    h.classList.add("raakbaar");
    k.sê(stap.third);
    k.knop(stap.tap, hou);
  }
  h.addEventListener("click", () => { if (h.classList.contains("raakbaar")) hou(); });
  k.knop(stap.go, af);
}

const STAPPE = { hande, bloedpad, koud, insit, nate, wakker, masjienaf: masjienAf };
const LUISTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';

/** Een toneel se stappe. Die kind kan enige stap kies, ophou en weer begin. */
export function hartspel(toneel, raam, adres) {
  const g = toneel.game;
  const laag = raam.querySelector(".laag");
  const taal = el("p", { class: "speltaal", role: "status" });
  const wie = el("p", { class: "wie" });
  const hoor = el("button", { class: "hoor", type: "button", hidden: true, "aria-label": g.listen });
  hoor.innerHTML = LUISTER;
  hoor.addEventListener("click", () => voorlees.begin({ teks: `${wie.textContent} ${taal.textContent}`.replace(/[“”*]/g, "") }, () => {}));
  voorlees.wagVirStem(() => { hoor.hidden = false; });
  const plek = el("div", { class: "stapplek" });
  const knop = el("button", { class: "groot", type: "button" });

  const klaar = new Set();
  let klaarOm = -1e9, bord = null, doen = null, horlosies = [], nou = 0;
  const kieser = el("ol", { class: "stappe", "aria-label": g.label }, ...g.steps.map((s, i) => {
    const b = el("button", { type: "button", "aria-label": `${g.step.replace("{}", g.from + i)}: ${s.title}`, text: String(g.from + i) });
    b.addEventListener("click", () => begin(i));
    return el("li", {}, b);
  }));

  /** ikoon: wys net ’n prentjie; die woord is dan die naam vir skermlesers. */
  function stelKnop(teks, werk, klas = "", ikoon = null) {
    knop.hidden = !teks;
    knop.className = `groot ${klas}${ikoon ? " ikoonknop" : ""}`;
    if (ikoon) stelIkoon(knop, ikoon, teks ?? "");
    else { knop.textContent = teks ?? ""; knop.removeAttribute("aria-label"); knop.removeAttribute("title"); }
    doen = werk;
  }
  function begin(i, eerste) {
    for (const t of horlosies) clearTimeout(t);
    horlosies = [];
    if (!eerste) voorlees.stop();
    nou = i;
    const stap = g.steps[i];
    bord?.remove();
    raam.querySelector(".verloor")?.remove();
    raam.closest("dialog")?.querySelector(".meter")?.remove();
    bord = el("div", { class: `spelbord ${stap.kind}` });
    laag.append(bord);
    plek.replaceChildren();
    raam.classList.remove("hoog");
    raam.style.aspectRatio = "1";
    raam.style.removeProperty("--v");
    laag.style.height = "";
    [...kieser.children].forEach((li, j) => {
      li.firstChild.setAttribute("aria-current", j === i ? "step" : "false");
      li.firstChild.classList.toggle("vol", klaar.has(j));
    });
    wie.textContent = `${stap.who}: ${stap.call}`;
    taal.textContent = stap.start;
    const mynBord = bord;
    STAPPE[stap.kind]({
      stap, bord, raam, laag, adres,
      sê: (t) => { if (taal.textContent !== t) taal.textContent = t; },
      knop: stelKnop,
      ekstra: (...e) => plek.append(...e),
      later: (f, ms) => horlosies.push(setTimeout(f, ms)),
      agter: (naam) => mynBord.append(el("img", { class: "agterprent", src: adres(naam), alt: "" })),
      klaar: (teks = stap.done) => {
        const hetFokus = knop.contains(document.activeElement) || document.activeElement === document.body || plek.contains(document.activeElement);
        klaar.add(i);
        klaarOm = performance.now();
        kieser.children[i].firstChild.classList.add("vol");
        taal.textContent = teks;
        const laaste = i === g.steps.length - 1;
        stelKnop(laaste ? g.again : g.next, () => {
          begin(laaste ? 0 : i + 1);
          raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
        }, laaste ? "lig" : "", laaste ? "oor" : "volgende");
        if (klaar.size === g.steps.length) raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
        if (hetFokus) knop.focus({ preventScroll: true });
      },
    });
  }
  knop.addEventListener("click", () => { if (performance.now() - klaarOm > 900) doen?.(); });
  raam.addEventListener("dragstart", (ev) => ev.preventDefault());
  begin(0, true);
  return [kieser, el("div", { class: "opdrag" }, el("div", {}, wie, taal), hoor), plek, knop, el("p", { class: "veiligheid", text: g.safety })];
}

// ---- Klein effekte vir die ander tonele ----

/** ’n Plek wat klop of praat: ’n paar ringe en ’n klankwoord by elke aanraking. */
export function klop({ beat, says, optional_text }) {
  const e = el("div", { class: "effek klopper", "aria-hidden": "true" });
  let n = 0, laas = 0, laaste = "";
  e.raakEffek = () => {
    const nou = performance.now();
    if (laaste && nou - laas < 600) return laaste;
    laas = nou;
    laaste = says ? says[n % says.length] : optional_text;
    n += 1;
    const nuut = [];
    for (let i = 0; i < beat.times; i++) {
      const ring = el("i", {});
      ring.style.cssText = `left:${beat.x}%;top:${beat.y}%;width:${beat.w}%;animation-delay:${i * beat.gap}s`;
      nuut.push(ring);
    }
    // “doef” staan nog in stories wat voor v10 afgelaai is
    speel(Array(beat.times).fill([beat.sound === "doef" ? "hart" : beat.sound]), { lyn: "raak", krag: beat.loud ?? 1 });
    const woord = el("span", { class: "klank", text: beat.word });
    woord.style.cssText = `left:${beat.word_at[0]}%;top:${beat.word_at[1]}%`;
    nuut.push(woord);
    e.replaceChildren(...nuut);
    setTimeout(() => { if (performance.now() - laas > 1900) e.replaceChildren(); }, 2000 + beat.times * beat.gap * 1000);
    return laaste;
  };
  return e;
}

/** Die slot: elke aanraking steek ’n hartjie van lig oor die stad aan; by die laaste een gaan almal aan. */
export function harte({ hearts }) {
  const e = el("div", { class: "effek harte", "aria-hidden": "true" });
  const lig = ([x, y], klein, i) => {
    const h = el("i", { class: klein ? "klein" : "" });
    h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20.500S3.500 15 3.500 9A4.300 4.300 0 0 1 12 7.500A4.300 4.300 0 0 1 20.500 9C20.500 15 12 20.500 12 20.500z"/></svg>';
    h.style.cssText = `left:${x}%;top:${y}%;--wag:${klein ? (i * 0.07).toFixed(2) : 0}s;--slag:${(1.5 + (i % 5) * 0.14).toFixed(2)}s`;
    e.append(h);
    return h;
  };
  const kleintjies = hearts.small.map((p, i) => lig(p, true, i));
  const grotes = hearts.spots.map((p, i) => lig(p, false, i));
  let n = 0, laas = 0;
  e.raakEffek = (ev) => {
    const nou = performance.now();
    if (n && (nou - laas < 600 || ev?.type === "pointermove")) return hearts.says[n - 1];
    laas = nou;
    if (n < grotes.length) grotes[n++].classList.add("aan");
    if (n === grotes.length) for (const k of kleintjies) k.classList.add("aan");
    speel(Array(n === grotes.length ? 3 : 1).fill(["hart"]), { lyn: "raak" });
    return hearts.says[n - 1];
  };
  return e;
}

/** Die masjien in die laboratorium: die wiel draai en die borrels styg. */
export function masjien({ machine, optional_text }, adres) {
  const e = el("div", { class: "effek masjien", "aria-hidden": "true" });
  const w = el("img", { class: "mwiel", src: adres("wiel"), alt: "" });
  w.style.cssText = `left:${machine.x}%;top:${machine.y}%;width:${machine.w}%`;
  const borrels = [0, 1, 2, 3, 4].map((i) => {
    const b = el("i", {});
    b.style.cssText = `left:${machine.tube[0] + (i % 3) * 2 - 2}%;top:${machine.tube[1]}%;animation-delay:${i * 0.32}s`;
    return b;
  });
  const woord = el("span", { class: "klank", text: machine.word });
  woord.style.cssText = `left:${machine.word_at[0]}%;top:${machine.word_at[1]}%`;
  e.append(w, ...borrels, woord);
  let t = 0;
  e.raakEffek = () => {
    if (!t) speel([["woesj"], ["woesj"], ["woesj"]], { lyn: "raak" });
    e.classList.add("loop");
    clearTimeout(t);
    t = setTimeout(() => { t = 0; e.classList.remove("loop"); }, 5000);
    return optional_text;
  };
  return e;
}
