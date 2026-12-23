// Twee opsionele speletjies. Geen tyd, punte of straf nie, en die uitkoms is altyd dieselfde.
import { el } from "./gedeel.js";

const NS = "http://www.w3.org/2000/svg";
const beweeg = () => document.documentElement.dataset.beweging !== "af";
const klem = (v, laag, hoog) => Math.min(hoog, Math.max(laag, v));

function mens() {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 20 26");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", "M10 2a4 4 0 0 1 0 9a4 4 0 0 1 0-9zM3 24v-5a6 6 0 0 1 14 0v5z");
  s.append(p);
  return s;
}

// Plekke in die prent, in persentasie van die vierkantige beeld.
const STRAND = { x: 73, y: 76 };
const SKIP = { x: 39, y: 39 };
const DRAAI = { x: 46, y: 66 };
const TEIKENS = { uit: { x: 19, y: 26 }, terug: { x: 88, y: 85 } };
const byDieSkip = (p) => p.x < 47 && p.y < 47;
const byDieStrand = (p) => p.x > 62 && p.y > 67;

// Wolraad te perd, met of sonder die twee mense agterna.
function maakSpan(figuur, mense) {
  return el("div", { class: "span" }, el("div", { class: "dein" },
    el("img", { class: "mense", src: mense, alt: "", width: 320, height: 220, loading: "lazy", draggable: "false" }),
    el("img", { class: "ruiter", src: figuur, alt: "", width: 640, height: 425, loading: "lazy", draggable: "false" })));
}

// Toneel: die span swem van die skip af tot reg voor. Die laaste plek is presies dié van die oorspronklike prent.
export function swemtoneel(toneel, raam, adres) {
  const span = maakSpan(adres(toneel.swim.figure), adres(toneel.swim.people));
  span.classList.add("saam", "kyk");
  raam.querySelector(".laag").append(span);
  const plaas = (e) => {
    span.style.left = `${36 + 21.6 * e + 9 * Math.sin(e * Math.PI)}%`;
    span.style.top = `${39 + 19.5 * e}%`;
    span.style.width = `${19 + 43.5 * e}%`;
  };
  plaas(1);
  let raf = 0;
  return () => {
    cancelAnimationFrame(raf);
    span.style.opacity = 1;
    if (!beweeg()) return plaas(1);
    let t0 = null;
    span.style.opacity = 0;
    const stap = (nou) => {
      t0 ??= nou;
      const s = (nou - t0) / 1000 - 0.45;
      if (s > 0) {
        const t = Math.min(1, s / 6.5);
        span.style.opacity = 1;
        plaas(t * t * (3 - 2 * t));
        if (t === 1) return;
      }
      raf = requestAnimationFrame(stap);
    };
    raf = requestAnimationFrame(stap);
  };
}

// Kyk en soek: raak wat jy sien, in enige volgorde.
export function kyksoek(toneel, raam) {
  const f = toneel.find;
  const oor = new Set(f.items);
  const pil = el("p", { class: "wenk soek", role: "status", text: toneel.hint });
  const laag = raam.querySelector(".laag");
  for (const item of f.items) {
    const k = el("button", { class: "vind", type: "button", "aria-label": item.label });
    k.style.cssText = `left:${item.x}%;top:${item.y}%;width:${item.r * 2}%`;
    k.addEventListener("click", () => {
      k.classList.add("gevind");
      oor.delete(item);
      const [volgende] = oor;
      pil.textContent = `${item.text} ${volgende ? f.next.replace("{}", volgende.label) : f.done}`;
    });
    laag.append(k);
  }
  return pil;
}

// Waar die geredde pare op die sand sit: x, y (voete) en breedte in persentasie.
const SITPLEKKE = [[94, 90, 5.2], [84, 92.5, 9.6], [73, 95.5, 5.4], [94.5, 98.5, 10.2], [62, 98.5, 5.6], [80, 100, 10], [51, 100, 5.6]];

