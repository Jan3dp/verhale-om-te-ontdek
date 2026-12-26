// Bou ’n verhaal uit sy JSON-lêer. Dieselfde kode werk vir latere verhale.
import { el, ikoon, laai, lees, REG, STER, stoor, vulWenk, wortel } from "./gedeel.js";
import { effek } from "./effekte.js";
import * as voorlees from "./voorlees.js";
import { klank, klankAan, laai as laaiKlanke, speel, stil } from "./klank.js";
import { klankskakel, klankwoord, vanself } from "./klankwoord.js";
import { beeste, dekspel, kyksoek, reddingspel, swemtoneel, volgordespel, vraespel } from "./speletjies.js";
import { leef } from "./lewend.js";
import { hartspel } from "./hart.js";
import { kamer } from "./kamer.js";
import { volspel } from "./volspel.js";
import { dinkspel } from "./dinkspel.js";
import { karossoek, oefenspel, wonder } from "./racheltjie.js";

const SPELE = { dek: dekspel, vrae: vraespel, hart: hartspel, oefening: oefenspel };
addEventListener("beforeinstallprompt", (e) => e.preventDefault()); // geen “installeer”-balk in ’n verhaal nie; js/installeer.js doen dit
// Tonele sonder eie effek-kode: wat ’n mens hoor as die kind die prent raak of vee.
const RAAKKLANK = { wind: ["wind", 3.6], streel: ["runnik", 1.2], lig: ["gloei", 1] };
let id, main, beeldgids; // word deur bou() gestel
const klem = (v, laag, hoog) => Math.min(hoog, Math.max(laag, v));

/** Plaas ’n vierkantige prent in ’n raam: verhouding, fokuspunt en vergroting kom uit die JSON. */
function raamstyl(laag, { ratio, x, y, zoom }) {
  const hoogte = 1 / ratio;
  const sy = Math.max(1, hoogte) * zoom;
  const links = klem(0.5 - x * sy, 1 - sy, 0);
  const bo = klem(hoogte / 2 - y * sy, hoogte - sy, 0);
  laag.style.width = `${sy * 100}%`;
  laag.style.left = `${links * 100}%`;
  laag.style.top = `${(bo / hoogte) * 100}%`;
  return sy;
}

function prent(toneel, bate, eerste, gids) {
  const laag = el("div", { class: "laag" });
  const raam = el("div", { class: "raam" }, laag);
  raam.style.aspectRatio = String(toneel.view.ratio);
  const sy = raamstyl(laag, toneel.view);
  if (!bate?.files?.length) {
    raam.classList.add("leeg");
    laag.remove();
    raam.append(el("p", { text: `Prent kort nog: ${bate?.web_filename ?? toneel.asset_id}` }));
    return raam;
  }
  const lêers = bate.files;
  const img = el("img", {
    alt: toneel.alt, width: 1024, height: 1024, decoding: "async",
    loading: eerste ? "eager" : "lazy", fetchpriority: eerste ? "high" : null,
    sizes: `(min-width: 800px) ${Math.round(34 * sy)}rem, ${Math.round(100 * sy)}vw`,
    srcset: lêers.map((f) => `${beeldgids}${f.file} ${f.width}w`).join(", "),
    src: beeldgids + lêers.at(-1).file,
  });
  laag.append(img);
  if (bate.living) raam.vlaag = leef(raam, img, bate.living, beeldgids + bate.living.mask);
  const e = effek(toneel.effect, toneel, gids);
  if (e) laag.append(e);
  raam.raakEffek = e?.raakEffek;
  return raam;
}

