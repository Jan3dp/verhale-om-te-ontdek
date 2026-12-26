// “Groter as joune!”: die kind is die wind en waai eenderse wolke teen mekaar totdat daar honderd olifante is.
// Is die lug vol, hoes Van Hunks en maak self weer plek. Is sy hoeste op en die lug weer vol, wen die vreemdeling en die kind begin oor.
import { el } from "./gedeel.js";
import { klank, speel } from "./klank.js";
import { DOEL, RIGTINGS, VLAKKE, hoes, kan, leë, waai } from "./wolkreels.js";
import { ikoonknop, stelIkoon, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";

const ORDE = Object.keys(VLAKKE);
const HOESTE = { maklik: 0, medium: 0, moeilik: 1 }; // op die klein bord raak die lug gou vol
const PYLE = { links: "M19 12H5M11 5l-7 7 7 7", op: "M12 19V5M5 11l7-7 7 7", af: "M12 5v14M5 13l7 7 7-7", regs: "M5 12h14M13 5l7 7-7 7" };
const SLEUTELS = { ArrowLeft: "links", ArrowRight: "regs", ArrowUp: "op", ArrowDown: "af" };
const beweeg = () => document.documentElement.dataset.beweging !== "af";
const ri = (lys) => lys[Math.floor(Math.random() * lys.length)];

export function wolkspel({ W, raam, plek: blad, adres, sê }) {
  const NAAM = W.levels, WOLK = [null, ...W.clouds];
  const vul = (teks, waarde) => teks.replace("{}", waarde);
  const prent = (w) => adres(`spelwolk-${w}`);
  const lug = el("div", { class: "lugbord" });
  const poef = el("span", { class: "poef", "aria-hidden": "true" });
  raam.append(lug, poef);
  raam.style.background = `url("${adres("spellug")}") center / 100% 100%`;
  const leer = el("ol", { class: "wolkleer", "aria-label": W.made }, ...WOLK.slice(1).map((w, i) =>
    el("li", {}, el("img", { src: prent(i + 1), alt: w, width: 60, height: 60 }))));
  const pyle = el("div", { class: "windpyle", role: "group", "aria-label": W.blow }, ...["links", "op", "af", "regs"].map((r) => {
    const b = el("button", { type: "button", "aria-label": W.blow_to[r], "data-r": r });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PYLE[r]}"/></svg>`;
    b.addEventListener("click", () => skuif(r));
    return b;
  }));
  const terug = ikoonknop("terug", W.undo, gaanTerug), help = ikoonknop("help", W.help, wenk), oor = ikoonknop("oor", W.restart, () => begin(vlak)), ander = ikoonknop("vlak", W.other, kies);
  const groot = ikoonknop("oor", W.again, null, "groot");
  const ry = el("div", { class: "pypry" }, terug, help, oor, ander);
  blad.append(groot, ry, leer, pyle);

  let hoesOor = 0, haalWeg = null;
  const tel = meter({ raam, plek: blad, label: W.coughs, ikoon: "wolk" });
  let vlak, n, bord, stukke, volgende, hoogste, geskiedenis, klaar, besig, tydhouers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, beweeg() ? ms : 0); tydhouers.push(t); };
  const plek = (e, i) => { e.style.left = `${((i % n) * 100) / n}%`; e.style.top = `${(Math.floor(i / n) * 100) / n}%`; };

  function stuk(w, i, klas = "") {
    const e = el("div", { class: `wolk w${w} ${klas}` }, el("img", { src: prent(w), alt: "", draggable: "false" }));
    e.style.width = e.style.height = `${100 / n}%`;
    plek(e, i);
    lug.append(e);
    return e;
  }
  function beskryf() { // vir skermlesers: ry vir ry
    lug.setAttribute("aria-label", Array.from({ length: n }, (_, r) => `${vul(W.row, r + 1)}: ` + bord.slice(r * n, r * n + n).map((w) => (w < 0 ? W.mountain : w ? WOLK[w] : W.empty)).join(", ")).join(". "));
  }
  function teken() {
    lug.replaceChildren(...bord.map((w, i) => {
      const v = el("div", { class: w < 0 ? "vak berg" : "vak" }, w < 0 ? el("img", { src: adres("spelberg"), alt: "", draggable: "false" }) : null);
      v.style.width = v.style.height = `${100 / n}%`;
      plek(v, i);
      return v;
    }));
    stukke = bord.map((w, i) => (w > 0 ? stuk(w, i) : null));
    wysVolgende();
    beskryf();
    [...leer.children].forEach((li, i) => li.classList.toggle("aan", i < hoogste));
    terug.disabled = !geskiedenis.length;
  }
  // Die kind sien vooraf waar die volgende wolkie gaan uitkom. Dit maak vooruit dink moontlik.
  function kiesVolgende() {
    const l = leë(bord);
    volgende = l.length ? { i: ri(l), w: Math.random() < (vlak === "maklik" ? 0.5 : 0.3) ? 2 : 1 } : null;
  }
  function wysVolgende() {
    lug.querySelector(".kom")?.remove();
    if (volgende && !klaar) stuk(volgende.w, volgende.i, "kom");
  }
  function pof(teks, kant) {
    poef.textContent = teks;
    poef.className = `poef ${kant}`;
    void poef.offsetWidth;
    poef.classList.add("wys");
  }
  function sitNeer() {
    if (!volgende) kiesVolgende();
    if (!volgende) return;
    if (bord[volgende.i]) volgende.i = ri(leë(bord)); // daar het ’n wolk gaan staan
    bord[volgende.i] = volgende.w;
    stukke[volgende.i] = stuk(volgende.w, volgende.i, "nuut");
    kiesVolgende();
  }

  function skuif(rigting) {
    if (!vlak || klaar) return;
    if (besig) besig(); // ’n vinnige vinger hoef nie te wag nie
    if (klaar) return;
    const u = waai(bord, n, rigting);
    lug.querySelector(".windwys")?.remove();
    if (!u) {
      sê(W.stuck);
      lug.animate?.(beweeg() ? [{ transform: "none" }, { transform: `translate(${RIGTINGS[rigting][1] * 5}px, ${RIGTINGS[rigting][0] * 5}px)` }, { transform: "none" }] : [], 160);
      return;
    }
    geskiedenis.push({ bord: [...bord], volgende: { ...volgende }, hoogste, hoesOor });
    if (geskiedenis.length > 60) geskiedenis.shift();
    lug.querySelector(".kom")?.remove();
    bord = u.bord;
    const nuut = bord.map(() => null), weg = [];
    for (const { van, na, saam } of u.skuiwe) {
      const e = stukke[van];
      plek(e, na);
      if (saam) weg.push(e, nuut[na]);
      nuut[na] = e;
    }
    stukke = nuut;
    klank.swiep(0.5);
    const t = setTimeout(() => besig?.(), beweeg() ? 170 : 0);
    besig = () => {
      clearTimeout(t);
      besig = null;
      for (const e of weg) e.remove();
      for (const i of u.nuwes) stukke[i] = stuk(bord[i], i, "saam");
      const top = Math.max(...u.nuwes.map((i) => bord[i]), 0);
      if (top > hoogste) {
        hoogste = top;
        const vh = top % 2 === 0;
        pof(vh ? W.puff : W.paff, vh ? "vh" : "duiwel");
        sê(vul(`${vh ? W.puff : W.paff} ${W.bigger}`, WOLK[top]));
        speel([[vh ? "poef" : "paf"], ...(top > 4 ? [["olifant"]] : [])], { lyn: "storie" });
      } else if (top) {
        sê(vul(W.merged, WOLK[top]));
        klank.gloep();
      }
      if (top === DOEL) return einde();
      sitNeer();
      wysVolgende();
      beskryf();
      [...leer.children].forEach((li, i) => li.classList.toggle("aan", i < hoogste));
      terug.disabled = false;
      if (!kan(bord, n)) volLug();
    };
    if (!beweeg()) besig();
  }

  function volLug() {
    klaar = true; // wag vir die hoes
    if (!hoesOor) return op();
    sê(W.full);
    later(() => {
      pof(W.cough, "vh");
      speel([["uche"]], { lyn: "storie" });
      tel.stel(hoesOor -= 1);
      const gaan = hoes(bord);
      for (const i of gaan) {
        const e = stukke[i];
        bord[i] = 0;
        stukke[i] = null;
        e.classList.add("weg");
        later(() => e.remove(), 800);
      }
      later(() => {
        klaar = false;
        kiesVolgende();
        wysVolgende();
        beskryf();
        sê(W.cleared);
      }, 820);
    }, 1100);
  }

  function op() {
    terug.disabled = help.disabled = true;
    sê(W.lost);
    pof(W.paff, "duiwel");
    speel([["paf"]], { lyn: "storie" });
    haalWeg = verloor({ raam, teks: W.lost, knop: W.retry, weer: () => begin(vlak) });
  }

  function gaanTerug() {
    if (besig) besig();
    const g = geskiedenis.pop();
    if (!g) return;
    tydhouers.forEach(clearTimeout);
    klaar = false;
    ({ bord, volgende, hoogste, hoesOor } = g);
    tel.stel(hoesOor);
    teken();
    sê(W.undone);
  }

  // Kyk drie waaie vooruit en wys net die rigting; die kind waai self.
  function wenk() {
    if (besig) besig();
    if (klaar) return;
    const waarde = (b) => leë(b).length + b.reduce((s, w) => s + (w > 0 ? w * w * 0.15 : 0), 0);
    const diep = (b, d) => (d ? Math.max(-9, ...Object.keys(RIGTINGS).map((r) => waai(b, n, r)).filter(Boolean).map((u) => diep(u.bord, d - 1))) : waarde(b));
    let beste = null, top = -Infinity;
    for (const r of Object.keys(RIGTINGS)) {
      const u = waai(bord, n, r);
      if (!u) continue;
      const b = [...u.bord];
      if (volgende && !b[volgende.i]) b[volgende.i] = volgende.w;
      const v = diep(b, 2) + u.nuwes.length;
      if (v > top) { top = v; beste = r; }
    }
    if (!beste) return;
    raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" }); // op ’n klein skerm staan die knoppie onder die lug
    lug.querySelector(".windwys")?.remove();
    const p = el("div", { class: `windwys ${beste}` });
    p.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PYLE[beste]}"/></svg>`;
    lug.append(p);
    sê(W.try_to[beste]);
  }

  function einde() {
    klaar = true;
    volgende = null;
    beskryf();
    [...leer.children].forEach((li) => li.classList.add("aan"));
    lug.classList.add("klaar");
    lug.append(el("img", { class: "honderd", src: prent(DOEL), alt: W.hundred }));
    sê(W.done);
    raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
    later(() => { pof(W.cough, "duiwel"); speel([["uche"]], { lyn: "storie" }); }, 1600);
    const i = ORDE.indexOf(vlak) + 1;
    if (ORDE[i]) stelIkoon(groot, "volgende", vul(W.harder, NAAM[ORDE[i]]), i + 1); else stelIkoon(groot, "oor", W.again);
    groot.onclick = () => begin(ORDE[i] ?? vlak);
    groot.hidden = false;
    pyle.hidden = help.hidden = terug.hidden = oor.hidden = true;
  }

  function begin(v) {
    tydhouers.forEach(clearTimeout);
    tydhouers = [];
    besig = null;
    haalWeg?.();
    vlak = v;
    hoesOor = HOESTE[v];
    tel.begin(hoesOor);
    help.disabled = false;
    n = VLAKKE[v].n;
    bord = Array(n * n).fill(0);
    for (const i of VLAKKE[v].berge) bord[i] = -1;
    for (let k = 0; k < 2; k++) bord[ri(leë(bord))] = 1;
    hoogste = 1;
    geskiedenis = [];
    klaar = false;
    kiesVolgende();
    raam.classList.add("wolkvee");
    raam.querySelector(".vlakke")?.remove();
    lug.classList.remove("klaar");
    lug.setAttribute("role", "group");
    lug.tabIndex = 0;
    pyle.hidden = help.hidden = terug.hidden = oor.hidden = ry.hidden = leer.hidden = false;
    groot.hidden = true;
    teken();
    sê(W.begin[v]);
    raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
  }

  // ’n Prentjie van die bord by elke knoppie, sodat ’n kind wat nog nie lees nie ook kan kies.
  function klein({ n: g, berge }) {
    const w = { 4: [[12, 1], [13, 1], [3, 3], [7, 2]], 3: [[6, 1], [7, 1], [2, 3], [5, 2]] }[g];
    return `<svg viewBox="0 0 ${g} ${g}" aria-hidden="true">${Array.from({ length: g * g }, (_, i) => `<rect x="${(i % g) + 0.05}" y="${Math.floor(i / g) + 0.05}" width=".9" height=".9" rx=".18" fill="#6fa3da"/>`).join("")}${berge.map((i) => `<image href="${adres("spelberg")}" x="${(i % g) + 0.05}" y="${Math.floor(i / g) + 0.05}" width=".9" height=".9"/>`).join("")}${w.map(([i, s]) => `<image href="${prent(s)}" x="${(i % g) + 0.06}" y="${Math.floor(i / g) + 0.06}" width=".88" height=".88"/>`).join("")}</svg>`;
  }
  function kies() {
    tydhouers.forEach(clearTimeout);
    besig = null;
    haalWeg?.();
    tel.weg();
    vlak = null;
    lug.replaceChildren();
    raam.classList.remove("wolkvee");
    raam.querySelector(".vlakke")?.remove();
    raam.append(el("div", { class: "vlakke", role: "group", "aria-label": W.pick }, ...ORDE.map((v, i) => {
      const b = el("button", { type: "button" });
      b.innerHTML = klein(VLAKKE[v]);
      b.setAttribute("aria-label", NAAM[v]);
      b.append(sterre(i + 1));
      b.addEventListener("click", () => begin(v));
      return b;
    })));
    pyle.hidden = ry.hidden = leer.hidden = groot.hidden = true;
    sê(W.start);
  }

  let van = null;
  raam.addEventListener("pointerdown", (ev) => { if (ev.isPrimary && vlak) van = [ev.clientX, ev.clientY]; });
  raam.addEventListener("pointermove", (ev) => {
    if (!van || !ev.isPrimary) return;
    const x = ev.clientX - van[0], y = ev.clientY - van[1];
    if (Math.max(Math.abs(x), Math.abs(y)) < 26) return;
    van = null; // een vee is een windstoot
    skuif(Math.abs(x) > Math.abs(y) ? (x > 0 ? "regs" : "links") : y > 0 ? "af" : "op");
  });
  for (const s of ["pointerup", "pointercancel", "pointerleave"]) raam.addEventListener(s, () => { van = null; });
  raam.addEventListener("dragstart", (ev) => ev.preventDefault());
  lug.addEventListener("keydown", (ev) => {
    if (!SLEUTELS[ev.key] || !vlak || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    ev.preventDefault();
    skuif(SLEUTELS[ev.key]);
  });
  kies();
}