/** Bou die speletjie in die raam en gee die teksdele terug. */
export function reddingspel(toneel, raam, adres) {
  const g = toneel.game;
  const laag = raam.querySelector(".laag");
  const span = maakSpan(adres(g.figure), adres(g.people));
  const pare = SITPLEKKE.slice(0, g.trips).map(([x, y, b], i) => {
    const p = el("img", { class: "paar", src: adres(g.ashore[i % 2]), alt: "", loading: "lazy", draggable: "false" });
    p.style.cssText = `left:${x}%;bottom:${100 - y}%;width:${b}%;z-index:${Math.round(y) - 80}${i % 4 > 1 ? ";scale:-1 1" : ""}`;
    return p;
  });
  const teiken = el("div", { class: "teiken", "aria-hidden": "true" });
  laag.append(...pare, teiken, span);

  const groepies = el("div", { class: "groepies", role: "img" });
  for (let i = 0; i < g.trips; i++) groepies.append(el("span", { class: "groepie" }, mens(), mens()));
  const taal = el("p", { class: "speltaal", role: "status" });
  const knop = el("button", { class: "groot swem", type: "button" });

  let plek, rit, saam, besig = 0;

  function skuif(p) {
    plek = { x: klem(p.x, 17, 78), y: klem(p.y, 38, 78) };
    span.style.left = `${plek.x}%`;
    span.style.top = `${plek.y}%`;
    span.style.width = `${22 + ((plek.y - 38) / 40) * 13}%`; // verder weg lyk kleiner
  }
  function wys() {
    const klaar = rit === g.trips;
    span.classList.toggle("saam", saam);
    span.classList.toggle("uit", !saam && !klaar);
    span.classList.toggle("klaar", klaar);
    teiken.hidden = klaar;
    const t = saam ? TEIKENS.terug : TEIKENS.uit;
    teiken.style.left = `${t.x}%`;
    teiken.style.top = `${t.y}%`;
    knop.textContent = klaar ? g.again : saam ? g.back : g.go;
    knop.classList.toggle("lig", klaar);
    [...groepies.children].forEach((k, i) => k.classList.toggle("vol", i < rit));
    pare.forEach((p, i) => p.classList.toggle("hier", i < rit));
    groepies.setAttribute("aria-label", `${rit * 2} mense is veilig op die strand`);
  }
  function kyk() {
    if (rit === g.trips) return;
    if (!saam && byDieSkip(plek)) {
      saam = true;
      taal.textContent = g.at_ship;
      wys();
    } else if (saam && byDieStrand(plek)) {
      saam = false;
      rit += 1;
      taal.textContent = g.counts[rit - 1];
      wys();
    }
  }
  function begin() {
    rit = 0;
    saam = false;
    taal.textContent = toneel.hint;
    skuif(STRAND);
    wys();
  }
  function swem() {
    if (besig || rit === g.trips) return;
    const van = plek;
    const na = saam ? STRAND : SKIP;
    if (!beweeg()) { skuif(na); kyk(); return; }
    let t0 = null;
    const stap = (nou) => {
      t0 ??= nou;
      const t = Math.min(1, (nou - t0) / 1900);
      const e = t * t * (3 - 2 * t);
      const kurwe = (k) => (1 - e) ** 2 * van[k] + 2 * e * (1 - e) * DRAAI[k] + e * e * na[k];
      skuif({ x: kurwe("x"), y: kurwe("y") });
      besig = t < 1 ? requestAnimationFrame(stap) : 0;
      if (!besig) kyk();
    };
    besig = requestAnimationFrame(stap);
  }

  let greep = null;
  span.addEventListener("pointerdown", (ev) => {
    if (rit === g.trips || !ev.isPrimary || ev.button > 0) return;
    cancelAnimationFrame(besig);
    besig = 0;
    greep = { x: ev.clientX, y: ev.clientY, van: plek, r: laag.getBoundingClientRect(), geskuif: false };
    span.setPointerCapture(ev.pointerId);
    span.classList.add("vas");
  });
  span.addEventListener("pointermove", (ev) => {
    if (!greep) return;
    const dx = ev.clientX - greep.x, dy = ev.clientY - greep.y;
    if (!greep.geskuif && Math.hypot(dx, dy) < 6) return;
    greep.geskuif = true;
    skuif({ x: greep.van.x + (dx / greep.r.width) * 100, y: greep.van.y + (dy / greep.r.height) * 100 });
    kyk();
  });
  const los = (ev) => {
    if (!greep) return;
    const tik = ev.type === "pointerup" && !greep.geskuif;
    greep = null;
    span.classList.remove("vas");
    if (tik) swem(); // ’n gewone tik werk ook
  };
  span.addEventListener("pointerup", los);
  span.addEventListener("pointercancel", los);
  knop.addEventListener("click", () => (rit === g.trips ? begin() : swem()));

  begin();
  return [taal, knop, groepies, el("p", { class: "veiligheid", text: g.safety })];
}

function skommel(n) {
  const r = [...Array(n).keys()];
  do {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
  } while (r[0] === 0 || r.every((v, i) => v === i));
  return r;
}

export function volgordespel(g, adres) {
  const taal = el("p", { class: "speltaal", role: "status" });
  const lys = el("ol", {});
  const kaarte = el("div", { class: "kaarte" });
  const weer = el("button", { class: "groot lig", type: "button", text: g.again, hidden: true });
  const afdeling = el("section", { class: "volgorde", id: "volgorde", "aria-labelledby": "volgorde-kop" },
    el("h2", { id: "volgorde-kop", text: g.title }), taal, lys, kaarte, weer);
  const prent = (item) => el("img", { src: adres(item.asset_id), alt: item.label, width: 640, height: 640, loading: "lazy", draggable: "false" });

  function begin() {
    let volgende = 0;
    afdeling.classList.remove("klaar");
    weer.hidden = true;
    taal.textContent = g.first;
    lys.replaceChildren(...g.items.map((_, i) => el("li", {}, el("span", { class: "nr", text: String(i + 1) }))));
    kaarte.replaceChildren(...skommel(g.items.length).map((nr) => {
      const item = g.items[nr];
      const k = el("button", { class: "kaart", type: "button" }, prent(item));
      k.addEventListener("click", () => {
        k.classList.remove("later");
        if (nr !== volgende) {
          void k.offsetWidth;
          k.classList.add("later");
          taal.textContent = g.later;
          return;
        }
        volgende += 1;
        const plek = lys.children[nr];
        plek.classList.add("vol");
        plek.append(prent(item), el("p", { text: item.text }));
        const buur = k.nextElementSibling ?? k.previousElementSibling;
        k.remove();
        if (volgende === g.items.length) {
          afdeling.classList.add("klaar");
          taal.textContent = g.done;
          weer.hidden = false;
          weer.focus({ preventScroll: true });
        } else {
          taal.textContent = `${item.text} ${g.next}`;
          buur?.focus({ preventScroll: true });
        }
      });
      return k;
    }));
  }
  weer.addEventListener("click", () => {
    begin();
    kaarte.firstElementChild.focus({ preventScroll: true });
    afdeling.scrollIntoView({ block: "start", behavior: "instant" });
  });
  begin();
  return afdeling;
}