const KEUSE_IKONE = {
  roep: "M4 10v4h3l6 4V6L7 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11",
  bymekaar: "M8 10a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM16 12a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5zM3 20v-3a5 5 0 0 1 9.500-2M12 20v-2a4 4 0 0 1 8 0v2M12 20H3M20 20h-8",
  plek: "M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5z",
  troos: "M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z",
  skaap: "M7 16a3 3 0 0 1-1-5.500A3.500 3.500 0 0 1 11 7a3.500 3.500 0 0 1 6 1.500A3 3 0 0 1 17 16zM9 16v4M15 16v4M18 10h2.500c.5 2-.5 4-2.500 4",
  skip: "M3 15h18l-3 5H6zM12 15V3M12 4l7 8h-7M12 6l-6 6h6",
  olifant: "M4 19v-7a5 5 0 0 1 5-5h6a4 4 0 0 1 4 4v5a1.500 1.500 0 0 0 3 0M4 19h3v-3h4v3h3v-4M13 7c-2 2-2 6 1 7c2-1 2-5 0-7M17 10.500v.1",
  boek: "M12 6C9.500 4 6 4 3 5v14c3-1 6.500-1 9 1c2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v14",
  dokter: "M6 3v5a5 5 0 0 0 10 0V3M11 13v3a4.500 4.500 0 0 0 9 0v-2M20 14a2 2 0 1 0 0-4a2 2 0 0 0 0 4z",
  musiek: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  help: "M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5",
};

function maakKeuses(toneel, antwoord, gids) {
  const ry = el("div", { class: "keuses", role: "group", "aria-label": toneel.hint });
  for (const k of toneel.choices) {
    const b = el("button", { class: "keuse", type: "button", "aria-pressed": "false" });
    if (k.asset_id) b.append(el("img", { src: gids(k.asset_id), alt: "", width: 200, height: 200, loading: "lazy" }));
    else b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KEUSE_IKONE[k.id] ?? ""}"/></svg>`;
    b.append(k.label);
    b.addEventListener("click", () => {
      for (const ander of ry.children) ander.setAttribute("aria-pressed", String(ander === b));
      antwoord.textContent = k.reply;
      klank[k.sound ?? "klik"]();
    });
    ry.append(b);
  }
  return ry;
}

/** Alinea’s uit gewone teks; *klankwoorde* kry hul eie styl en klank. */
function vertelling(teks, klanke) {
  return el("div", { class: "vertel" }, ...teks.split("\n\n").map((alinea) =>
    el("p", {}, ...alinea.split(/\*(.+?)\*/).map((deel, i) => (i % 2 ? klankwoord(deel, klanke) : deel)))));
}

const LUIDSPREKER = "M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11";
const VIERKANT = "M7 7h10v10H7z";
/** Die luidspreker bo by die opskrif. */
function luisterknop(toneel) {
  const b = el("button", { class: "hoor luisterbo", type: "button", hidden: true });
  const wys = (speelNou) => {
    b.setAttribute("aria-label", `${speelNou ? "Hou op lees" : "Luister"}: ${toneel.title}`);
    b.classList.toggle("speel", speelNou);
    b.replaceChildren(ikoon("", speelNou ? VIERKANT : LUIDSPREKER));
  };
  wys(false);
  const klank = toneel.audio_file ? `${wortel}klank/${id}/${toneel.audio_file}` : null;
  let besig = false;
  b.addEventListener("click", () => {
    if (besig) return voorlees.stop();
    voorlees.begin({ teks: toneel.narration.replaceAll("*", ""), klank }, () => { besig = false; wys(false); });
    besig = true;
    wys(true);
  });
  if (klank) b.hidden = false;
  else voorlees.wagVirStem(() => { b.hidden = false; });
  return b;
}

const MERKE = { // is dit seker, of word dit net vertel?
  weet: "M5 12.500l4.500 4.500L19 7.500", vertel: "M4 5h16v11h-9l-4 4v-4H4zM8 10.500h.01M12 10.500h.01M16 10.500h.01", koerant: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-4 0M7 8.500h7M7 12h7M7 15.500h4", besluit: "M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300M12 18.500h.01",
};
const merkie = ({ kind, text }) => el("p", { class: `merkie ${kind}-merk` }, ikoon("", MERKE[kind]), text);

