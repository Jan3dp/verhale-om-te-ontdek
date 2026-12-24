// Klein, vaste effekte bo-oor die prente. Die groot beweging self is in lewend.js.
// ’n Effek kan raakEffek(ev) hê: dit loop by elke aanraking en kan die antwoordteks teruggee.
const html = document.documentElement;
const beweeg = () => html.dataset.beweging !== "af";

function maak(naam, klas) {
  const e = document.createElement(naam);
  e.className = `effek ${klas}`;
  e.setAttribute("aria-hidden", "true");
  return e;
}

// Sneeu wat rustig val. ’n Aanraking laat ’n rukkie meer vlokkies val. Sonder beweging hang hulle stil.
function sneeu() {
  const c = maak("canvas", "sneeuval");
  const g = c.getContext("2d");
  const vlokke = Array.from({ length: 260 }, (_, i) => ({
    x: Math.random(), y: Math.random(), r: 0.0012 + Math.random() ** 2 * 0.0042, s: Math.random() * 6.3, i }));
  let raf = 0, laas = 0, dik = 0.3, stoot = 0, sigbaar = false;
  const teken = (dt) => {
    const b = c.width;
    g.clearRect(0, 0, b, b);
    g.fillStyle = "#fff";
    for (const v of vlokke) {
      const wys = Math.min(1, Math.max(0, dik * vlokke.length - v.i));
      v.y += dt * (0.03 + v.r * 14);
      v.x += dt * (0.012 + 0.012 * Math.sin(v.s + v.y * 9));
      if (v.y > 1.01) { v.y = -0.01; v.x = Math.random(); }
      if (v.x > 1.01) v.x = -0.01;
      if (!wys) continue;
      g.globalAlpha = wys * 0.85;
      g.beginPath();
      g.arc(v.x * b, v.y * b, v.r * b, 0, 7);
      g.fill();
    }
  };
  const stap = (nou) => {
    raf = requestAnimationFrame(stap);
    if (nou - laas < 30) return;
    const dt = Math.min(0.1, (nou - laas) / 1000);
    laas = nou;
    dik += ((nou < stoot ? 1 : 0.3) - dik) * Math.min(1, dt * 1.1);
    teken(dt);
  };
  const opdateer = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!sigbaar) return;
    const b = Math.min(1024, Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2))) || 640;
    if (c.width !== b) c.width = c.height = b;
    if (beweeg()) { laas = performance.now(); raf = requestAnimationFrame(stap); } else teken(0);
  };
  new IntersectionObserver((r) => { sigbaar = r.at(-1).isIntersecting; opdateer(); }).observe(c);
  new MutationObserver(opdateer).observe(html, { attributes: true, attributeFilter: ["data-beweging"] });
  c.raakEffek = () => {
    stoot = performance.now() + 6000;
    if (!beweeg()) { dik = 1; teken(0); }
  };
  return c;
}

