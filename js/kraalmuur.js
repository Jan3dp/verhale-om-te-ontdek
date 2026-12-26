// “Pak die kraalmuur”: ’n legkaart van klippe. Sleep ’n klip na die gat, tik om dit te draai, en maak die muur vol.
// Elke muur het ’n oplossing, en Boetie kan altyd een klip inpas. Elke klip wat weer uit moet of nie pas nie, bring die storm nader.
// Is die storm daar, gaan die kinders veilig in die huis in en begin dieselfde muur oor.
import { ikoonknop, stelIkoon, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";
import { el } from "./gedeel.js";
import { klank, speel } from "./klank.js";

const VORMS = {
  k1: ["#"], i2: ["##"], i3: ["###"], l3: ["#.", "##"], o4: ["##", "##"], t4: ["###", ".#."], l4: ["#.", "#.", "##"], j4: [".#", ".#", "##"],
  s4: [".##", "##."], z4: ["##.", ".##"], p5: ["##", "##", "#."], q5: ["##", "##", ".#"], v5: ["#..", "#..", "###"], u5: ["#.#", "###"], w5: ["#..", "##.", ".##"],
};
// k en r: kolomme en rye van die gat. u: hoe groot een blokkie is. klippe: hoeveel los klippe.
const VLAKKE = {
  maklik: { k: 4, r: 3, u: 64, klippe: 4, vorms: ["i2", "i3", "l3", "o4", "i3", "l3"], lyne: true },
  medium: { k: 4, r: 4, u: 58, klippe: 5, vorms: ["i2", "i3", "l3", "o4", "t4", "l4", "j4", "s4", "z4"] },
  moeilik: { k: 5, r: 5, u: 50, klippe: 6, vorms: ["i3", "l3", "o4", "t4", "l4", "j4", "s4", "z4", "p5", "q5", "v5", "u5", "w5"] },
};
const STORM = { maklik: 4, medium: 6, moeilik: 8 }; // so baie foute voor die storm daar is
const ORDE = Object.keys(VLAKKE);
const BREED = 400, MUURBO = 156, NS = "http://www.w3.org/2000/svg";
const beweeg = () => document.documentElement.dataset.beweging !== "af";
const skommel = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Al die draaie van elke vorm: die blokkies [ry, kolom], hoogte en breedte. Gelyke draaie deel ’n prent.
const DRAAIE = Object.fromEntries(Object.entries(VORMS).map(([naam, v]) => {
  const uit = [], sien = new Map();
  let q = v.map((r) => [...r]);
  for (let d = 0; d < 4; d++) {
    const s = q.map((r) => r.join("")).join("/");
    if (!sien.has(s)) sien.set(s, d);
    uit.push({ prent: `${naam}-${sien.get(s)}`, h: q.length, b: q[0].length, sel: q.flatMap((r, y) => r.flatMap((c, x) => (c === "#" ? [[y, x]] : []))) });
    q = q[0].map((_, x) => q.map((r) => r[x]).reverse());
  }
  return [naam, uit];
}));
const eie = (naam) => DRAAIE[naam].map((_, d) => d).filter((d) => DRAAIE[naam][d].prent.endsWith(`-${d}`));

/** Vul ’n oop rooster met die gegewe klippe. Gee [{i, d, r, k}] of null. */
function losOp(oop, klippe) {
  const vry = new Set(oop), uit = [];
  const nommer = [...oop].sort((a, b) => a - b);
  const stap = (oor) => {
    const c = nommer.find((q) => vry.has(q));
    if (c === undefined) return !oor.length;
    for (const i of oor) {
      for (const d of eie(klippe[i])) {
        const [r0, k0] = DRAAIE[klippe[i]][d].sel[0], r = Math.floor(c / 100) - r0, k = (c % 100) - k0;
        const s = DRAAIE[klippe[i]][d].sel.map(([y, x]) => (r + y) * 100 + k + x);
        if (k < 0 || !s.every((q) => vry.has(q))) continue;
        s.forEach((q) => vry.delete(q));
        uit.push({ i, d, r, k });
        if (stap(oor.filter((j) => j !== i))) return true;
        uit.pop();
        s.forEach((q) => vry.add(q));
      }
    }
    return false;
  };
  return stap(klippe.map((_, i) => i)) ? uit : null;
}
const rooster = (r, k) => Array.from({ length: r * k }, (_, i) => Math.floor(i / k) * 100 + (i % k));
/** Kies lukraak klippe wat presies in die gat pas. */
function nuweMuur({ k, r, klippe, vorms }) {
  const oop = rooster(r, k);
  for (;;) {
    const keuse = skommel(vorms).slice(0, klippe);
    if (keuse.reduce((n, v) => n + DRAAIE[v][0].sel.length, 0) !== oop.length) continue;
    const plan = losOp(oop, keuse);
    if (plan) return { keuse, plan };
  }
}

export function kraalmuur({ W: stap, raam, plek, adres, sê }) {
  const groot = ikoonknop("oor", "", null, "groot");
  groot.hidden = true;
  let doen = null;
  groot.addEventListener("click", () => doen?.());
  const k = { raam, adres, sê, klaar: sê, bord: el("div", { class: "spelbord" }), knop: (t, w) => { groot.hidden = !t; if (t) stelIkoon(groot, "oor", t); doen = w; } };
  let storm = 0, haalWeg = null, lugdonker = null;
  const tel = meter({ raam, plek, label: stap.time, ikoon: "storm" });
  let V, vlak, u, x0, y0, H, klippe, svg, laagLos, laagMuur, spook, klaar, ligste, gevat = null;
  k.raam.append(k.bord);
  const help = ikoonknop("help", stap.help), weer = ikoonknop("oor", stap.restart), ander = ikoonknop("vlak", stap.other);
  const ry = el("div", { class: "pypry" });
  plek.append(groot, ry);

  const maak = (tag, a = {}, ...kinders) => {
    const e = document.createElementNS(NS, tag);
    for (const [n, w] of Object.entries(a)) e.setAttribute(n, w);
    e.append(...kinders);
    return e;
  };
  // Elke klipprent is 112 beeldpunte per blokkie, met ’n rand van 14 vir die skaduwee.
  const klipbeeld = (vorm, d, e) => {
    const q = DRAAIE[vorm][d], rand = (e * 14) / 112;
    return maak("image", { href: k.adres(`klip-${q.prent}`), x: -(q.b * e) / 2 - rand, y: -(q.h * e) / 2 - rand, width: q.b * e + 2 * rand, height: q.h * e + 2 * rand });
  };
  function prentjie(v) {
    const { k: n, r } = VLAKKE[v], s = maak("svg", { viewBox: "-5 -5 110 110", "aria-hidden": "true" }), { keuse, plan } = nuweMuur(VLAKKE[v]), e = 100 / n;
    for (const p of plan) {
      const q = DRAAIE[keuse[p.i]][p.d];
      s.append(maak("g", { transform: `translate(${(p.k + q.b / 2) * e} ${(p.r + q.h / 2) * e + (100 - r * e) / 2})` }, klipbeeld(keuse[p.i], p.d, e)));
    }
    return s;
  }

  function kies(ev) {
    haalWeg?.();
    tel.weg();
    ry.hidden = true;
    k.raam.classList.remove("hoog");
    k.raam.style.aspectRatio = "1";
    k.raam.style.removeProperty("--v");
    const knoppies = el("div", { class: "vlakke", role: "group", "aria-label": stap.pick }, ...ORDE.map((v, i) => {
      const b = el("button", { type: "button" });
      b.setAttribute("aria-label", stap.levels[v].label);
      b.append(prentjie(v), sterre(i + 1));
      b.addEventListener("click", (e) => { begin(v); if (e.detail === 0) klippe[0].g.focus({ preventScroll: true }); });
      return b;
    }));
    k.bord.replaceChildren(el("img", { class: "agterprent muurkeuse", src: k.adres("muur-kinders"), alt: "" }), knoppies);
    k.knop(null);
    k.sê(stap.start);
    if (!ev) return;
    k.raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
    if (ev.detail === 0) knoppies.firstChild.focus({ preventScroll: true });
  }

  // ---- Teken ----
  function vasteMuur(laag) {
    // Die klippe om die gat is dieselfde prente, bietjie donkerder, en lê vas.
    const links = Math.ceil(x0 / u), van = -links, tot = V.k + links, vol = new Set();
    for (let r = -1; r <= V.r; r++) for (let c = van; c < tot; c++) if (r >= 0 && r < V.r && c >= 0 && c < V.k) vol.add(`${r},${c}`);
    for (let r = -1; r <= V.r; r++) {
      for (let c = van; c < tot; c++) {
        if (vol.has(`${r},${c}`)) continue;
        const vorm = skommel([["i2", 0], ["i2", 0], ["l3", 0], ["l3", 1], ["l3", 2], ["i3", 0], ["o4", 0], ["i2", 1]]).concat([["k1", 0]]).find(([v, d]) =>
          DRAAIE[v][d].sel.every(([y, x]) => { const [y0_, x0_] = DRAAIE[v][d].sel[0]; const a = r + y - y0_, b = c + x - x0_; return a <= V.r && b >= van && b < tot && !vol.has(`${a},${b}`); }));
        const q = DRAAIE[vorm[0]][vorm[1]], bk = c - q.sel[0][1];
        q.sel.forEach(([y, x]) => vol.add(`${r + y},${bk + x}`));
        laag.append(maak("g", { transform: `translate(${x0 + (bk + q.b / 2) * u} ${y0 + (r + q.h / 2) * u})` }, klipbeeld(vorm[0], vorm[1], u)));
      }
    }
  }
  function teken() {
    x0 = (BREED - V.k * u) / 2;
    y0 = MUURBO + u;
    const onder = y0 + (V.r + .62) * u, gapB = V.k * u, gapH = V.r * u;
    H = onder + (klippe.length > 4 ? 184 : 112);
    k.raam.style.aspectRatio = `${BREED} / ${H}`;
    k.raam.style.setProperty("--v", String(BREED / H));
    svg = maak("svg", { class: "muurbord", viewBox: `0 0 ${BREED} ${H}`, role: "group", "aria-label": stap.board });
    svg.innerHTML = `<defs><linearGradient id="km-lug" x2="0" y2="1"><stop offset=".6" stop-color="#1c140c" stop-opacity="0"/><stop offset="1" stop-color="#1c140c" stop-opacity=".55"/></linearGradient>
<linearGradient id="km-gat" x2="0" y2="1"><stop stop-color="#120b06" stop-opacity=".72"/><stop offset=".35" stop-color="#120b06" stop-opacity=".3"/><stop offset="1" stop-color="#120b06" stop-opacity=".42"/></linearGradient>
<clipPath id="km-knip"><rect x="${x0 - 4}" y="${y0 - 4}" width="${gapB + 8}" height="${gapH + 8}"/></clipPath></defs>
<image href="${k.adres("muur-kinders")}" y="-10" width="400" height="240"/><g class="muurkoei"><image href="${k.adres("koei-bles")}" x="-552" y="${MUURBO - 72}" width="290" height="184" transform="scale(-1 1)"/></g>
<rect class="stormlug" y="-10" width="400" height="${MUURBO + 20}" fill="#0b1622"/><rect y="${MUURBO - 40}" width="400" height="60" fill="url(#km-lug)"/>
<rect y="${MUURBO + 10}" width="400" height="${onder - MUURBO - 10}" fill="#2a1e14"/>
<g clip-path="url(#km-knip)"><image href="${k.adres("muur-kraal")}" x="${x0 - 10}" y="${y0 - 6}" width="${gapB + 20}" height="${gapH + 12}" preserveAspectRatio="xMidYMid slice"/>
<g class="gatkoei"><image href="${k.adres("koei-bont")}" x="${200 - gapH * 2.0}" y="${y0 + gapH * .2}" width="${gapH * 2.28}" height="${gapH * 1.45}"/></g>
<rect x="${x0 - 4}" y="${y0 - 4}" width="${gapB + 8}" height="${gapH + 8}" fill="url(#km-gat)"/></g>`;
    lugdonker = svg.querySelector(".stormlug");
    lugdonker.style.opacity = 0;
    const vaste = maak("g", { class: "vaste" });
    vasteMuur(vaste);
    const gras = maak("svg", { y: onder - 14, width: BREED, height: H - onder + 14, viewBox: `0 0 750 ${((H - onder + 14) * 750) / BREED}`, preserveAspectRatio: "xMidYMin slice" }, maak("image", { href: k.adres("muur-gras"), width: 750, height: 420 }));
    const lyne = maak("g", { class: "muurlyne" });
    if (V.lyne) {
      for (const p of klippe.plan) {
        const sel = new Set(DRAAIE[klippe[p.i].vorm][p.d].sel.map(([y, x]) => `${y + p.r},${x + p.k}`));
        let d = "";
        for (const s of sel) {
          const [r, c] = s.split(",").map(Number), X = x0 + c * u, Y = y0 + r * u;
          if (!sel.has(`${r - 1},${c}`)) d += `M${X} ${Y}h${u}`;
          if (!sel.has(`${r + 1},${c}`)) d += `M${X} ${Y + u}h${u}`;
          if (!sel.has(`${r},${c - 1}`)) d += `M${X} ${Y}v${u}`;
          if (!sel.has(`${r},${c + 1}`)) d += `M${X + u} ${Y}v${u}`;
        }
        lyne.append(maak("path", { d }));
      }
    } else for (const c of rooster(V.r, V.k)) lyne.append(maak("circle", { cx: x0 + ((c % 100) + .5) * u, cy: y0 + (Math.floor(c / 100) + .5) * u, r: 3 }));
    spook = maak("g", { class: "klipspook" });
    laagMuur = maak("g", {});
    laagLos = maak("g", {});
    svg.append(vaste, gras, maak("rect", { y: onder - 14, width: BREED, height: 26, fill: "url(#km-gat)", opacity: .5 }), lyne, spook, laagMuur, laagLos);
    k.bord.replaceChildren(svg);
    // Die los klippe lê in een of twee rye op die gras.
    const twee = klippe.length > 4, bo = twee ? Math.ceil(klippe.length / 2) : klippe.length;
    ligste = (twee ? 82 : 88) / (3 * u);
    skommel(klippe.map((_, i) => i)).forEach((i, n) => {
      const ryN = n < bo ? 0 : 1, inRy = ryN ? klippe.length - bo : bo;
      klippe[i].tuis = [((n - ryN * bo) + .5) * (BREED / inRy), onder + (twee ? 48 + ryN * 87 : 54)];
    });
    klippe.forEach((s) => {
      s.draai = maak("g", { class: "klipdraai" });
      s.raak = maak("rect", { class: "klipraak", rx: 10 });
      s.g = maak("g", { class: "klip", role: "button", tabindex: "0" }, s.raak, s.draai);
      s.g.addEventListener("pointerdown", (e) => vat(s, e));
      s.g.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false }); // anders rol die blad onder die klip
      s.g.addEventListener("keydown", (e) => sleutel(s, e));
      s.g.addEventListener("click", (e) => { if (e.detail === 0 && !e.pointerType) draai(s); }); // skermlesers
      laagLos.append(s.g);
      wys(s);
    });
  }
  const vorm = (s) => DRAAIE[s.vorm][s.d];
  const sit = (s, x, y, skaal) => { s.x = x; s.y = y; s.g.style.transform = `translate(${x}px, ${y}px) scale(${skaal})`; };
  function wys(s, isDraai) {
    const q = vorm(s);
    s.draai.replaceChildren(klipbeeld(s.vorm, s.d, u));
    if (isDraai && beweeg()) s.draai.animate([{ transform: "rotate(-90deg)" }, { transform: "none" }], { duration: 220, easing: "ease-out" });
    const m = s.plek ? 0 : Math.max(0, 1.5 / 1 * u - (q.b * u) / 2); // op die gras is die raakplek ’n ruim vierkant
    const mh = s.plek ? 0 : Math.max(0, 1.5 * u - (q.h * u) / 2);
    for (const [n, w] of [["x", -(q.b * u) / 2 - m], ["y", -(q.h * u) / 2 - mh], ["width", q.b * u + 2 * m], ["height", q.h * u + 2 * mh]]) s.raak.setAttribute(n, w);
    s.g.classList.toggle("in", !!s.plek);
    if (s.plek) sit(s, x0 + (s.plek.k + q.b / 2) * u, y0 + (s.plek.r + q.h / 2) * u, 1);
    else sit(s, ...s.tuis, ligste);
    s.g.setAttribute("aria-label", stap.stone.replace("{n}", klippe.indexOf(s) + 1).replace("{t}", s.plek ? stap.placed : stap.loose));
  }

  // ---- Reëls ----
  const bedek = (s, p) => vorm(s).sel.map(([y, x]) => (y + p.r) * 100 + x + p.k);
  function pas(s, p) {
    const q = vorm(s);
    if (p.r < 0 || p.k < 0 || p.r + q.h > V.r || p.k + q.b > V.k) return false;
    const vol = new Set(klippe.filter((o) => o !== s && o.plek).flatMap((o) => bedek(o, o.plek)));
    return bedek(s, p).every((c) => !vol.has(c));
  }
  const plekke = (s) => rooster(V.r, V.k).map((c) => ({ r: Math.floor(c / 100), k: c % 100 })).filter((p) => pas(s, p));
  /** Die naaste oop plek vir die klip se middelpunt, of null as dit te ver is. */
  function naaste(s, x, y, ver = .95) {
    const q = vorm(s);
    let beste = null, min = ver * u;
    for (const p of plekke(s)) {
      const a = Math.hypot(x0 + (p.k + q.b / 2) * u - x, y0 + (p.r + q.h / 2) * u - y);
      if (a < min) { min = a; beste = p; }
    }
    return beste;
  }
  /** Een fout: die lug word donkerder. */
  function nader() {
    tel.stel(storm -= 1);
    lugdonker.style.opacity = String(0.62 * (1 - storm / STORM[vlak]));
  }
  function stormHier() {
    if (klaar || storm > 0) return;
    klaar = true;
    ry.replaceChildren(ander);
    speel([["wind"]], { lyn: "muur" });
    k.sê(stap.lost);
    haalWeg = verloor({ raam, teks: stap.lost, knop: stap.retry, weer: () => begin(vlak, true) });
  }
  function skadu(s, p) {
    spook.replaceChildren(...(p ? bedek(s, p).map((c) => maak("rect", { x: x0 + (c % 100) * u + 1, y: y0 + Math.floor(c / 100) * u + 1, width: u - 2, height: u - 2, rx: 8 })) : []));
  }
  function neer(s, p, hulp) {
    s.plek = p;
    laagMuur.append(s.g);
    s.g.classList.remove("vas");
    wys(s);
    klank.stamp(.8);
    const oor = klippe.filter((o) => !o.plek).length;
    if (!oor) return heel();
    k.sê(hulp ? stap.helped : (oor === 1 ? stap.last : stap.fits));
  }
  function los(s) {
    s.plek = null;
    laagLos.append(s.g);
    s.g.classList.remove("vas");
    wys(s);
  }
  function draai(s) {
    if (klaar) return;
    const was = s.plek, [x, y] = [s.x, s.y];
    s.plek = null;
    s.d = (s.d + 1) % 4;
    klank.klik();
    s.plek = was && naaste(s, x, y, .8);
    if (was && !s.plek) laagLos.append(s.g);
    wys(s, true);
    if (was) { nader(); stormHier(); }
  }

  // ---- Vinger en sleutelbord ----
  const punt = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) * BREED) / r.width, ((e.clientY - r.top) * H) / r.height]; };
  function vat(s, e) {
    if (klaar || gevat || e.button > 0) return;
    e.preventDefault();
    const [px, py] = punt(e);
    gevat = { s, id: e.pointerId, px, py, was: s.plek, sleep: false, op: e.pointerType === "mouse" ? 0 : 34 };
    try { svg.setPointerCapture(e.pointerId); } catch { /* reeds los */ }
    svg.onpointermove = skuif;
    svg.onpointerup = laat;
    svg.onpointercancel = laat;
  }
  function skuif(e) {
    if (e.pointerId !== gevat?.id) return;
    const [x, y] = punt(e), { s } = gevat;
    if (!gevat.sleep) {
      if (Math.hypot(x - gevat.px, y - gevat.py) < 7) return;
      gevat.sleep = true;
      gevat.dx = s.plek ? s.x - gevat.px : 0;
      gevat.dy = s.plek ? s.y - gevat.py : 0;
      if (s.plek) nader();
      s.plek = null;
      laagLos.append(s.g);
      s.g.classList.add("vas");
      klank.skrop(.7);
    }
    const X = Math.max(20, Math.min(BREED - 20, x + gevat.dx)), Y = Math.max(20, Math.min(H - 20, y + gevat.dy - gevat.op));
    sit(s, X, Y, 1);
    gevat.p = naaste(s, X, Y);
    skadu(s, gevat.p);
  }
  function laat(e) {
    if (e.pointerId !== gevat?.id) return;
    const { s, sleep, p, was } = gevat;
    gevat = null;
    skadu(s, null);
    if (e.type === "pointercancel") { if (was && !s.plek) neer(s, was); else if (!s.plek) los(s); return; }
    if (!sleep) return draai(s);
    if (p) { neer(s, p); return stormHier(); }
    const inMuur = s.y > y0 - u / 2 && s.y < y0 + (V.r + .3) * u;
    los(s);
    if (inMuur) { k.sê(stap.nofit); klank.klik(); if (!was) nader(); }
    stormHier();
  }
  function sleutel(s, e) {
    if (klaar) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draai(s); return; }
    const rig = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (rig) {
      e.preventDefault();
      const nou = s.plek && s.plek.r * 100 + s.plek.k;
      const lys = plekke(s);
      if (!lys.length) return k.sê(stap.nofit);
      const i = lys.findIndex((p) => p.r * 100 + p.k === nou);
      neer(s, lys[i < 0 ? (rig > 0 ? 0 : lys.length - 1) : (i + rig + lys.length) % lys.length]);
      s.g.focus({ preventScroll: true });
    } else if ((e.key === "Backspace" || e.key === "Delete" || e.key === "Escape") && s.plek) { e.preventDefault(); los(s); s.g.focus({ preventScroll: true }); }
  }

  /** Boetie pas een klip in. As die klippe wat lê niks meer toelaat nie, haal hy eers uit wat in die pad is. */
  function boetie() {
    if (klaar) return;
    const losse = klippe.filter((s) => !s.plek), vol = new Set(klippe.filter((s) => s.plek).flatMap((s) => bedek(s, s.plek)));
    let plan = losOp(rooster(V.r, V.k).filter((c) => !vol.has(c)), losse.map((s) => s.vorm))?.map((p) => ({ ...p, s: losse[p.i] }));
    let uitgehaal = false;
    if (!plan) {
      plan = klippe.plan.map((p) => ({ ...p, s: klippe[p.i] }));
      const reg = (p) => p.s.plek && p.s.plek.r === p.r && p.s.plek.k === p.k && vorm(p.s).prent === DRAAIE[p.s.vorm][p.d].prent;
      for (const p of plan) if (p.s.plek && !reg(p)) { los(p.s); uitgehaal = true; }
      plan = plan.filter((p) => !reg(p));
    }
    const p = plan[0];
    p.s.d = p.d;
    neer(p.s, { r: p.r, k: p.k }, true);
    if (uitgehaal && !klaar) k.sê(stap.moved);
  }

  function heel() {
    klaar = true;
    svg.classList.add("heel");
    klippe.forEach((s) => { s.g.setAttribute("tabindex", "-1"); s.g.setAttribute("aria-disabled", "true"); });
    ry.replaceChildren(ander);
    const volgende = ORDE[ORDE.indexOf(vlak) + 1];
    if (volgende) ry.prepend(ikoonknop("volgende", `${stap.harder} ${stap.levels[volgende].label}`, () => begin(volgende), "groot", ORDE.indexOf(volgende) + 1));
    speel([["helder"], ["moe"]], { lyn: "muur", wag: .25 });
    k.klaar(stap.done);
    k.raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
    if (volgende) ry.lastChild.before(ikoonknop("oor", stap.again, () => begin(vlak)));
    else k.knop(stap.again, () => begin(vlak));
  }
  function begin(v, dieselfde) {
    vlak = v;
    V = VLAKKE[v];
    u = V.u;
    klaar = false;
    gevat = null;
    haalWeg?.();
    storm = STORM[v];
    tel.begin(storm);
    if (!dieselfde) {
      const { keuse, plan } = nuweMuur(V);
      klippe = keuse.map((naam) => ({ vorm: naam }));
      klippe.plan = plan;
      // Maklik: net een klip lê skeef. Anders lê almal hoe hulle wil.
      const skeef = skommel(plan.filter((p) => eie(keuse[p.i]).length > 1))[0];
      for (const p of plan) klippe[p.i].begin = V.lyne ? (p === skeef ? (p.d + 3) % 4 : p.d) : Math.floor(Math.random() * 4);
    }
    klippe.forEach((s) => { s.d = s.begin; s.plek = null; });
    k.raam.classList.add("hoog");
    ry.hidden = false;
    ry.replaceChildren(help, weer, ander);
    teken();
    k.knop(null);
    k.sê(stap.levels[v].start);
    if (!dieselfde) k.raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
  }
  help.addEventListener("click", boetie);
  weer.addEventListener("click", () => begin(vlak, true));
  ander.addEventListener("click", kies);
  kies();
}