/** “Waar is die goud nou?”: raak dit en die leidraad kom in die speurboekie. In die laaste toneel lê almal langs mekaar. */
const leidrade = new Map();
function leidraad({ asset_id, text, quiet }, vraag, toneel, gids) {
  const b = el("button", { class: "leidraad", type: "button", "aria-expanded": "false" },
    el("span", { class: "plakker" }, el("span", { class: "nog", "aria-hidden": "true", text: "?" }), el("img", { src: gids(asset_id), alt: "", loading: "lazy" })),
    el("span", { text: vraag }));
  const sê = el("p", { class: "leidsin", role: "status" });
  b.addEventListener("click", () => {
    if (!b.classList.contains("oop") && !quiet) speel([["blaai"]], { lyn: "raak", krag: 0.6 });
    b.classList.add("oop");
    b.setAttribute("aria-expanded", "true");
    sê.textContent = text;
    leidrade.get(toneel.id)?.();
  });
  return el("div", { class: "leidraadry" }, b, sê);
}
/** Al die leidrade. Wat die kind nog nie gekry het nie, is ’n “?” wat na daardie toneel toe gaan. */
function speurboekie(tonele, naam, gids) {
  return el("div", { class: "speurboekie", role: "group", "aria-label": naam }, ...tonele.map((t) => {
    const a = el("a", { href: `#${t.id}`, "aria-label": `${t.title}: nog nie gekry nie` }, el("span", { class: "nog", "aria-hidden": "true", text: "?" }), el("img", { src: gids(t.clue.asset_id), alt: "", loading: "lazy" }));
    leidrade.set(t.id, () => { a.classList.add("oop"); a.setAttribute("aria-label", `${t.title}: ${t.clue.text}`); a.title = t.clue.text; });
    return a;
  }));
}

