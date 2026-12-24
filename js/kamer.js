// Denise se kamer (Chris Barnard, toneel 4). Geen speletjie nie: ’n stil kamer waar ’n mens mag raak.
// Klavier: ’n klawer gee sy eie noot, die res van die klavier speel ’n sagte wysie. Lamp: aan en af.
// Rok: die lig gly een keer oor die rok. Gordyn: ’n uitgesnyde gordyn waai sag; die prent self rek nooit.
import { el, vulWenk } from "./gedeel.js";
import { klank, klankAan, speel, stil, WYSIE } from "./klank.js";

const beweeg = () => document.documentElement.dataset.beweging !== "af";
const NOTE = [60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84]; // vyftoonleer: enige twee note klink mooi saam

/** ’n Onsigbare knoppie oor ’n ding in die prent; vorm is ’n veelhoek in persentasies van die prent. */
function plek(naam, vorm) {
  const b = el("button", { class: "kamerplek", type: "button", "aria-label": naam });
  // Die knoppie is so groot soos die ding self, sodat ’n skermleser ook in die middel daarvan tik.
  const xe = vorm.map((p) => p[0]), ye = vorm.map((p) => p[1]);
  const x0 = Math.min(...xe), y0 = Math.min(...ye), w = Math.max(...xe) - x0, h = Math.max(...ye) - y0;
  b.style.cssText = `left:${x0}%;top:${y0}%;width:${w}%;height:${h}%`;
  b.style.clipPath = `polygon(${vorm.map(([x, y]) => `${((x - x0) / w) * 100}% ${((y - y0) / h) * 100}%`).join(",")})`;
  return b;
}
function oorleg(klas, adres, { x, y, w }) {
  const b = el("img", { class: klas, src: adres, alt: "" });
  b.style.cssText = `left:${x}%;top:${y}%;width:${w}%`;
  return b;
}

/** Die gordyn in ’n ligte briesie. Bo en teen die prent se rand hang dit vas; onder swaai dit die meeste. */
function gordyn(raam, los, agter, { x, y, w }) {
  const c = el("canvas", { class: "gordynwaai" });
  c.style.cssText = `left:${x}%;top:${y}%;width:${w}%`;
  const g = c.getContext("2d");
  const [voor, muur] = [los, agter].map((src) => Object.assign(new Image(), { src }));
  let raf = 0, laas = 0, t = 0, sterk = 0, sigbaar = false, reg = false;
  const teken = () => {
    const B = c.width, H = c.height;
    g.clearRect(0, 0, B, H);
    g.drawImage(muur, 0, 0); // die gordyn waai net na buite, so hierdie wys hoogstens as ’n dun randjie
    for (let r = 0; r < H; r += 2) {
      const u = (r / H) ** 1.5;
      const dx = sterk * u * (-11.5 + 8.5 * Math.sin(t * 1.05 - 1.9 * u) + 3 * Math.sin(t * 1.83 - 3.8 * u));
      g.drawImage(voor, 0, r, B, 2, dx, r, B - dx, 2);
    }
  };
  const stap = (nou) => {
    raf = requestAnimationFrame(stap);
    if (nou - laas < 30) return;
    const dt = Math.min(0.1, (nou - laas) / 1000);
    laas = nou;
    t += dt;
    sterk = Math.min(1, sterk + dt / 3); // begin stil, presies soos in die prent
    teken();
  };
  const opdateer = () => {
    cancelAnimationFrame(raf);
    c.hidden = !reg || !beweeg(); // sonder beweging wys net die prent self
    if (!sigbaar || c.hidden) return;
    laas = performance.now();
    raf = requestAnimationFrame(stap);
  };
  Promise.all([voor.decode(), muur.decode()]).then(() => {
    c.width = voor.naturalWidth;
    c.height = voor.naturalHeight;
    reg = true;
    opdateer();
  }, () => {}); // kom dit nie af nie, hang die gordyn stil
  c.hidden = true;
  new IntersectionObserver((r) => { sigbaar = r.at(-1).isIntersecting; opdateer(); }).observe(raam);
  new MutationObserver(opdateer).observe(document.documentElement, { attributes: true, attributeFilter: ["data-beweging"] });
  return c;
}

