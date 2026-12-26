// Proeflees: kies ’n storie, tik op ’n sin, skryf dit oor, en stuur al die veranderinge as een tekslêer.
import { briefie, dele, netjies, stukke, verskil, woordeVerander } from "./teks.js";

const blad = document.getElementById("blad");
const onder = document.getElementById("onder");
const berigvak = document.getElementById("berig");
const IKOON = { terug: "M15 5l-7 7 7 7", merk: "M5 13l5 5 9-11" };
let stories = [];
let sluit = null; // maak die oop redigeerblok toe

// ---------- klein hulpies ----------
function el(naam, eie = {}, ...kinders) {
  const e = document.createElement(naam);
  for (const [k, v] of Object.entries(eie)) {
    if (k === "op") e.addEventListener("click", v);
    else if (k === "teks") e.textContent = v;
    else if (v === true) e.setAttribute(k, "");
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
  }
  e.append(...kinders.filter(Boolean));
  return e;
}
function ikoon(naam) {
  const NS = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", IKOON[naam]);
  s.append(p);
  return s;
}
const knop = (teks, op, klas = "") => el("button", { type: "button", class: `knop ${klas}`, op, teks });
const skakel = (teks, op) => el("button", { type: "button", class: "skakel", op, teks });
const merk = (klaar) => el("span", { class: `merk ${klaar ? "klaar" : ""}`, role: "img", "aria-label": klaar ? "Gelees" : "Nog nie gelees nie" }, klaar && ikoon("merk"));
const getal = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
let berigklok;
function berig(teks, lank = 6000) {
  berigvak.textContent = teks;
  clearTimeout(berigklok);
  if (lank) berigklok = setTimeout(() => { berigvak.textContent = ""; }, lank);
}
addEventListener("pointerdown", () => { berigvak.textContent = ""; });
const gaan = (hek) => { location.hash = hek; };
function balk(teks, op) {
  return el("div", { class: "balk" }, el("button", { type: "button", op }, ikoon("terug"), teks),
    el("button", { type: "button", class: "letters", "aria-label": "Maak die letters groter of kleiner", op: letters, teks: "Aa" }));
}
function wys(inhoud, voet = []) {
  blad.replaceChildren(...inhoud.filter(Boolean));
  onder.replaceChildren(...(voet.length ? [el("div", { class: "binne" }, ...voet)] : []));
}
/** *Klankwoorde* lyk soos in die storie. */
const metKlank = (teks) => teks.split(/\*(.+?)\*/).map((d, i) => (i % 2 ? el("em", { teks: d }) : d));

// ---------- stoor ----------
const SLEUTEL = "verhale-proeflees:";
const lees = (k, anders) => { try { return JSON.parse(localStorage.getItem(SLEUTEL + k)) ?? anders; } catch { return anders; } };
function skryf(k, v) {
  try { localStorage.setItem(SLEUTEL + k, JSON.stringify(v)); return true; } catch {
    berig("Die foon wou dit nie stoor nie. Moenie die bladsy toemaak voor jy dit gestuur het nie.", 0);
    return false;
  }
}
/** Per storie: { gelees: [deel-id], lys: [{ plek, was, nou?, nota?, tyd }], gestuur: tyd }. ’n Verandering hoort by die ou woorde, nie by ’n nommer nie. */
const werk = new Map();
const kry = (s) => werk.get(s.id);
const bêre = (s) => skryf(s.id, kry(s));
const vind = (s, u) => kry(s).lys.find((r) => r.plek === u.plek && r.was === u.was);
function stel(s, u, nou, nota) {
  const w = kry(s), r = { plek: u.plek, was: u.was, tyd: Date.now() };
  if (nou !== u.was) r.nou = nou;
  if (nota) r.nota = nota;
  const i = w.lys.findIndex((x) => x.plek === u.plek && x.was === u.was);
  const ou = w.lys[i];
  if (ou && ou.nou === r.nou && ou.nota === r.nota) return;
  if (r.nou === undefined && !r.nota) { if (i < 0) return; w.lys.splice(i, 1); } else if (i < 0) w.lys.push(r); else w.lys[i] = r;
  w.verander = r.tyd;
  bêre(s);
}
/** Al die veranderinge in die volgorde van die storie; wat nie meer by die teks pas nie, kom laaste. */
function geordend(s) {
  const oor = new Set(kry(s).lys), uit = [];
  s.dele.forEach((d, i) => {
    for (const u of stukke(d)) {
      const r = vind(s, u);
      if (r && oor.delete(r)) uit.push({ deel: `Deel ${i + 1}, ${d.titel}${u.storie ? "" : ` (${soort(d, u).toLowerCase()})`}`, r, i, opgeneem: d.opgeneem && u.plek.endsWith("/narration") && woordeVerander(r) });
    }
  });
  for (const r of oor) uit.push({ deel: "Die storie se teks het intussen verander", r, i: -1 });
  return uit;
}
const soort = (d, u) => (d.opskrif.includes(u) ? "Opskrif" : d.kort.includes(u) ? "Kort sin" : u.wenk ?? "Klein woorde");
/** Is die storie intussen reggemaak, het die werk hier klaar gedien. */
function ruimOp(s) {
  const w = kry(s), nou = new Map();
  for (const u of s.dele.flatMap(stukke)) nou.set(u.plek, `${nou.get(u.plek) ?? ""}\n\n${u.was}\n\n`);
  const bly = w.lys.filter((r) => {
    const t = nou.get(r.plek) ?? "";
    return t.includes(`\n\n${r.was}\n\n`) || !(r.tyd <= (w.gestuur ?? 0) || (r.nou && t.includes(r.nou)));
  });
  if (bly.length !== w.lys.length) { w.lys = bly; bêre(s); }
}