function maakToneel(toneel, bates, nommer, klanke, boek) {
  const bate = bates.get(toneel.asset_id);
  const gids = (naam) => beeldgids + bates.get(naam).files.at(-1).file;
  const raam = prent(toneel, bate, nommer === 0, gids);
  const kopId = `toneel-${toneel.id}`;
  const luister = luisterknop(toneel);
  const teks = el("div", { class: "teks" },
    toneel.mark ? merkie(toneel.mark) : null,
    el("div", { class: "kopry" }, el("h2", { id: kopId, tabindex: "-1", text: toneel.title }), luister),
    el("p", { class: "skerm", text: toneel.screen_text }),
    vertelling(toneel.narration, { ...klanke, ...toneel.sounds }));
  if (toneel.clue && boek) teks.append(leidraad(toneel.clue, boek.ask, toneel, gids));
  if (toneel.clue_list && boek) teks.append(speurboekie(boek.tonele, boek.title, gids));
  const antwoord = el("p", { class: "ontdekking", "aria-live": "polite" });
  const oorneem = toneel.arrive ? vanself(raam, toneel.arrive) : null;

  if (toneel.game) {
    const dele = (SPELE[toneel.game.kind] ?? reddingspel)(toneel, raam, gids);
    const spel = toneel.game.full
      ? el("div", { class: "spel" }, volspel({
        kop: dele[0].classList?.contains("stappe") ? dele.shift() : null,
        inhoud: [raam, el("div", { class: "teks" }, ...dele)],
        prent: el("img", { src: gids(toneel.game.full.card ?? toneel.asset_id), alt: toneel.alt, width: 1024, height: 1024, loading: "lazy", decoding: "async" }),
        woorde: toneel.game.full,
        stop: () => { voorlees.stop(); stil(); },
      }))
      : el("div", { class: "spel" }, raam, el("div", { class: "teks" }, ...dele));
    if (toneel.game.first) { // die speletjie kom voor die storieteks, anders verklap die teks die antwoorde
      const na = el("div", { class: "teks na" }, luister, ...[...teks.children].slice(2));
      return el("section", { id: toneel.id, class: `toneel metspel eersspel ${toneel.id}`, "aria-labelledby": kopId }, teks, spel, na);
    }
    return el("section", { id: toneel.id, class: `toneel metspel ${toneel.id}`, "aria-labelledby": kopId }, teks, spel);
  }
  if (toneel.effect === "keuses") {
    teks.append(el("p", { class: "wenk stil", text: toneel.hint }), maakKeuses(toneel, antwoord, gids), antwoord);
    antwoord.textContent = toneel.optional_text;
  } else if (toneel.find) {
    teks.append(el("p", { class: "ontdekking", text: toneel.optional_text }));
    const soek = el("div", { class: "soekblok" }, raam, toneel.dress ? karossoek(toneel, raam, gids, kyksoek) : kyksoek(toneel, raam));
    return el("section", { id: toneel.id, class: `toneel ${toneel.id}`, "aria-labelledby": kopId }, soek, teks);
  } else if (toneel.herd) { // geen speletjie nie: tik, en ’n koei stap kraal toe
    const wenk = el("p", { class: "wenk", "aria-hidden": "true" });
    vulWenk(wenk, toneel.hint);
    raam.append(el("div", { class: "wenkplek" }, wenk, antwoord));
    beeste(toneel, raam, gids, wenk, antwoord);
  } else if (toneel.room) {
    kamer(toneel, raam, gids);
  } else if (!toneel.effect && !toneel.swim) {
    teks.append(el("p", { class: "ontdekking", text: toneel.optional_text }), el("p", { class: "wenk stil", text: toneel.hint }));
  } else {
    const wenk = el("p", { class: "wenk", "aria-hidden": "true", text: toneel.hint });
    if (!toneel.calm) vulWenk(wenk, toneel.hint); // ’n hartseer toneel nooi stil
    const raak = el("button", { class: "raak", type: "button", "aria-label": toneel.hint });
    raam.append(raak, el("div", { class: "wenkplek" }, wenk, antwoord));
    const swem = toneel.swim ? swemtoneel(toneel, raam, gids) : null;
    // ’n Stil toneel (calm): geen windvlaag of rimpel nie, en die troosteks staan altyd daar.
    if (toneel.calm) teks.append(el("p", { class: "ontdekking", text: toneel.optional_text }));
    const ontdek = (vanvoor, ev) => {
      if (!toneel.calm) raam.vlaag?.();
      oorneem?.();
      const [naam, rus] = RAAKKLANK[toneel.effect] ?? [];
      if (naam) speel([[naam]], { lyn: "raak", rus });
      const sê = raam.raakEffek?.(ev) ?? toneel.optional_text;
      if (sê === "") return; // nog niks gekry nie: die wenk bly staan
      const art = raak.closest("section");
      if (vanvoor) {
        art.classList.remove("wakker");
        void art.offsetWidth; // begin die beweging weer van voor af
      }
      art.classList.add("wakker", "ontdek");
      if (antwoord.textContent !== sê) antwoord.textContent = sê;
    };
    // ’n Vee na die kant toe laat die wind waai; op en af bly gewone blaai.
    let veeg = null;
    raak.addEventListener("pointerdown", (ev) => { veeg = ev.clientX; });
    raak.addEventListener("pointermove", (ev) => {
      if (toneel.calm || veeg === null || Math.abs(ev.clientX - veeg) < 40) return;
      veeg = ev.clientX;
      ontdek(false, ev);
    });
    for (const s of ["pointerup", "pointercancel", "pointerleave"]) raak.addEventListener(s, () => { veeg = null; });
    raak.addEventListener("click", (ev) => {
      swem?.();
      if (swem) speel(Array(8).fill(["plas"]), { lyn: "raak", krag: 0.7, wag: 0.5 });
      ontdek(true, ev);
      if (ev.detail > 0 && !toneel.calm) rimpel(raam, ev);
    });
  }
  return el("section", { id: toneel.id, class: `toneel ${toneel.id}`, "aria-labelledby": kopId }, raam, teks);
}