/** Sit alles in die raam en gee die sinnetjie terug wat onder in die prent verskyn. */
export function kamer(toneel, raam, gids) {
  const { piano, lamp, dress, curtain } = toneel.room;
  const laag = raam.querySelector(".laag");
  const wenk = vulWenk(el("p", { class: "wenk", "aria-hidden": "true" }), toneel.hint);
  const antwoord = el("p", { class: "ontdekking", "aria-live": "polite" });
  const sê = (teks) => {
    raam.closest("section").classList.add("ontdek");
    if (antwoord.textContent !== teks) antwoord.textContent = teks;
  };
  const doek = el("div", { class: "kamer", "aria-hidden": "true" });

  if (curtain) doek.append(gordyn(raam, gids(curtain.asset_id), gids(curtain.behind_id), curtain));

  // ---- Klavier ----
  const [k0, k1] = piano.keys; // die eerste en laaste klawer se middelpunt
  const gloei = (deel) => {
    const g = el("i", { class: "klawer" });
    g.style.cssText = `left:${k0[0] + (k1[0] - k0[0]) * deel}%;top:${k0[1] + (k1[1] - k0[1]) * deel}%`;
    doek.append(g);
    setTimeout(() => g.remove(), 900);
  };
  let wag = [], tot = 0;
  const stop = () => { wag.forEach(clearTimeout); wag = []; tot = 0; stil("wysie"); };
  const wysie = () => {
    sê(piano.text);
    if (performance.now() < tot) return; // laat die wysie rustig klaar speel
    stop();
    speel([["wysie"]], { lyn: "wysie" });
    tot = performance.now() + WYSIE.at(-1)[0] * 1000 + 1500;
    wag = WYSIE.filter(([, noot]) => noot >= 60).map(([t, noot]) => setTimeout(gloei, t * 1000 + 40, (noot - 58) / 28));
  };
  let laasteNoot = -1;
  const noot = (deel) => {
    const n = Math.min(NOTE.length - 1, Math.max(0, Math.floor(deel * NOTE.length)));
    if (tot) stop();
    laasteNoot = n;
    speel([["noot", NOTE[n]]], { lyn: `noot${n}` });
    gloei((n + 0.5) / NOTE.length);
    sê(piano.text);
  };
  /** Waar op die klawerbord is die vinger? null as dit elders op die klavier is. */
  const opKlawers = (ev) => {
    const r = laag.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 100, y = ((ev.clientY - r.top) / r.height) * 100;
    const deel = (x - k0[0]) / (k1[0] - k0[0]);
    const mik = k0[1] + (k1[1] - k0[1]) * deel;
    return deel > -0.12 && deel < 1.12 && Math.abs(y - mik) < piano.reach ? deel : null;
  };
  const klavier = plek(piano.label, piano.shape);
  let begin = null, gegly = false;
  klavier.addEventListener("pointerdown", (ev) => { begin = opKlawers(ev) === null ? null : ev.clientX; gegly = false; laasteNoot = -1; });
  klavier.addEventListener("pointermove", (ev) => { // gly oor die klawers; op en af bly gewone blaai
    if (begin === null || (!gegly && Math.abs(ev.clientX - begin) < 10)) return;
    const deel = opKlawers(ev);
    if (deel === null) return;
    gegly = true;
    if (Math.min(NOTE.length - 1, Math.max(0, Math.floor(deel * NOTE.length))) !== laasteNoot) noot(deel);
  });
  for (const s of ["pointerup", "pointercancel", "pointerleave"]) klavier.addEventListener(s, () => { begin = null; });
  klavier.addEventListener("click", (ev) => {
    if (gegly) { gegly = false; return; }
    const deel = ev.detail === 0 ? null : opKlawers(ev); // die sleutelbord kry die wysie
    if (deel === null) wysie(); else noot(deel);
  });

  // ---- Lamp: begin af. Die prent self het die lamp aan; die oorleg maak dit donker. ----
  const donker = oorleg("lampaf", gids(lamp.asset_id), lamp);
  const skyn = el("i", { class: "lampskyn" });
  skyn.style.cssText = `left:${lamp.glow[0]}%;top:${lamp.glow[1]}%`;
  doek.append(donker, skyn);
  const knop = plek(lamp.label, lamp.shape);
  knop.setAttribute("aria-pressed", "false");
  knop.addEventListener("click", () => {
    const aan = !doek.classList.contains("aan");
    doek.classList.toggle("aan", aan);
    knop.setAttribute("aria-pressed", String(aan));
    if (aan) klank.gloei(0.8); else klank.klik(0.7);
    sê(aan ? lamp.on : lamp.off);
  });

  // ---- Rok ----
  const plekke = [klavier, knop];
  if (dress) {
    const lig = oorleg("roklig", gids(dress.asset_id), dress);
    doek.append(lig);
    const rok = plek(dress.label, dress.shape);
    let t = 0;
    rok.addEventListener("click", () => {
      sê(dress.text);
      if (t) return;
      klank.lap(0.8);
      lig.classList.add("skyn");
      t = setTimeout(() => { t = 0; lig.classList.remove("skyn"); }, beweeg() ? 4200 : 2500);
    });
    plekke.push(rok);
  }

  // Blaai die kind verby, word die wysie sag stil.
  new IntersectionObserver((r) => { if (tot && r.at(-1).intersectionRatio < 0.2) stop(); }, { threshold: [0, 0.2] }).observe(raam);
  addEventListener("klankverander", () => { if (!klankAan()) stop(); });

  laag.append(doek, ...plekke);
  raam.append(el("div", { class: "wenkplek" }, wenk, antwoord));
}