// ---------- skerm 1: stories ----------
const klaarMet = (s) => s.dele.every((d) => kry(s).gelees.includes(d.id));
function stand(s) {
  const w = kry(s), n = w.lys.length;
  if (!w.gelees.length && !n) return "Nog nie begin nie";
  const g = klaarMet(s) ? "Alles gelees" : `${w.gelees.length} van ${s.dele.length} dele gelees`;
  return n ? `${g}, ${getal(n, "verandering", "veranderinge")}` : g;
}
function tuis() {
  wys([
    balk("Tuisblad", () => { location.href = "../index.html"; }),
    el("h1", { tabindex: "-1", teks: "Help ons proeflees" }),
    el("p", { class: "inleiding", teks: "Kies ’n storie en lees dit. Tik op enige sin wat verkeerd is of mooier kan wees, en skryf dit oor." }),
    el("ul", { class: "lys stories" }, ...stories.map((s) => el("li", {}, el("button", { type: "button", op: () => gaan(s.id) },
      el("img", { src: `../${s.kenteken}`, alt: "", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: s.titel }), el("span", { class: "stand", teks: stand(s) })),
      merk(klaarMet(s)))))),
    el("ul", { class: "wenke" },
      el("li", { teks: "Lees hardop. Struikel jy oor ’n sin, sal ’n ander ouer ook." }),
      el("li", { teks: "Die stories is vir kinders van omtrent vyf tot nege: kort sinne, bekende woorde." }),
      el("li", { teks: "Twyfel jy oor ’n feit, of weet jy nie hoe om iets reg te maak nie? Skryf net ’n nota." })),
    el("p", { class: "klein", teks: "Jy kan niks breek nie. Jou veranderinge bly op hierdie foon tot jy dit self stuur, en ons kyk daarna voor dit op die webwerf kom." }),
  ]);
}