/** ’n Ou aflaai kan nuwe kode by ou teks kry. Wys dan net die prent en storie, eerder as om die hele verhaal te laat val. */
function veiligToneel(toneel, bates, nommer, klanke, boek) {
  try {
    return maakToneel(toneel, bates, nommer, klanke, boek);
  } catch (fout) {
    console.warn(`Toneel ${toneel.id} wys sonder sy speletjie:`, fout);
    return maakToneel({ ...toneel, effect: null, swim: null, game: null, find: null, room: null, herd: null }, bates, nommer, klanke);
  }
}

function rimpel(raam, ev) {
  if (document.documentElement.dataset.beweging === "af") return;
  const r = raam.getBoundingClientRect();
  const s = el("span", { class: "rimpel" });
  s.style.left = `${ev.clientX - r.left}px`;
  s.style.top = `${ev.clientY - r.top}px`;
  s.addEventListener("animationend", () => s.remove());
  raam.append(s);
}

/** Roep klaar() sodra elke toneel en die einde op die skerm was. */
function wagVirEinde(tonele, einde, klaar) {
  const oor = new Set([...tonele, einde]);
  const kyk = new IntersectionObserver((r) => {
    for (const { isIntersecting, target } of r) {
      if (!isIntersecting || (target === einde && oor.size > 1)) continue;
      oor.delete(target);
      kyk.unobserve(target);
    }
    if (!oor.size) { kyk.disconnect(); klaar(); }
  });
  for (const t of oor) kyk.observe(t);
}

/** Die einde: ’n knoppie wat duidelik wys dat dit gewerk het, en ’n goue ster wat op die kenteken bly.
 *  "completion_tone": "sag" in die JSON gee ’n stil gloed in plaas van sterretjies, vir stories waarin iemand sterf. */
