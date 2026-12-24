// Opsionele speletjies. Geen tyd, punte of straf nie, en die uitkoms is altyd dieselfde.
import { el, vulWenk } from "./gedeel.js";
import * as voorlees from "./voorlees.js";
import { klank, speel } from "./klank.js";

const NS = "http://www.w3.org/2000/svg";
const beweeg = () => document.documentElement.dataset.beweging !== "af";
// “Speel weer” luister eers ná ’n oomblik, sodat ’n kind wat vinnig tik nie die einde mis nie.
const klaarTyd = new WeakMap();
const merkKlaar = (knop) => {
  klaarTyd.set(knop, performance.now());
  knop.dispatchEvent(new Event("spelklaar", { bubbles: true })); // vir js/volspel.js
};
const magWeer = (knop) => performance.now() - (klaarTyd.get(knop) ?? -1e9) > 1500;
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
  const pil = vulWenk(el("p", { class: "wenk soek", role: "status" }), toneel.hint);
  const laag = raam.querySelector(".laag");
  for (const item of f.items) {
    // ’n Item kan op meer as een plek wees, soos twee paar skoene.
    const plekke = [item, ...(item.also ?? [])].map((p) => {
      const k = el("button", { class: "vind", type: "button", "aria-label": item.label });
      k.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.r * 2}%`;
      return k;
    });
    const raak = [...plekke];
    laag.append(...plekke);
    if (item.zone) { // die hele ding reageer op aanraking, nie net die sirkel nie
      const v = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      v.setAttribute("viewBox", "0 0 100 100");
      v.setAttribute("class", "raakvorm");
      v.setAttribute("aria-hidden", "true");
      v.innerHTML = `<polygon points="${item.zone.map((p) => p.join()).join(" ")}"/>`;
      laag.append(v);
      raak.push(v.firstChild);
    }
    for (const k of raak) k.addEventListener("click", () => {
      for (const p of plekke) p.classList.add("gevind");
      oor.delete(item);
      klank[item.sound ?? "vind"]();
      const [volgende] = oor;
      pil.classList.remove("geel");
      pil.textContent = `${item.text} ${volgende ? f.next.replace("{}", volgende.label) : f.done}`;
    });
  }
  return pil;
}

// Een brander: van ver af tot naby die strand. deel loop van 0 tot 1.
const AANTAL_GOLWE = 5;
const golfplek = (deel, i) => ({ x: 30 + ((i * 37) % 48) + deel * 9, y: 37 + deel * 36 });

/** Bou die speletjie in die raam en gee die teksdele terug.
    Elke rit is swaarder: groter branders, ’n stadiger perd. Dit kan steeds nie misluk nie. */
export function reddingspel(toneel, raam, adres) {
  const g = toneel.game;
  const laag = raam.querySelector(".laag");
  const span = maakSpan(adres(g.figure), adres(g.people));
  const dein = span.firstElementChild;
  // Elke geredde mens is ’n eie prent en bly op die strand; hulle kom een vir een aan, twee per rit.
  const mense = g.ashore.map(({ asset_id, x, y, w, z, flip }, i) => {
    const p = el("img", { class: i % 2 ? "gered tweede" : "gered", src: adres(asset_id), alt: "", loading: "lazy", draggable: "false" });
    p.style.cssText = `left:${x}%;bottom:${100 - y}%;width:${w}%;z-index:${z}${flip ? ";scale:-1 1" : ""}`;
    return p;
  });
  const golwe = Array.from({ length: AANTAL_GOLWE }, (_, i) =>
    el("img", { class: "golf", src: adres(g.waves[i % g.waves.length]), alt: "", width: 400, height: 80, loading: "lazy", draggable: "false" }));
  const teiken = el("div", { class: "teiken", "aria-hidden": "true" });
  laag.append(...mense, ...golwe, teiken, span);

  const groepies = el("div", { class: "groepies", role: "img" });
  for (let i = 0; i < g.trips; i++) groepies.append(el("span", { class: "groepie" }, mens(), mens()));
  const taal = el("p", { class: "speltaal", role: "status" });
  const knop = el("button", { class: "groot swem", type: "button" });

  let plek, rit, saam;
  let swaar = 0; // 0 by die eerste rit, 1 by die sewende
  let tog = null; // die perd swem self: { van, na, t }
  let doel = null; // die kind se vinger: die perd swem agterna

  function skuif(p) {
    plek = { x: klem(p.x, 17, 78), y: klem(p.y, 38, 78) };
    span.style.left = `${plek.x}%`;
    span.style.top = `${plek.y}%`;
    span.style.width = `${22 + ((plek.y - 38) / 40) * 13}%`; // verder weg lyk kleiner
  }
  function wys() {
    const klaar = rit === g.trips;
    swaar = Math.min(1, rit / (g.trips - 1));
    raam.vlaag?.basis(1.5 * swaar);
    span.style.setProperty("--dein", 1 + 1.4 * swaar);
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
    mense.forEach((p, i) => p.classList.toggle("hier", i < rit * 2));
    groepies.setAttribute("aria-label", `${rit * 2} mense is veilig op die strand`);
  }
  function kyk() {
    if (rit === g.trips) return;
    if (!saam && byDieSkip(plek)) {
      saam = true;
      klank.klik();
      taal.textContent = g.at_ship[Math.round(swaar * (g.at_ship.length - 1))];
      wys();
    } else if (saam && byDieStrand(plek)) {
      saam = false;
      rit += 1;
      if (rit === g.trips) {
        merkKlaar(knop);
        doel = null;
      }
      klank.vind();
      taal.textContent = g.counts[rit - 1];
      wys();
    }
  }
  function begin() {
    rit = 0;
    saam = false;
    tog = doel = null;
    taal.textContent = toneel.hint;
    skuif(STRAND);
    wys();
  }
  const plas = () => speel([["plas"], ["plas"], ["plas"]], { lyn: "swem", krag: 0.6, rus: 1.5 });
  function swem() {
    if (tog || rit === g.trips) return;
    doel = null;
    plas();
    const na = saam ? STRAND : SKIP;
    if (!beweeg()) { skuif(na); kyk(); return; }
    tog = { van: plek, na, t: 0 };
    wek();
  }

  // Een lus vir die branders en die perd. Dit loop net terwyl die prent op die skerm is.
  let raf = 0, laas = 0, tyd = 0, sigbaar = false;
  function lus(nou) {
    raf = 0;
    if (!beweeg()) { // Beweging is afgeskakel: voltooi die rit dadelik
      const na = tog?.na ?? doel;
      tog = doel = null;
      dein.style.translate = "";
      if (na) { skuif(na); kyk(); }
      return;
    }
    const dt = laas ? Math.min(0.05, (nou - laas) / 1000) : 0;
    laas = nou;
    tyd += dt * (0.1 + 0.07 * swaar);
    let teen = 0; // hoe sterk ’n brander nou teen die perd druk
    golwe.forEach((golf, i) => {
      const deel = (tyd + i / AANTAL_GOLWE) % 1;
      const p = golfplek(deel, i);
      const breed = (24 + 34 * deel) * (0.5 + 0.7 * swaar);
      golf.style.left = `${p.x}%`;
      golf.style.top = `${p.y}%`;
      golf.style.width = `${breed}%`;
      golf.style.opacity = Math.min(1, 4 * deel, 5 * (1 - deel)) * Math.min(1, 1.6 * swaar);
      golf.style.zIndex = p.y > plek.y - 1.5 ? 31 : 29; // verby die perd rol dit voor hom
      const ver = Math.hypot((p.x - plek.x) / breed / 0.5, (p.y - plek.y) / 5);
      teen = Math.max(teen, Math.exp(-ver * ver));
    });
    teen *= swaar;
    dein.style.translate = `0 ${-16 * teen}%`; // die brander lig die perd op
    const rem = 1 - 0.65 * teen;
    if (tog) {
      tog.t = Math.min(1, tog.t + (dt * rem) / (1.9 * (1 + 1.1 * swaar)));
      const { van, na, t } = tog;
      const e = t * t * (3 - 2 * t);
      const kurwe = (k) => (1 - e) ** 2 * van[k] + 2 * e * (1 - e) * DRAAI[k] + e * e * na[k];
      if (t === 1) tog = null;
      skuif({ x: kurwe("x"), y: kurwe("y") });
      if (!tog) kyk();
    } else if (doel) {
      const dx = doel.x - plek.x, dy = doel.y - plek.y, ver = Math.hypot(dx, dy);
      const tree = swaar ? dt * rem * (26 + 170 * (1 - swaar) ** 2) : ver; // die eerste rit volg die vinger presies
      const deel = ver > tree ? tree / ver : 1;
      if (deel === 1 && !greep) doel = null;
      skuif({ x: plek.x + dx * deel, y: plek.y + dy * deel });
      kyk();
    }
    wek();
  }
  function wek() {
    if (!raf && sigbaar && beweeg()) raf = requestAnimationFrame(lus);
  }
  new IntersectionObserver((r) => {
    sigbaar = r.at(-1).isIntersecting;
    laas = 0;
    if (!sigbaar) { cancelAnimationFrame(raf); raf = 0; }
    wek();
  }).observe(raam);
  new MutationObserver(() => { laas = 0; wek(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-beweging"] });

  let greep = null;
  span.addEventListener("pointerdown", (ev) => {
    if (rit === g.trips || !ev.isPrimary || ev.button > 0) return;
    tog = doel = null;
    greep = { x: ev.clientX, y: ev.clientY, van: plek, r: laag.getBoundingClientRect(), geskuif: false };
    span.setPointerCapture(ev.pointerId);
    span.classList.add("vas");
  });
  span.addEventListener("pointermove", (ev) => {
    if (!greep || rit === g.trips) return;
    const dx = ev.clientX - greep.x, dy = ev.clientY - greep.y;
    if (!greep.geskuif && Math.hypot(dx, dy) < 6) return;
    greep.geskuif = true;
    plas();
    doel = { x: klem(greep.van.x + (dx / greep.r.width) * 100, 17, 78), y: klem(greep.van.y + (dy / greep.r.height) * 100, 38, 78) };
    if (beweeg()) return wek();
    skuif(doel);
    doel = null;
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
  knop.addEventListener("click", () => (rit === g.trips ? magWeer(knop) && begin() : swem()));

  begin();
  return [taal, knop, groepies, el("p", { class: "veiligheid", text: g.safety })];
}

// Waar die tien koeie in die kraal gaan staan: x (middel), y (voete) en breedte in persentasie.
const STAANPLEKKE = [[88, 47.6, 11.5], [79, 47.4, 11.5], [67, 47.2, 11.5], [55, 47.4, 11.5], [43.5, 47.8, 11.5],
  [85, 51.2, 13], [73.5, 51, 13], [49, 51, 13], [61.5, 50.8, 13], [71, 54.4, 15]];
const WAGPLEK = { x: 36, y: 81 };
const HEK = { x: 71, y: 54 };
const byDieHek = (p) => p.x > 57 && p.y < 66;

function koeikop() {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", "M7 9C4 8 3 5 4 3c1 2 3 3 5 3h6c2 0 4-1 5-3 1 2 0 5-3 6l4 1c0 2-2 3-4 3l-1 6c-.5 2-2 3-4 3s-3.500-1-4-3l-1-6c-2 0-4-1-4-3z");
  s.append(p);
  return s;
}

/** Bring die beeste een vir een kraal toe en tel saam. Kan nie misluk nie. */
export function beesspel(toneel, raam, adres) {
  const g = toneel.game;
  const laag = raam.querySelector(".laag");
  const totaal = g.cows.length;
  const koeie = g.cows.map((naam) => el("div", { class: "koei" }, el("div", { class: "stap" },
    el("img", { src: adres(naam), alt: "", loading: "lazy", draggable: "false" }))));
  const teiken = el("div", { class: "teiken hek", "aria-hidden": "true" });
  const wolk = el("div", { class: "wolkie", role: "img", "aria-label": "Die koei dink aan die kalfie" },
    el("img", { src: adres(g.calf), alt: "", loading: "lazy", draggable: "false" }));
  laag.append(...koeie, el("img", { class: "voormuur", src: adres(g.wall), alt: "", loading: "lazy", draggable: "false" }), teiken, wolk);

  const koppe = el("div", { class: "groepies koppe", role: "img" }, ...g.cows.map(() => el("span", { class: "groepie" }, koeikop())));
  const taal = el("p", { class: "speltaal", role: "status" });
  const knop = el("button", { class: "groot swem", type: "button" });

  let nr, plek, besig = 0, vry = false; // vry: die koei wag vir die kind

  function sit(koei, p, breedte) {
    koei.style.left = `${p.x}%`;
    koei.style.top = `${p.y}%`;
    koei.style.width = `${breedte ?? 15 + ((p.y - 54) / 33) * 19}%`; // verder weg lyk kleiner
    koei.style.zIndex = p.y > 57 ? 60 : Math.round((p.y - 40) * 2); // die voorste muur is 40
  }
  // Loop met rustige treë van punt tot punt; sonder beweging staan die koei dadelik daar.
  function loop(koei, punte, klaar) {
    const einde = punte.at(-1);
    if (!beweeg()) { sit(koei, einde, einde.b); klaar(); return; }
    koei.classList.add("loop");
    let been = 0, t0 = null;
    const stap = (nou) => {
      t0 ??= nou;
      const [a, b] = [punte[been], punte[been + 1]];
      const t = Math.min(1, (nou - t0) / Math.max(350, Math.hypot(b.x - a.x, b.y - a.y) * 26));
      const breedte = a.b && b.b ? a.b + (b.b - a.b) * t : undefined;
      if (Math.abs(b.x - a.x) > 3) koei.classList.toggle("links", b.x < a.x);
      sit(koei, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, breedte);
      if (t === 1) { been += 1; t0 = nou; }
      if (been < punte.length - 1) { besig = requestAnimationFrame(stap); return; }
      besig = 0;
      koei.classList.remove("loop");
      klaar();
    };
    besig = requestAnimationFrame(stap);
  }
  function wys() {
    [...koppe.children].forEach((k, i) => k.classList.toggle("vol", i < nr));
    koppe.setAttribute("aria-label", g.label.replace("{}", nr));
    const klaar = nr === totaal;
    knop.textContent = klaar ? g.again : g.go;
    knop.classList.toggle("lig", klaar);
    teiken.hidden = klaar;
    wolk.classList.toggle("wys", klaar);
  }
  function kom() { // die volgende koei stap van die veld af nader
    const koei = koeie[nr];
    koei.classList.add("hier", "wag");
    vry = true;
    plek = { ...WAGPLEK };
    const van = { x: -20, y: 80 };
    sit(koei, van); // dadelik, anders het ’n baie vinnige tik nog geen plek om van te begin nie
    loop(koei, [van, WAGPLEK], () => {});
  }
  function in_() {
    if (!vry) return;
    vry = false;
    cancelAnimationFrame(besig);
    const koei = koeie[nr];
    koei.classList.remove("wag", "vas");
    speel(Array(5).fill(["pote"]), { lyn: "pote", krag: 0.6 });
    plek = { x: parseFloat(koei.style.left), y: parseFloat(koei.style.top) };
    const [x, y, b] = STAANPLEKKE[nr];
    const pad = byDieHek(plek) ? [plek] : [plek, { x: 58, y: 66 }];
    const by = 15 + ((plek.y - 54) / 33) * 19;
    loop(koei, [...pad, { ...HEK, b: 15 }, { x, y, b }].map((p, i) => (i === 0 && pad.length === 1 ? { ...p, b: by } : p)), () => {
      nr += 1;
      if (nr === totaal) merkKlaar(knop);
      taal.textContent = g.counts[nr - 1];
      klank.moe(nr === totaal ? 1 : 0.7);
      wys();
      if (nr < totaal) kom();
    });
  }
  function begin() {
    cancelAnimationFrame(besig);
    besig = 0;
    nr = 0;
    for (const k of koeie) k.className = "koei";
    taal.textContent = toneel.hint;
    wys();
    kom();
  }

  koeie.forEach((koei, i) => {
    let greep = null;
    koei.addEventListener("pointerdown", (ev) => {
      if (!vry || i !== nr || !ev.isPrimary || ev.button > 0) return;
      cancelAnimationFrame(besig);
      koei.classList.remove("loop");
      plek = { x: parseFloat(koei.style.left), y: parseFloat(koei.style.top) };
      greep = { x: ev.clientX, y: ev.clientY, van: plek, r: laag.getBoundingClientRect(), geskuif: false };
      koei.setPointerCapture(ev.pointerId);
      koei.classList.add("vas");
    });
    koei.addEventListener("pointermove", (ev) => {
      if (!greep) return;
      const dx = ev.clientX - greep.x, dy = ev.clientY - greep.y;
      if (!greep.geskuif && Math.hypot(dx, dy) < 6) return;
      greep.geskuif = true;
      const x = klem(greep.van.x + (dx / greep.r.width) * 100, 12, 88);
      plek = { x, y: klem(greep.van.y + (dy / greep.r.height) * 100, x > 57 ? 58 : 62, 97) }; // nie deur die muur nie
      sit(koei, plek);
      if (byDieHek(plek)) { greep = null; in_(); }
    });
    const los = (ev) => {
      if (!greep) return;
      const tik = ev.type === "pointerup" && !greep.geskuif;
      greep = null;
      koei.classList.remove("vas");
      if (tik) in_(); // ’n gewone tik werk ook
    };
    koei.addEventListener("pointerup", los);
    koei.addEventListener("pointercancel", los);
  });
  knop.addEventListener("click", () => (nr === totaal ? magWeer(knop) && begin() : in_()));

  begin();
  return [taal, knop, koppe, el("p", { class: "veiligheid", text: g.safety })];
}

function windjie() {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", "M2 9h12a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 17h8a2 2 0 1 1-2 2");
  s.append(p);
  return s;
}

/** Dek die tafel: elke windstoot rol die wolkdoek verder oor die berg. Kan nie misluk nie. */
export function dekspel(toneel, raam, adres) {
  const g = toneel.game;
  const laag = raam.querySelector(".laag");
  const totaal = g.counts.length;
  const [VAN, TOT] = g.span; // waar die doek links begin en regs ophou, in persentasie
  const doek = el("img", { class: "doek", src: adres(g.cloth), alt: "", loading: "lazy", draggable: "false" });
  laag.append(doek);
  const tellers = el("div", { class: "groepies windjies", role: "img" }, ...g.counts.map(() => el("span", { class: "groepie" }, windjie())));
  const taal = el("p", { class: "speltaal", role: "status" });
  const knop = el("button", { class: "groot swem", type: "button" });
  let nr = 0, rand = 0, raf = 0, wolk = null;

  const plek = (n) => VAN + ((TOT - VAN) * n) / totaal;
  function sit(r) {
    rand = r;
    const m = r >= TOT ? "none" : r <= VAN ? "linear-gradient(transparent, transparent)"
      : `linear-gradient(97deg, #000 ${r - 7}%, transparent ${r + 3}%)`;
    doek.style.webkitMaskImage = m;
    doek.style.maskImage = m;
  }
  function wys() {
    [...tellers.children].forEach((k, i) => k.classList.toggle("vol", i < nr));
    tellers.setAttribute("aria-label", g.label.replace("{}", nr));
    knop.textContent = nr === totaal ? g.again : g.go;
    knop.classList.toggle("lig", nr === totaal);
    raam.classList.toggle("waaibaar", nr < totaal);
  }
  function waai() {
    if (wolk || nr === totaal) return;
    raam.vlaag?.();
    nr += 1;
    speel(nr === totaal ? [["fladder"], ["fladder"], ["helder"]] : [["wind"]], { lyn: "raak" });
    if (nr === totaal) merkKlaar(knop);
    taal.textContent = g.counts[nr - 1];
    wys();
    const van = rand, na = plek(nr);
    if (!beweeg()) { sit(na); return; }
    wolk = el("img", { class: "aanwaai", src: adres(g.puff), alt: "" });
    laag.append(wolk);
    let t0 = null;
    const stap = (nou) => {
      t0 ??= nou;
      const t = Math.min(1, (nou - t0) / 1100), e = 1 - (1 - t) ** 3;
      sit(van + (na - van) * e);
      wolk.style.left = `${-22 + (na - 2) * e}%`;
      wolk.style.opacity = Math.min(1, t * 6, (1 - t) * 3);
      wolk.style.scale = String(1 - 0.45 * e);
      if (t < 1) { raf = requestAnimationFrame(stap); return; }
      wolk.remove();
      wolk = null;
    };
    raf = requestAnimationFrame(stap);
  }
  function begin() {
    cancelAnimationFrame(raf);
    wolk?.remove();
    wolk = null;
    nr = 0;
    sit(VAN);
    taal.textContent = toneel.hint;
    wys();
  }
  // Vee na die kant toe, of tik net. Op en af bly gewone blaai.
  let veeg = null, geveeg = false;
  raam.addEventListener("dragstart", (ev) => ev.preventDefault()); // die muis moet vee, nie die prent sleep nie
  raam.addEventListener("pointerdown", (ev) => { if (ev.isPrimary) { veeg = ev.clientX; geveeg = false; } });
  raam.addEventListener("pointermove", (ev) => {
    if (veeg === null || Math.abs(ev.clientX - veeg) < 40) return;
    veeg = ev.clientX;
    geveeg = true;
    waai();
  });
  raam.addEventListener("click", () => { if (!geveeg) waai(); });
  for (const s of ["pointerup", "pointercancel", "pointerleave"]) raam.addEventListener(s, () => { veeg = null; });
  knop.addEventListener("click", () => (nr === totaal ? magWeer(knop) && begin() : waai()));

  begin();
  return [taal, knop, tellers, el("p", { class: "veiligheid", text: g.safety })];
}

/** Wat sê Japie? Die kaptein se vraag staan in sy borrel, met die keuses reg daaronder. Is dit nie wat Japie gesê het nie,
 *  sê ons vriendelik hoekom en die kind probeer weer. Dan antwoord Japie self in sy borrel. */
export function vraespel(toneel, raam) {
  const g = toneel.game;
  const borrel = el("p", { class: "borrel" });
  const hoorVraag = maakHoor();
  const taal = el("p", { class: "speltaal", role: "status" });
  const keuses = el("div", { class: "antwoorde", role: "group", "aria-label": toneel.hint });
  const knop = el("button", { class: "groot", type: "button" });
  const gesprek = el("div", { class: "gesprek" }, el("div", { class: "borrelry" }, borrel, hoorVraag), taal, keuses, knop);
  let nr = 0, tel = 0, doen = null, gesê = "";

  /** Vir kinders wat nog nie lees nie. Verskyn net as die toestel ’n Afrikaanse stem het. */
  function maakHoor(teks) {
    const b = el("button", { class: "hoor", type: "button", hidden: true, "aria-label": `${g.listen} ${teks ?? g.asks}` });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
    b.addEventListener("click", () => voorlees.begin({ teks: (teks ?? gesê).replace(/[“”]/g, "") }, () => {}));
    voorlees.wagVirStem(() => { b.hidden = false; });
    return b;
  }
  const sê = (wie, teks) => {
    gesê = teks;
    gesprek.classList.toggle("seun", wie === g.says);
    borrel.replaceChildren(el("span", { class: "wie", text: `${wie}: ` }), `“${teks}”`);
  };
  const wysKnop = (teks, werk) => { knop.textContent = teks; knop.hidden = false; doen = werk; };
  const inSig = () => raam.scrollIntoView({ block: "nearest", behavior: document.documentElement.dataset.beweging === "aan" ? "smooth" : "auto" });
  function antwoord() {
    const laaste = nr === g.questions.length - 1;
    keuses.replaceChildren();
    sê(g.says, g.questions[nr].answer);
    taal.textContent = [g.right, laaste && g.done].filter(Boolean).join(" ");
    if (laaste) merkKlaar(knop);
    knop.classList.toggle("lig", laaste);
    wysKnop(laaste ? g.again : g.next, () => {
      nr = laaste ? 0 : nr + 1;
      vra();
      inSig();
      keuses.querySelector("button").focus({ preventScroll: true });
    });
  }
  function telSaam() {
    tel += 1;
    if (tel > g.numbers.length) return antwoord();
    klank.klik();
    gesprek.classList.add("seun");
    gesê = g.numbers[tel - 1];
    borrel.textContent = `${gesê} …`;
    if (tel === g.numbers.length) knop.textContent = g.tell;
  }
  function vra() {
    const v = g.questions[nr];
    const kanMis = v.choices.some((k) => k.right); // ’n ou aflaai se teks het dit nie; dan is elke keuse reg
    tel = 0;
    knop.hidden = true;
    knop.classList.remove("lig");
    sê(g.asks, v.ask);
    taal.replaceChildren(...(v.think ? [`${v.think} `] : []), el("b", { text: toneel.hint }));
    keuses.replaceChildren(...v.choices.map((k) => {
      const b = el("button", { class: "antwoord", type: "button", text: k.label });
      b.addEventListener("click", () => {
        voorlees.stop();
        klank.klik();
        if (kanMis && !k.right) {
          taal.textContent = k.reply;
          b.disabled = true;
          keuses.querySelector("button.antwoord:enabled").focus({ preventScroll: true });
          return;
        }
        if (v.count) {
          keuses.replaceChildren();
          taal.textContent = v.wait ?? k.reply;
          wysKnop(g.count, telSaam);
        } else antwoord();
        inSig();
        knop.focus({ preventScroll: true });
      });
      return el("div", { class: "antwoordry" }, b, maakHoor(k.label));
    }));
  }
  knop.addEventListener("click", () => { if (magWeer(knop)) doen?.(); });
  vra();
  return [gesprek, el("p", { class: "veiligheid", text: g.safety })];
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
        klank[volgende === g.items.length ? "helder" : "vind"]();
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