// ---------- skerm 2: een storie ----------
function storieskerm(s) {
  const w = kry(s);
  const eerste = s.dele.findIndex((d) => !w.gelees.includes(d.id));
  const begin = w.gelees.length || w.lys.length;
  const vak = begin ? stuurvak(s) : null;
  wys([
    balk("Stories", () => gaan("")),
    el("h1", { tabindex: "-1", teks: s.titel }),
    el("p", { class: "inleiding", teks: eerste < 0 ? "Jy het alles gelees. Baie dankie! Nou kan jy dit stuur." : `${stand(s)}.` }),
    eerste < 0 ? vak : null,
    el("ol", { class: "lys" }, ...s.dele.map((d, i) => {
      const n = stukke(d).filter((u) => vind(s, u)).length;
      return el("li", {}, el("button", { type: "button", op: () => gaan(`${s.id}/${i + 1}`) },
        el("img", { src: d.prent ?? `../${s.kenteken}`, alt: "", loading: "lazy", width: 83, height: 83 }),
        el("span", {}, el("span", { class: "naam", teks: `${i + 1}. ${d.titel}` }),
          el("span", { class: "stand", teks: n ? getal(n, "verandering", "veranderinge") : w.gelees.includes(d.id) ? "Gelees" : "Nog nie gelees nie" })),
        merk(w.gelees.includes(d.id))));
    })),
    eerste < 0 ? null : vak,
  ], eerste < 0 ? [] : [knop(begin ? "Gaan aan met lees" : "Begin lees", () => gaan(`${s.id}/${eerste + 1}`), "vol")]);
}

function stuurvak(s) {
  const w = kry(s), lys = geordend(s);
  const vak = el("section", { class: "stuur" });
  const lêer = new File([briefie(s, lys, w.gelees.length)], `teks_${s.id}.txt`, { type: "text/plain" });
  const klaar = () => { w.gestuur = Date.now(); bêre(s); };
  const almal = w.gestuur && w.gestuur >= (w.verander ?? 0);
  const kyk = lys.length ? skakel(`Kyk na jou ${getal(lys.length, "verandering", "veranderinge")}`, () => gaan(`${s.id}/lys`)) : null;
  const perStoor = () => {
    const stappe = el("div", { class: "stappe", hidden: true },
      el("ol", {},
        el("li", { teks: "Maak WhatsApp oop, en die gesprek waarheen dit moet gaan." }),
        el("li", { teks: "Druk op die skuifspeld (of die +) en kies “Dokument”." }),
        el("li", { teks: `Kies ${lêer.name}. Dit is een van die nuutste lêers.` })),
      knop("Ek het dit gestuur", () => { klaar(); teken(); berig("Baie dankie!"); }));
    const a = el("a", { class: "knop vol", href: URL.createObjectURL(lêer), download: lêer.name, teks: "Stoor dit", op: () => { stappe.hidden = false; } });
    vak.replaceChildren(...[kyk, el("p", { teks: "Eers stoor jy die lêer, en dan stuur jy dit met WhatsApp of e-pos." }), a, stappe].filter(Boolean));
  };
  if (!navigator.canShare?.({ files: [lêer] })) { perStoor(); return vak; }
  const b = knop(almal ? "Stuur weer" : klaarMet(s) ? "Stuur" : "Stuur wat klaar is", async () => {
    b.disabled = true;
    try {
      await navigator.share({ files: [lêer] });
      klaar();
      teken();
      berig("Baie dankie! Kyk net gou in die ander app of dit regtig gestuur is.", 9000);
    } catch (fout) {
      if (fout.name !== "AbortError") { berig("Dit wou nie stuur nie. Stoor dit eers."); perStoor(); }
    }
    b.disabled = false;
  }, "vol");
  vak.append(...[almal ? el("p", { teks: "Jy het dit gestuur. Verander jy nog iets, stuur dit net weer." }) : el("p", { teks: "Druk hier en kies WhatsApp. Jou werk bly ook hier." }),
    b, kyk, skakel("Werk dit nie? Stoor dit eers", perStoor)].filter(Boolean));
  return vak;
}