function maakEinde(d, tonele) {
  const sleutel = `ontdek:${id}`, sag = d.completion_tone === "sag", naam = id;
  const ster = ikoon("ster", STER);
  const medalje = el("div", { class: "medalje" },
    el("span", { class: "gloed" }), el("img", { src: beeldgids + d.badge_asset, alt: "", width: 440, height: 440, loading: "lazy" }), ster);
  const woord = el("p", { class: "eindwoord" });
  const sin = el("p", { class: "klein" });
  const sê = el("div", { class: "eindsê", role: "status" }, woord, sin);
  const knop = el("button", { class: "groot", type: "button" });
  const terug = el("a", { class: "groot lig", href: `${wortel}index.html` });
  const einde = el("section", { class: "einde", "aria-label": "Einde van die verhaal" }, medalje, sê, knop, terug);
  const beweeg = () => document.documentElement.dataset.beweging !== "af";
  const onthou = () => {
    try { sessionStorage.setItem("verhale-ontdek:nuwe-ster", naam); } catch { /* dan spring die ster net nie op die tuisblad nie */ }
    return stoor(sleutel, "ja");
  };
  const wys = (klaar) => {
    einde.classList.toggle("vol", klaar);
    knop.classList.toggle("klaar", klaar);
    knop.replaceChildren(...(klaar ? [ikoon("lyn", REG), d.completion_label] : ["Ek is klaar!"]));
    terug.classList.toggle("lig", !klaar);
    terug.textContent = klaar ? "Gaan kyk na jou ster" : "Terug na verhale";
  };
  const vier = () => {
    if (!beweeg()) return;
    navigator.vibrate?.(sag ? 25 : [30, 60, 30]);
    const gloed = medalje.firstChild;
    for (const x of [gloed, ster]) x.getAnimations().forEach((q) => q.cancel());
    if (sag) {
      gloed.animate([{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1.12)", offset: .45 }, { opacity: .55, transform: "scale(1)" }], { duration: 3200, easing: "ease-in-out" });
      ster.animate([{ opacity: 0, transform: "translateY(-26px)" }, { opacity: 1, transform: "none" }], { duration: 1500, easing: "ease-out" });
      return;
    }
    gloed.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1.2)", offset: .4 }, { opacity: .55, transform: "scale(1)" }], { duration: 1500, easing: "ease-out" });
    // Die ster vlieg van die knoppie af op die kenteken en land met ’n hop.
    const r = ster.getBoundingClientRect(), k = knop.getBoundingClientRect();
    const van = `translate(${k.x + k.width / 2 - r.x - r.width / 2}px, ${k.y + k.height / 2 - r.y - r.height / 2}px) scale(.4)`;
    ster.animate([{ transform: van, easing: "cubic-bezier(.3, 0, .3, 1)" }, { transform: "scale(1.7) rotate(200deg)", offset: .55 }, { transform: "scale(.85) rotate(360deg)", offset: .75 }, { transform: "scale(1.15) rotate(360deg)", offset: .88 }, { transform: "rotate(360deg)" }], { duration: 1200 });
    for (let i = 0; i < 16; i++) {
      const s = ikoon("vonk", STER), h = (i / 16) * Math.PI * 2 + Math.random() * .3, ver = 95 + Math.random() * 60, x = Math.cos(h) * ver, y = Math.sin(h) * ver;
      medalje.append(s);
      s.animate([{ opacity: 0, transform: "translate(-50%, -50%) scale(.2)" }, { opacity: 1, transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`, offset: .45 }, { opacity: 0, transform: `translate(calc(-50% + ${x * 1.15}px), calc(-50% + ${y * 1.15 + 70}px)) scale(.6) rotate(120deg)` }],
        { duration: 1500 + Math.random() * 500, delay: 560, easing: "ease-out", fill: "backwards" }).finished.catch(() => {}).then(() => s.remove());
    }
  };
  const vertel = (gestoor) => {
    woord.textContent = sag ? "Dankie dat jy saam gelees het." : "Mooi so! Jy het die hele verhaal klaar gedoen.";
    sin.textContent = gestoor ? "Hier is ’n ster. Dit bly by hierdie verhaal se kenteken." : "Hier is ’n ster. Hierdie blaaier kan dit net vir nou onthou.";
  };
  const eers = lees(sleutel) === "ja";
  wys(eers);
  if (eers) woord.textContent = "Jy het hierdie verhaal klaar gedoen.";
  knop.addEventListener("click", () => {
    const gestoor = onthou();
    wys(true);
    vertel(gestoor);
    medalje.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
    vier();
  });
  // Wie alles gesien het maar nie druk nie, kry steeds die ster op die tuisblad. Die knoppie wag vir die kind.
  if (!eers) wagVirEinde(tonele, knop, onthou);
  return einde;
}

// Waar “Vir grootmense” staan: true = bo, by die begin van die verhaal; false = heel onder, ná die einde.
const GROOTMENSE_BO = true;

function maakGrootmense(d) {
  return el("details", { class: "grootmense" },
    el("summary", { text: GROOTMENSE_BO ? "Vir grootmense: meer oor die verhaal" : "Vir grootmense" }),
    ...d.caregiver_info.map((t) => el("p", { text: t })),
    el("p", { text: "Bronne wat ons gebruik het:" }),
    el("ul", {}, ...d.source_names.map((b) => el("li", { text: b }))));
}

function skakelaars() {
  klankskakel();
  const html = document.documentElement;
  const stil = matchMedia("(prefers-reduced-motion: reduce)");
  const beweging = document.getElementById("beweging");
  const leesknop = document.getElementById("lees");
  const stelBeweging = (aan) => {
    html.dataset.beweging = aan ? "aan" : "af";
    beweging.setAttribute("aria-pressed", String(aan));
  };
  const stelLees = (aan) => {
    html.dataset.lees = aan ? "aan" : "af";
    leesknop.setAttribute("aria-pressed", String(aan));
  };
  const keuse = lees("beweging");
  stelBeweging(keuse ? keuse === "aan" : !stil.matches);
  stil.addEventListener?.("change", () => { if (!lees("beweging")) stelBeweging(!stil.matches); });
  stelLees(lees("storie") !== "af");
  beweging.addEventListener("click", () => {
    const aan = html.dataset.beweging !== "aan";
    stelBeweging(aan);
    stoor("beweging", aan ? "aan" : "af");
  });
  leesknop.addEventListener("click", () => {
    // Hou die toneel wat die leser sien op sy plek terwyl teks bykom of verdwyn.
    const anker = [...document.querySelectorAll(".toneel")].find((t) => t.getBoundingClientRect().bottom > 80);
    const voor = anker?.getBoundingClientRect().top;
    const aan = html.dataset.lees !== "aan";
    stelLees(aan);
    stoor("storie", aan ? "aan" : "af");
    if (anker) scrollBy({ top: anker.getBoundingClientRect().top - voor, behavior: "instant" });
  });
}

/** Bou een verhaal in ’n leë houer. */
export async function bou(verhaalId, houer) {
  id = verhaalId;
  main = houer;
  beeldgids = `${wortel}beelde/${id}/`;
  try {
    const d = await laai(`inhoud/${id}.json`);
    const bates = new Map(d.assets.map((a) => [a.id, a]));
    const adres = (naam) => beeldgids + bates.get(naam).files.at(-1).file;
    const boek = d.clue_book ? { ...d.clue_book, tonele: d.scenes.filter((t) => t.clue) } : null;
    const tonele = d.scenes.map((t, i) => veiligToneel(t, bates, i, d.sounds, boek));
    // ’n Dinkspeletjie staan as ’n eie blok reg ná sy toneel.
    const speel = lees("ouers:speletjies") !== "af"; // ’n ouer kan speletjies afsit (js/ouers.js)
    const blokke = tonele.flatMap((t, i) => [t, speel && d.scenes[i].think ? dinkspel(d.scenes[i].think, adres, adres(d.scenes[i].think.card ?? d.scenes[i].asset_id)) : null]);
    main.append(...[
      el("section", { class: "begin" },
        el("img", { src: beeldgids + d.badge_asset, alt: d.badge_alt, width: 440, height: 440 }),
        el("h1", { text: d.title }),
        d.kind_label ? el("p", { class: "etiket", text: d.kind_label }) : null,
        el("p", { class: "onder", text: d.subtitle }),
        el("p", { class: "nota" }, el("strong", { text: "Vir grootmense: " }), d.caregiver_note),
        el("a", { class: "groot", href: `#${d.scenes[0].id}`, text: "Begin die verhaal" }),
        GROOTMENSE_BO ? maakGrootmense(d) : null),
      ...blokke, d.wonder ? wonder(d.wonder, (naam) => beeldgids + bates.get(naam).files.at(-1).file) : null, d.order_game ? volgordespel(d.order_game, (naam) => beeldgids + bates.get(naam).files[0].file) : null, maakEinde(d, tonele), GROOTMENSE_BO ? null : maakGrootmense(d),
    ].filter(Boolean));
    // Die luidspreker wys net waar daar iets is om te hoor.
    document.getElementById("klank")?.toggleAttribute("hidden", !main.querySelector(".hoorbaar") && !d.scenes.some((t) => t.room?.piano));
    // Haal die opnames eers as die eerste prente klaar is.
    const klanke = () => { if (klankAan()) laaiKlanke(d.recordings ?? []); };
    if (document.readyState === "complete") klanke(); else addEventListener("load", klanke, { once: true });
  } catch (fout) {
    console.error(fout);
    main.append(el("p", { class: "nota", role: "alert", text: "Die verhaal wil nie nou oopmaak nie. Probeer asseblief weer." }));
  }
}

skakelaars();
if (document.body.dataset.verhaal) bou(document.body.dataset.verhaal, document.getElementById("verhaal"));
