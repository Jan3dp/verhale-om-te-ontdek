// “Verby die soldate”: De Wet ry deur die paadjies teen die berg, kry sy manne en bring hulle bo uit.
// ’n Soldaat vang jou net as hy by jou uitkom. Dan gaan jy terug na die laaste bos, en jy hou al jou manne. Die derde keer is dit verby en begin dieselfde berg van voor af.
// Die berge (soldateberge.js) is vooraf gemaak en getoets met gereedskap/christiaan-de-wet/2_berge.js: elkeen kan altyd klaargemaak word.
import { el } from "./gedeel.js";
import { klank } from "./klank.js";
import { BERGE } from "./soldateberge.js";
import { ikoonknop, stelIkoon, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";

// k, r: kolomme en rye. loop, sold: blokkies per sekonde. eie: die soldate loop net as jy loop. volg, sien: hoe vinnig ’n soldaat jaag en hoe ver hy kyk.
export const VLAKKE = {
  eie: { berge: "maklik", k: 9, r: 13, loop: 3, sold: 1.2, sien: 1, eie: true },
  maklik: { berge: "maklik", k: 9, r: 13, loop: 3, sold: 1.2, sien: 1 },
  medium: { berge: "medium", k: 11, r: 15, loop: 3.4, sold: 1.8, sien: 2 },
  moeilik: { berge: "moeilik", k: 11, r: 15, loop: 3.8, sold: 1.9, sien: 4, volg: 2.9 },
};
export const KANSE = 3;
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const beweeg = () => document.documentElement.dataset.beweging !== "af";

/** Die reëls, sonder enige tekening. sê(sleutel, getal) kry ’n boodskap; hoor(naam) ’n klank. */
export function maakSpel(vlak, b, sê = () => {}, hoor = () => {}) {
  const v = VLAKKE[vlak], { k, r } = v;
  const oop = [...b.oop].map((x) => x === "1"), bosse = new Set(b.bosse), PAD = b.wagte[0].length - 1;
  const id = (x, y) => y * k + x, XY = (c) => [c % k, Math.floor(c / k)];
  const stapNa = (c, d) => { const [x, y] = XY(c), a = x + D[d][0], e = y + D[d][1]; return a < 0 || e < 0 || a >= k || e >= r || !oop[id(a, e)] ? -1 : id(a, e); };
  const bure = (c) => [0, 1, 2, 3].map((d) => stapNa(c, d)).filter((x) => x >= 0);
  const rigting = (a, c) => D.findIndex(([x, y]) => c === a + x + y * k);
  function roete(van, na) { // die kortste pad
    const uit = new Map([[van, -1]]), q = [van];
    for (const c of q) { if (c === na) break; for (const n of bure(c)) if (!uit.has(n)) { uit.set(n, c); q.push(n); } }
    const p = [];
    for (let c = na; c !== -1; c = uit.get(c)) p.unshift(c);
    return p;
  }
  function sig(c, d, ver) { const uit = [c]; for (let i = 0; i < ver; i++) { c = stapNa(c, d); if (c < 0 || bosse.has(c)) break; uit.push(c); } return uit; }

  const s = { v, k, r, oop, bosse, einde: b.einde, XY, roete, c: b.begin, n: b.begin, p: 0, d: 0, kant: 1, wil: -1, pad: [], spoor: [XY(b.begin)], bos: b.begin,
    manne: b.manne.map((c, i) => ({ c, by: 0, i })), klaar: false, verloor: false, pouse: false, terug: 0, stil: 0, gevang: 0, loop: 0,
    wagte: b.wagte.map((w) => ({ w, i: 0, op: 1, c: w[0], n: w[0], p: 0, d: rigting(w[0], w[1]), kant: 1, rus: 0, agter: 0, tuis: null })) };
  const plek = (o) => { const [x, y] = XY(o.c), [a, e] = XY(o.n); return [x + (a - x) * o.p, y + (e - y) * o.p]; };
  const oorManne = () => s.manne.filter((m) => !m.by).length;
  const inBos = () => { const [x, y] = plek(s); return bosse.has(id(Math.round(x), Math.round(y))); };
  const kyk = (o) => { if (o.d === 1) o.kant = 1; else if (o.d === 3) o.kant = -1; }; // op en af hou hy die kant waarna hy laas gekyk het

  function volgende() { // De Wet is presies op ’n blokkie: waarheen nou?
    let n = -1;
    if (s.pad.length) n = s.pad.shift();
    else if (s.wil >= 0 && stapNa(s.c, s.wil) >= 0) { n = stapNa(s.c, s.wil); s.d = s.wil; s.wil = -1; s.reguit = true; }
    else if (s.reguit && !bosse.has(s.c)) n = stapNa(s.c, s.d);
    if (n === b.einde && oorManne()) { sê("wag", oorManne()); n = -1; }
    if (n < 0 || rigting(s.c, n) < 0) { s.reguit = false; s.pad = []; return false; }
    s.d = rigting(s.c, n);
    kyk(s);
    s.n = n;
    return true;
  }
  function aankoms() {
    s.c = s.n;
    s.p = 0;
    if (bosse.has(s.c)) { if (s.bos !== s.c) hoor("ritsel"); s.bos = s.c; }
    const m = s.manne.find((q) => !q.by && q.c === s.c);
    if (m) {
      m.by = s.manne.filter((q) => q.by).length + 1;
      sê(oorManne() ? "man" : "almal", oorManne());
      hoor("man");
    }
    if (s.c === b.einde) { s.klaar = true; sê("klaar"); hoor("klaar"); }
  }
  function loopWag(w, dt) {
    if (w.rus > 0) { w.rus -= dt; return; }
    let oorbly = (w.agter > 0 ? v.volg : v.sold) * dt;
    w.agter = Math.max(0, w.agter - dt);
    while (oorbly > 0) {
      if (w.c === w.n) {
        let n;
        if (w.agter > 0) {
          n = roete(w.c, s.c)[1];
          if (n === undefined || n === b.einde) return;
          w.tuis = true;
        } else if (w.tuis) { // terug na die naaste plek op sy patrollie
          const j = w.w.map((c, i) => [roete(w.c, c).length, i]).sort((a, e) => a[0] - e[0])[0];
          if (j[0] === 1) { w.tuis = null; w.i = j[1]; w.op = w.i === PAD ? -1 : 1; continue; }
          n = roete(w.c, w.w[j[1]])[1];
        } else {
          if ((w.i === PAD && w.op > 0) || (w.i === 0 && w.op < 0)) { w.op = -w.op; w.d = rigting(w.c, w.w[w.i + w.op]); kyk(w); w.rus = 0.5; return; }
          w.i += w.op;
          n = w.w[w.i];
        }
        w.n = n;
        w.d = rigting(w.c, n);
        kyk(w);
      }
      const x = Math.min(oorbly, 1 - w.p);
      w.p += x;
      oorbly -= x;
      if (w.p >= 0.9999) { w.c = w.n; w.p = 0; }
    }
  }
  function gesien() {
    if (s.stil > 0 || inBos()) return;
    const [x, y] = plek(s), hier = id(Math.round(x), Math.round(y));
    for (const w of s.wagte) {
      const [a, e] = plek(w), raak = Math.hypot(a - x, e - y) < 0.65;
      if (raak) {
        s.terug = 0.9;
        s.van = [x, y];
        s.gevang += 1;
        s.pad = [];
        s.wil = -1;
        s.reguit = false;
        sê("gevang");
        hoor("gevang");
        return;
      }
      if (v.volg && sig(w.p > 0.5 ? w.n : w.c, w.d, v.sien).includes(hier)) {
        if (!w.agter) sê("sien");
        w.agter = 2.6;
        w.rus = 0;
      }
    }
  }
  function stap(dt) {
    s.loop = 0;
    if (s.pouse || s.klaar || s.verloor) return;
    if (s.terug > 0) {
      s.terug -= dt;
      if (s.terug <= 0 && s.gevang >= KANSE) { s.verloor = true; sê("verloor"); return; }
      if (s.terug <= 0) {
        s.c = s.n = s.bos;
        s.p = 0;
        s.spoor = [XY(s.bos)];
        s.stil = 1;
        for (const w of s.wagte) w.agter = 0;
        sê("veilig");
      }
      return;
    }
    s.stil = Math.max(0, s.stil - dt);
    let oorbly = v.loop * dt, geloop = false;
    if (s.c !== s.n && s.wil >= 0 && !s.pad.length && (s.wil + 2) % 4 === s.d) { // draai dadelik om
      [s.c, s.n] = [s.n, s.c];
      s.p = 1 - s.p;
      s.d = s.wil;
      kyk(s);
      s.wil = -1;
      s.reguit = true;
    }
    while (oorbly > 1e-6 && !s.klaar) {
      if (s.c === s.n && !volgende()) break;
      const x = Math.min(oorbly, 1 - s.p);
      s.p += x;
      oorbly -= x;
      geloop = true;
      if (s.p >= 0.9999) aankoms();
    }
    if (geloop) { s.loop = 1; s.spoor.unshift(plek(s)); if (s.spoor.length > 500) s.spoor.pop(); }
    if (!v.eie || geloop) for (const w of s.wagte) loopWag(w, dt);
    if (!s.klaar) gesien();
  }
  const kan = () => !(s.klaar || s.verloor || s.pouse || s.terug > 0);
  return Object.assign(s, {
    stap, plek, oorManne,
    vee(d) { if (kan()) { s.pad = []; s.wil = d; } },
    tik(x, y) { // na die naaste oop blokkie
      if (!kan()) return;
      let beste = -1, ver = 99;
      oop.forEach((o, i) => { const [a, e] = XY(i), h = o ? Math.hypot(a - x, e - y) : 99; if (h < ver) { ver = h; beste = i; } });
      s.wil = -1;
      s.reguit = false;
      s.pad = roete(s.n, beste).slice(1);
    },
  });
}

const PRENTE = ["ry", "man1", "man2", "man3", "soldaat", "hardloop", "klip1", "klip2", "klip3", "klip4", "klip5", "klip6", "bos1", "bos2", "bos3", "bobbejaan", "grond"];
const KLANK = { ritsel: ["ritsel", 0.5], man: ["runnik", 0.45], gevang: ["hoef", 0.6], klaar: ["perde", 0.6] };

export function soldate({ W: T_, raam, plek: onder, adres, sê }) {
  const doek = el("canvas", { "aria-hidden": "true" }), g = doek.getContext("2d");
  const veld = el("div", { class: "veld", role: "application", tabindex: "0", "aria-label": T_.board }, doek);
  raam.replaceChildren(veld);
  let vlak = beweeg() ? "maklik" : "eie", s, berg, B = 0, H = 0, t = 0, agter = null, tyd = 0;
  const nommer = {}, P = {};
  const tel = meter({ raam, plek: onder, label: T_.chances });
  let haalWeg = null;

  const praat = (sleutel, n) => {
    if (sleutel === "gevang") tel.stel(KANSE - s.gevang);
    if (sleutel === "verloor") {
      haalWeg = verloor({ raam, teks: T_.lost, knop: T_.retry, weer: () => { begin(); veld.focus({ preventScroll: true }); } });
      return sê(T_.lost);
    }
    if (sleutel === "man" || sleutel === "wag") return sê(n === 1 ? T_[`${sleutel}1`] : T_[sleutel].replace("{}", n));
    sê(T_[sleutel]);
    if (sleutel === "klaar") raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
  };
  const hoor = (n) => { const [naam, krag] = KLANK[n]; klank[naam](krag); };

  // ---- Knoppies ----
  const wag = ikoonknop("wag", T_.pause, () => stelPouse(!s.pouse));
  const nog = ikoonknop("volgende", T_.another, () => { nuweBerg(); veld.focus({ preventScroll: true }); }, "groot");
  const oorknop = ikoonknop("oor", T_.restart, () => begin());
  const nuut = ikoonknop("nuut", T_.mountain, nuweBerg);
  const vlakke = Object.keys(VLAKKE).map((n, i) => {
    const b = el("button", { type: "button", "aria-label": T_.levels[n], title: T_.levels[n] }, sterre(i));
    b.addEventListener("click", () => { vlak = n; nuweBerg(); });
    b.dataset.vlak = n;
    return b;
  });
  const ry = el("div", { class: "knopry" }, wag, oorknop, nuut);
  onder.append(nog, ry, el("div", { class: "vlakry", role: "group", "aria-label": T_.pick }, ...vlakke));

  function stelPouse(aan) {
    if (s.klaar || s.verloor) return;
    s.pouse = aan;
    stelIkoon(wag, aan ? "gaan" : "wag", aan ? T_.resume : T_.pause);
    sê(aan ? T_.paused : T_.on);
  }
  function nuweBerg() {
    const lys = BERGE[VLAKKE[vlak].berge];
    nommer[vlak] = ((nommer[vlak] ?? -1) + 1) % lys.length; // die eerste berg is altyd dieselfde, so ’n kind leer hom ken
    berg = lys[nommer[vlak]];
    begin();
  }
  function begin() {
    haalWeg?.();
    s = maakSpel(vlak, berg, praat, hoor);
    tel.begin(KANSE);
    veld.spel = s; // vir toetse
    vlakke.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vlak === vlak)));
    stelIkoon(wag, "wag", T_.pause);
    nog.hidden = true;
    ry.hidden = false;
    raam.style.aspectRatio = `${s.k} / ${s.r}`;
    raam.style.setProperty("--v", String(s.k / s.r));
    sê(T_.starts[vlak] ?? T_.start);
    agter = null;
    maat();
  }

  // ---- Teken ----
  function maat() {
    const d = Math.min(devicePixelRatio || 1, 2);
    B = raam.clientWidth;
    H = raam.clientHeight;
    if (!B || !s) return;
    t = B / s.k;
    if (doek.width !== Math.round(B * d) || doek.height !== Math.round(H * d)) { doek.width = Math.round(B * d); doek.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0);
    agter = null;
    teken();
  }
  const PX = (x) => (x + 0.5) * t, PY = (y) => (y + 0.5) * t;
  /** ’n Figuur met sy voete op die grond. h: hoogte in blokkies. kant -1: spieëlbeeld. */
  function sit(naam, x, y, h, kant = 1, q = g, hop = 0) {
    const b = P[naam];
    if (!b?.naturalWidth) return;
    const hoog = h * t, breed = (hoog * b.naturalWidth) / b.naturalHeight;
    q.save();
    q.translate(PX(x), PY(y) + t * 0.42 - hop * t);
    q.scale(kant, 1);
    q.drawImage(b, -breed / 2, -hoog, breed, hoog);
    q.restore();
  }
  function skadu(x, y, w, q = g) {
    q.fillStyle = "rgb(60 38 16 / .28)";
    q.beginPath();
    q.ellipse(PX(x), PY(y) + t * 0.4, w * t, w * t * 0.3, 0, 0, 7);
    q.fill();
  }
  const kol = (x, y, w, kleur) => { g.fillStyle = kleur; g.beginPath(); g.ellipse(PX(x), PY(y) + t * 0.32, w * t, w * t * 0.5, 0, 0, 7); g.fill(); };
  // Die berg self verander nie; teken hom een keer op ’n doek agter.
  function maakAgter() {
    const c = document.createElement("canvas"), q = c.getContext("2d");
    c.width = doek.width;
    c.height = doek.height;
    q.setTransform(g.getTransform());
    q.fillStyle = "#d9b584";
    q.fillRect(0, 0, B, H);
    if (P.grond?.naturalWidth) for (let y = 0; y < H; y += B) q.drawImage(P.grond, 0, y, B, B);
    q.fillStyle = "rgb(96 74 44 / .2)";
    s.oop.forEach((o, i) => { if (!o) { const [x, y] = s.XY(i); q.fillRect(x * t - 0.5, y * t - 0.5, t + 1, t + 1); } });
    s.oop.forEach((o, i) => {
      if (o) return;
      const [x, y] = s.XY(i), lot = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
      skadu(x, y, 0.55, q);
      sit(`klip${1 + Math.floor(lot * 6)}`, x + (lot - 0.5) * 0.08, y + 0.03, 0.78 + (lot * 7 % 1) * 0.1, lot > 0.5 ? 1 : -1, q);
    });
    return c;
  }
  function agterop(ver) { // waar iemand is wat so ver agter De Wet loop
    let a = s.spoor[0];
    for (const b of s.spoor) {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d >= ver && d) return [a[0] + (b[0] - a[0]) * (ver / d), a[1] + (b[1] - a[1]) * (ver / d), Math.sign(a[0] - b[0])];
      ver -= d;
      a = b;
    }
    return [...a, 0];
  }
  function uitroep(x, y) {
    const a = PX(x), b = PY(y) - t * 0.95, r = Math.max(10, t * 0.27);
    g.fillStyle = "#fff";
    g.strokeStyle = "#123047";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(a, b, r, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = "#c8402c";
    g.font = `bold ${r * 1.5}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("!", a, b + 1);
  }
  function teken() {
    if (!t) return;
    agter ??= maakAgter();
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(agter, 0, 0);
    g.restore();
    const hop = (f, aan) => (aan && beweeg() ? Math.abs(Math.sin(tyd * 9 + f)) * 0.05 : 0);
    const [ex, ey] = s.XY(s.einde), almal = !s.oorManne();
    if (almal) kol(ex, ey, 0.62 + (beweeg() ? Math.sin(tyd * 4) * 0.05 : 0), "rgb(255 215 102 / .95)");
    for (const m of s.manne) if (!m.by) { const [x, y] = s.XY(m.c); kol(x, y, 0.5, "rgb(255 255 255 / .85)"); }
    // Alles wat staan of loop, van bo na onder, sodat die naaste een voor is.
    const lys = [];
    const by = (y, f) => lys.push([y, f]);
    if (!s.klaar) by(ey, () => sit("bobbejaan", ex, ey, 0.92));
    for (const m of s.manne) if (!m.by) { const [x, y] = s.XY(m.c); by(y, () => sit(`man${1 + (m.i % 3)}`, x, y, 1.02)); }
    let [x, y] = s.plek(s);
    if (s.terug > 0) {
      const [a, b] = s.XY(s.bos), f = beweeg() ? Math.min(1, Math.max(0, 1.2 - s.terug * 1.5)) : 1;
      x = s.van[0] + (a - s.van[0]) * f;
      y = s.van[1] + (b - s.van[1]) * f;
    } else {
      for (const m of s.manne) {
        if (!m.by) continue;
        const [a, b, k] = agterop(0.35 + m.by * 0.55);
        m.kant = k || m.kant || s.kant;
        by(b - 0.01, () => { skadu(a, b, 0.2); sit(`man${1 + (m.i % 3)}`, a, b, 0.82, m.kant, g, hop(m.i * 2, s.loop)); });
      }
    }
    by(y, () => { skadu(x, y, 0.42); sit("ry", x, y, 1.22, s.kant, g, hop(0, s.loop)); });
    for (const b of s.bosse) {
      const [a, c] = s.XY(b);
      by(c + 0.05, () => { g.globalAlpha = Math.hypot(a - x, c - y) < 0.6 ? 0.62 : 1; sit(`bos${1 + (b % 3)}`, a, c + 0.06, 0.92, 1); g.globalAlpha = 1; });
    }
    for (const w of s.wagte) {
      const [a, b] = s.plek(w), jaag = w.agter > 0, loop = !s.pouse && !s.klaar && w.rus <= 0 && (!s.v.eie || s.loop);
      by(b + 0.02, () => { skadu(a, b, 0.22); sit(jaag ? "hardloop" : "soldaat", a, b, 1.08, w.kant, g, hop(w.w[0], loop)); if (jaag) uitroep(a, b); });
    }
    lys.sort((p, q) => p[0] - q[0]).forEach(([, f]) => f());
    if (s.terug > 0) uitroep(x, y);
  }

  // ---- Vee, tik of pyltjies ----
  let af = null;
  veld.addEventListener("pointerdown", (e) => { af = { x: e.clientX, y: e.clientY, op: false }; veld.setPointerCapture(e.pointerId); });
  veld.addEventListener("pointermove", (e) => {
    if (!af) return;
    const x = e.clientX - af.x, y = e.clientY - af.y;
    if (Math.hypot(x, y) < 22) return;
    s.vee(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0);
    af = { x: e.clientX, y: e.clientY, op: true };
  });
  veld.addEventListener("pointerup", (e) => {
    if (af && !af.op) { const q = veld.getBoundingClientRect(); s.tik((e.clientX - q.left) / t - 0.5, (e.clientY - q.top) / t - 0.5); }
    af = null;
  });
  veld.addEventListener("pointercancel", () => { af = null; });
  veld.addEventListener("keydown", (e) => {
    const d = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
    if (d >= 0) { e.preventDefault(); s.vee(d); }
  });

  // ---- Die klok loop net as die speletjie op die skerm is. Is ’n mens weg, staan alles stil en wag. ----
  let raf = 0, vorige = 0, sigbaar = false;
  const slag = (nou) => {
    raf = requestAnimationFrame(slag);
    const dt = Math.min(0.05, (nou - vorige) / 1000);
    vorige = nou;
    tyd += dt;
    const was = s.klaar;
    s.stap(dt);
    teken();
    if (s.klaar && !was) { ry.hidden = true; nog.hidden = false; }
  };
  const loop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (sigbaar && !document.hidden) { vorige = performance.now(); raf = requestAnimationFrame(slag); }
  };
  new IntersectionObserver((r) => { sigbaar = r.at(-1).isIntersecting; loop(); }).observe(raam);
  document.addEventListener("visibilitychange", () => { if (document.hidden && s.gevang + s.spoor.length > 1) stelPouse(true); loop(); });
  new ResizeObserver(maat).observe(raam);

  for (const n of PRENTE) {
    P[n] = new Image();
    P[n].addEventListener("load", () => { agter = null; });
    P[n].src = adres(`vs-${n}`);
  }
  nuweBerg();
}