// ---------- skerm 3: een deel ----------
function deelskerm(s, i) {
  const d = s.dele[i], w = kry(s);
  const groep = (kop, lys, klas = "") => (lys.length ? el("section", { class: `groep ${klas}` }, kop && el("h2", { teks: kop }), ...lys.map((u) => stuk(s, d, u, klas))) : null);
  const klein = d.klein.length ? el("details", { open: d.klein.some((u) => vind(s, u)) },
    el("summary", { teks: `Klein woorde by die prent en speletjie (${d.klein.length})` }), groep(null, d.klein, "kleinteks")) : null;
  wys([
    balk("Terug", () => gaan(s.id)),
    el("h1", { tabindex: "-1", teks: `Deel ${i + 1} van ${s.dele.length}` }),
    d.prent && el("img", { class: "deelprent", src: d.prent, alt: "" }),
    el("p", { class: "inleiding", teks: "Tik op iets om dit te verander." }),
    d.opgeneem && el("p", { class: "vra", teks: "Iemand het hierdie storieteks al hardop opgeneem. Verander jy ’n woord, moet dit weer gelees word, so doen dit net as dit regtig beter is. Leestekens kan jy altyd regmaak." }),
    groep("Opskrif", d.opskrif, "opskrif"),
    groep(d.prent ? "Kort sin, vir kinders wat self lees" : "Onder die titel", d.kort),
    groep(d.prent ? "Die storie, om voor te lees" : "Vir grootmense", d.storie),
    klein,
  ], [knop(s.dele[i + 1] ? "Gelees, volgende deel" : "Gelees, dit is klaar", () => {
    sluit?.();
    if (!w.gelees.includes(d.id)) { w.gelees.push(d.id); w.verander = Date.now(); bêre(s); }
    gaan(s.dele[i + 1] ? `${s.id}/${i + 2}` : s.id);
  }, "vol")]);
}

function stuk(s, d, u, klas) {
  const r = vind(s, u);
  const teks = r?.nou ?? u.was;
  const b = el("button", { type: "button", class: `stuk ${klas} ${r ? "verander" : ""}`, op: () => redigeer(s, d, u, klas, b) },
    u.wenk && el("span", { class: "etiket", teks: u.wenk }),
    teks ? el("span", { class: "woorde" }, ...metKlank(teks)) : el("span", {}, el("del", { teks: u.was })),
    r?.nota && el("span", { class: "nota", teks: `Nota: ${r.nota}` }),
    r && el("span", { class: "teken", teks: r.nou === undefined ? "Met ’n nota" : teks ? "Verander" : "Uitgehaal" }));
  return b;
}