// Lanterns en vuur: raak een, en dit gloei helderder. Die sleutelbord laat almal gelyk gloei.
function gloei({ glow, optional_text }) {
  const e = maak("div", "gloei");
  const ligte = glow.spots.map((p, i) => {
    const l = document.createElement("span");
    l.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.r * 2}%;animation-delay:${-i * 0.7}s`;
    e.append(l);
    return { ...p, l };
  });
  e.raakEffek = (ev) => {
    if (!ev || (ev.type === "click" && ev.detail === 0)) {
      for (const p of ligte) p.l.classList.add("aan");
    } else {
      const r = e.getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width) * 100, y = ((ev.clientY - r.top) / r.height) * 100;
      const ver = (p) => Math.hypot(p.x - x, p.y - y) - p.r / 2;
      const naaste = ligte.reduce((a, b) => (ver(b) < ver(a) ? b : a));
      naaste.l.classList.add("aan");
    }
    return ligte.every((p) => p.l.classList.contains("aan")) ? glow.done : optional_text;
  };
  return e;
}

// ’n Los prentjie op ’n plek in die prent (persentasies).
function losprent(adres, { x, y, w }) {
  const b = document.createElement("img");
  b.src = adres;
  b.alt = "";
  b.draggable = false;
  b.style.cssText = `left:${x}%;top:${y}%;width:${w}%`;
  return b;
}
const beurte = (sinne) => { let n = 0; return () => sinne[n++ % sinne.length]; };

// Speel ’n klas se animasie een keer en ruim dan op.
function speel(e, klas, klaar) {
  e.classList.add(klas);
  e.addEventListener("animationend", () => { e.classList.remove(klas); klaar?.(); }, { once: true });
}

// ’n Los prent wat weggaan en weer terugkom: Van Hunks se rookwolk, of die duiwel se hoed.
function komEnGaan(naam, uit, in_) {
  return ({ loose, says }, adres) => {
    const e = maak("div", naam);
    const ding = losprent(adres(loose.asset_id), loose);
    e.append(ding);
    const volgende = beurte(says);
    let besig = false, laaste = "";
    e.raakEffek = () => {
      if (besig) return laaste;
      laaste = volgende();
      if (!beweeg()) { ding.hidden = !ding.hidden; return laaste; }
      ding.hidden = false;
      besig = true;
      speel(ding, uit, () => speel(ding, in_, () => { besig = false; }));
      return laaste;
    };
    return e;
  };
}

// Die wedstryd: Van Hunks en die vreemdeling blaas om die beurt, al hoe groter.
function wedstryd({ puff, says }, adres) {
  const e = maak("div", "wedstryd");
  let n = 0, laas = 0, laaste = "";
  e.raakEffek = () => {
    const nou = performance.now();
    if (laaste && nou - laas < 500) return laaste;
    laas = nou;
    const beurt = n++ % says.length;
    const plek = puff.from[beurt % puff.from.length];
    laaste = says[beurt];
    const wolk = losprent(adres(puff.asset_id), { ...plek, w: 16 + beurt * 6 });
    const klank = document.createElement("span");
    klank.className = "klank";
    klank.textContent = laaste.split(" ")[0];
    klank.style.cssText = `left:${plek.x}%;top:${plek.y + 3}%`;
    for (const d of [wolk, klank]) {
      e.append(d);
      if (beweeg()) d.addEventListener("animationend", () => d.remove());
      else setTimeout(() => d.remove(), 1800);
    }
    return laaste;
  };
  return e;
}

// Die dorp lê onder dik wolke; vee hulle weg en kyk wie daar is.
function mis({ fog, optional_text }, adres) {
  const c = maak("canvas", "mis");
  const B = c.width = c.height = 640;
  const g = c.getContext("2d");
  const oor = new Set(fog.spots);
  let vorige = null, begin = false, klaar = false, laaste = optional_text;
  const vul = (wolk) => {
    g.clearRect(0, 0, B, B);
    g.fillStyle = "rgb(246 249 251 / .93)";
    g.fillRect(0, 0, B, B);
    if (!wolk) return;
    for (let i = 0; i < 26; i++) { // vaste plekke, sodat die wolke elke keer dieselfde lyk
      const w = B * (0.42 + 0.04 * ((i * 7) % 5)), h = w * (wolk.naturalHeight / wolk.naturalWidth);
      g.save();
      g.globalAlpha = 0.4;
      g.translate(B * ((i * 0.382) % 1), B * ((i + 0.5) / 26));
      if (i % 2) g.scale(-1, 1);
      g.drawImage(wolk, -w / 2, -h / 2, w, h);
      g.restore();
    }
  };
  const vee = (x, y) => {
    const r = B * 0.17, v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, "rgb(0 0 0 / 1)");
    v.addColorStop(0.55, "rgb(0 0 0 / .85)");
    v.addColorStop(1, "rgb(0 0 0 / 0)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = v;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.globalCompositeOperation = "source-over";
  };
  vul(null);
  const wolk = new Image();
  wolk.onload = () => { if (!begin) vul(wolk); };
  wolk.src = adres(fog.asset_id);
  c.raakEffek = (ev) => {
    begin = true;
    if (!ev || (ev.type === "click" && ev.detail === 0)) { // sleutelbord: alles gelyk
      oor.clear();
      klaar = true;
      c.classList.add("weg");
      return fog.done;
    }
    const k = c.getBoundingClientRect(), nou = performance.now();
    const p = { x: ((ev.clientX - k.left) / k.width) * B, y: ((ev.clientY - k.top) / k.height) * B, t: nou };
    const van = vorige && nou - vorige.t < 250 && ev.type === "pointermove" ? vorige : p;
    const stappe = Math.max(1, Math.ceil(Math.hypot(p.x - van.x, p.y - van.y) / 24));
    for (let i = 1; i <= stappe; i++) {
      const x = van.x + ((p.x - van.x) * i) / stappe, y = van.y + ((p.y - van.y) * i) / stappe;
      vee(x, y);
      for (const s of oor) {
        if (Math.hypot((s.x / 100) * B - x, (s.y / 100) * B - y) < B * 0.1) { oor.delete(s); laaste = s.text; }
      }
    }
    vorige = p;
    if (!oor.size && !klaar) { // hou die laaste vonds ook in die sin
      klaar = true;
      c.classList.add("weg"); // almal is gevind: die res van die wolke trek ook weg
      laaste = `${laaste} ${fog.done}`;
    }
    return laaste;
  };
  return c;
}

const EFFEKTE = {
  lig: () => maak("div", "warmlig"), sneeu, gloei, wedstryd, mis,
  rookweg: komEnGaan("rookweg", "waai", "groei"),
  hoedrol: komEnGaan("hoedrol", "rol", "terug"),
};

export const effek = (naam, toneel, adres) => (EFFEKTE[naam] ? EFFEKTE[naam](toneel, adres) : null);