function redigeer(s, d, u, klas, plek) {
  sluit?.();
  const r = vind(s, u);
  const veld = el("textarea", { lang: "af", spellcheck: "true", autocorrect: "off", autocapitalize: "sentences", rows: 2, "aria-label": "Skryf dit oor" });
  veld.value = r?.nou ?? u.was;
  const nota = el("textarea", { class: "notaveld", lang: "af", autocorrect: "off", rows: 2, "aria-label": "Nota", placeholder: "Byvoorbeeld: Is hierdie datum reg?" });
  nota.value = r?.nota ?? "";
  const notavak = el("div", { hidden: !r?.nota }, el("p", { class: "etiket", teks: "Nota vir ons" }), nota);
  const notaknop = skakel("Skryf ’n nota hierby", () => { notavak.hidden = false; notaknop.hidden = true; groei(nota); nota.focus(); });
  notaknop.hidden = !!r?.nota;
  const was = el("p", { class: "verskil" });
  const wasvak = el("div", {}, el("p", { class: "etiket", teks: "Dit was" }), was);
  const pas = el("p", { class: "vra", role: "status" });
  const groei = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 6}px`; };
  const waarde = () => { const n = netjies(veld.value); return n === netjies(u.was) ? u.was : n; };
  const kyk = () => {
    const nou = waarde();
    stel(s, u, nou, netjies(nota.value));
    wasvak.hidden = terug.hidden = nou === u.was;
    was.replaceChildren(...metKlank(u.was));
    pas.textContent = waarsku(u.was, nou);
    pas.hidden = !pas.textContent;
  };
  const toe = () => {
    if (sluit !== toe) return;
    sluit = null;
    kyk();
    onder.hidden = false;
    const nuut = stuk(s, d, u, klas);
    vak.replaceWith(nuut);
    return nuut;
  };
  const terug = knop("Sit terug soos dit was", () => { veld.value = u.was; groei(veld); kyk(); });
  const vak = el("div", { class: "redigeer", role: "group", "aria-label": "Verander" },
    u.wenk && el("p", { class: "etiket", teks: u.wenk }), veld, pas, wasvak, notavak, notaknop, terug,
    knop("Klaar", () => toe()?.focus(), "vol"));
  veld.addEventListener("input", () => { groei(veld); kyk(); });
  nota.addEventListener("input", () => { groei(nota); kyk(); });
  plek.replaceWith(vak);
  sluit = toe;
  onder.hidden = true; // die sleutelbord vat reeds die helfte van die skerm
  groei(veld);
  kyk();
  veld.focus({ preventScroll: true });
  vak.scrollIntoView({ block: "nearest" });
}

/** Tekens wat die webwerf nodig het. */
function waarsku(was, nou) {
  if (!nou) return "Hierdie stukkie word nou heeltemal uitgehaal.";
  const gate = (t) => (t.match(/\{\w*\}/g) ?? []).sort().join();
  if (gate(was) !== gate(nou)) return `Los asseblief ${[...new Set(was.match(/\{\w*\}/g) ?? ["die hakies"])].join(" en ")} net so. Die speletjie sit self die regte woord of getal daar in.`;
  if ((nou.match(/\*/g) ?? []).length % 2) return "Daar kort ’n sterretjie. ’n Klankwoord het een voor en een agter: *Boem!*";
  if (was.includes("*")) return "Die woorde tussen sterretjies maak klank op die webwerf. Los die sterretjies om hulle.";
  return "";
}

// ---------- skerm 4: al die veranderinge ----------
function lysskerm(s) {
  const lys = geordend(s);
  wys([
    balk("Terug", () => gaan(s.id)),
    el("h1", { tabindex: "-1", teks: "Jou veranderinge" }),
    el("p", { class: "inleiding", teks: lys.length ? "Rooi gaan uit, groen kom by." : "Jy het nog niks verander nie." }),
    el("div", { class: "kaarte" }, ...lys.map(({ deel, r, i, opgeneem }) => el("article", { class: "kaart" },
      el("p", { class: "etiket", teks: deel }),
      el("p", { class: "verskil" }, ...(r.nou === undefined ? [r.was] : verskil(r.was, r.nou).map(([t, w]) => (t ? el(t === "-" ? "del" : "ins", { teks: w }) : w)))),
      r.nota && el("p", { teks: `Nota: ${r.nota}` }),
      opgeneem && el("p", { teks: "Hierdie stukkie sal weer opgeneem moet word." }),
      i >= 0 ? skakel("Gaan daarheen", () => gaan(`${s.id}/${i + 1}`))
        : skakel("Gooi weg", () => { const w = kry(s); w.lys.splice(w.lys.indexOf(r), 1); bêre(s); teken(); })))),
  ]);
}

const GROOTTES = ["1.1rem", "1.3rem", "1.5rem", "1.8rem"];
const stelLetters = (n) => document.documentElement.style.setProperty("--lees", GROOTTES[n]);
function letters() {
  const n = (lees("letters", 1) + 1) % GROOTTES.length;
  skryf("letters", n);
  stelLetters(n);
}

// ---------- begin ----------
function teken() {
  sluit?.();
  sluit = null;
  onder.hidden = false;
  const [id, waar] = location.hash.slice(1).split("/");
  const s = stories.find((x) => x.id === id);
  if (!s) tuis();
  else if (waar === "lys") lysskerm(s);
  else if (s.dele[waar - 1]) deelskerm(s, waar - 1);
  else storieskerm(s);
  scrollTo(0, 0);
  blad.querySelector("h1")?.focus({ preventScroll: true });
}

async function laai() {
  const haal = async (p) => { const r = await fetch(`../inhoud/${p}.json`, { cache: "no-cache" }); if (!r.ok) throw new Error(p); return r.json(); };
  return Promise.all((await haal("verhale")).stories.map(async (v) => ({ id: v.id, titel: v.title, kenteken: v.badge, dele: dele(await haal(v.id)) })));
}

try {
  stelLetters(lees("letters", 1));
  stories = await laai();
  for (const s of stories) { werk.set(s.id, { gelees: [], lys: [], ...lees(s.id, {}) }); ruimOp(s); }
  addEventListener("hashchange", teken);
  teken();
} catch (fout) {
  console.error(fout);
  wys([el("h1", { teks: "Dit wou nie oopmaak nie" }), el("p", { class: "inleiding", teks: "Kyk of daar internet is, en probeer weer." })],
    [knop("Probeer weer", () => location.reload(), "vol")]);
}
