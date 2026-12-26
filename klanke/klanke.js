// Klankblad: luister per storie na die klanke, kies ’n beter een, en stuur al die keuses as een tekslêer.
// Wat waar speel en watter opsies daar is, staan in klanke.json. gereedskap/klanke/keuses_in.py lees die lêer wat terugkom.
const blad = document.getElementById("blad");
const onder = document.getElementById("onder");
const berigvak = document.getElementById("berig");
const IKOON = {
  terug: "M15 5l-7 7 7 7", merk: "M5 13l5 5 9-11", speel: "M8 5l11 7-11 7z",
  geen: "M7 4v10M7 14l4 6.500c1.600 0 2.500-1.200 2.200-2.700L12.500 14.500h5a2 2 0 0 0 2-2.400l-1.300-6.500A2 2 0 0 0 16.300 4H7M3.500 4v10",
  nota: "M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z",
};
let stories = [], KLANKE = {}, PLEKKE = {};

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
const merk = (klaar) => el("span", { class: `merk ${klaar ? "klaar" : ""}`, role: "img", "aria-label": klaar ? "Geluister" : "Nog nie geluister nie" }, klaar && ikoon("merk"));
let berigklok;
function berig(teks, lank = 6000) {
  berigvak.textContent = teks;
  clearTimeout(berigklok);
  if (lank) berigklok = setTimeout(() => { berigvak.textContent = ""; }, lank);
}
addEventListener("pointerdown", () => { berigvak.textContent = ""; });
const gaan = (hek) => { location.hash = hek; };
function wys(inhoud, voet = []) {
  blad.replaceChildren(...inhoud.filter(Boolean));
  onder.replaceChildren(...(voet.length ? [el("div", { class: "binne" }, ...voet)] : []));
}

// ---------- stoor ----------
const SLEUTEL = "verhale-klanke";
/** gehoor: [opsie-id]; keuse: { klank: opsie-id of "geen" }; nota: { klank: teks }. Geen keuse beteken: dit bly soos dit nou is. */
let werk = { gehoor: [], keuse: {}, nota: {} };
try { werk = { ...werk, ...JSON.parse(localStorage.getItem(SLEUTEL) ?? "{}") }; } catch { /* begin skoon */ }
function bêre() {
  werk.verander = Date.now();
  skryf();
}
function skryf() {
  try { localStorage.setItem(SLEUTEL, JSON.stringify(werk)); } catch {
    berig("Die foon wou dit nie stoor nie. Moenie die bladsy toemaak voor jy dit gestuur het nie.", 0);
  }
}
/** Die opsies van ’n klank; die eerste is wat nou op die webwerf is. */
const opsies = (k) => [{ id: `${k}-nou`, n: "Soos dit nou is", f: KLANKE[k].f, nou: true }, ...KLANKE[k].ops];
const keuse = (k) => (werk.keuse[k] === "geen" || KLANKE[k].ops.some((o) => o.id === werk.keuse[k]) ? werk.keuse[k] : `${k}-nou`);
const gehoor = (k) => opsies(k).some((o) => werk.gehoor.includes(o.id));
const klankeVan = (s) => PLEKKE[s.id].map((p) => p.k);

// ---------- klank ----------
let ac = null, besig = null;
const bande = new Map();
const adres = (o, f) => (o.nou ? `../klank/effekte/${f}.mp3` : `opsies/${f}.mp3`);
function haal(pad) {
  if (!bande.has(pad)) {
    bande.set(pad, (async () => {
      const r = await fetch(pad);
      if (!r.ok) throw new Error(pad);
      return new OfflineAudioContext(1, 1, 44100).decodeAudioData(await r.arrayBuffer());
    })().catch((fout) => { bande.delete(pad); throw fout; }));
  }
  return bande.get(pad);
}
function stil() {
  if (!besig) return;
  besig.bronne.forEach((b) => { try { b.stop(); } catch { /* klaar */ } });
  clearTimeout(besig.klok);
  besig.b.classList.remove("klink");
  besig = null;
}
async function speel(k, o, b) {
  const selfde = besig?.b === b;
  stil();
  if (selfde) return; // nog ’n tik maak stil
  const ek = besig = { b, bronne: [] };
  b.classList.add("klink");
  try {
    if (!ac) {
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // speel ook as ’n iPhone op stil is
      ac = new AudioContext();
    }
    ac.resume(); // binne die aanraking self, anders bly ’n iPhone stil
    const lêers = await Promise.all(o.f.map((f) => haal(adres(o, f))));
    if (ac.state !== "running") await ac.resume();
    if (besig !== ek) return;
    const { na, tel = 1 } = KLANKE[k];
    let t = ac.currentTime + 0.05, einde = t;
    for (let i = 0; i < Math.max(tel, lêers.length); i++) {
      const bron = ac.createBufferSource();
      bron.buffer = lêers[i % lêers.length];
      bron.connect(ac.destination);
      bron.start(t);
      ek.bronne.push(bron);
      einde = t + bron.buffer.duration;
      t += na ?? bron.buffer.duration + 0.4;
    }
    ek.klok = setTimeout(stil, (einde - ac.currentTime) * 1000);
    if (!werk.gehoor.includes(o.id)) { werk.gehoor.push(o.id); bêre(); }
    b.classList.add("gehoor");
  } catch (fout) {
    console.error(fout);
    if (besig === ek) stil();
    berig("Hierdie klank wou nie laai nie. Kyk of daar internet is, en probeer weer.");
  }
}

// ---------- skerm 1: stories ----------
const klaarMet = (s) => klankeVan(s).every(gehoor);
function stand(s) {
  const l = klankeVan(s), n = l.filter(gehoor).length;
  return `${n} van ${l.length}`;
}
const sleutelreël = (naam, teks, klas = "") => el("li", {}, el("span", { class: `rond ${klas}` }, ikoon(naam)), el("span", { teks }));
function tuis() {
  const begin = werk.gehoor.length || Object.keys(werk.nota).length;
  wys([
    el("div", { class: "balk" }, el("button", { type: "button", op: () => { location.href = "../index.html"; } }, ikoon("terug"), "Tuisblad")),
    el("h1", { tabindex: "-1", teks: "Help ons klanke kies" }),
    el("p", { class: "inleiding", teks: "Kies ’n storie en luister. Is dit nou reeds die beste, los dit net so." }),
    el("ul", { class: "sleutel" }, sleutelreël("speel", "Luister", "speel"), sleutelreël("merk", "Kies hierdie een"),
      sleutelreël("geen", "Nie een pas nie"), sleutelreël("nota", "Skryf iets")),
    el("ul", { class: "lys stories" }, ...stories.map((s) => el("li", {}, el("button", { type: "button", op: () => gaan(s.id) },
      el("img", { src: `../${s.kenteken}`, alt: "", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: s.titel }), el("span", { class: "stand", "aria-label": `${stand(s)} klanke geluister`, teks: stand(s) })),
      merk(klaarMet(s)))))),
    begin && stuurvak(),
    el("p", { class: "klein", teks: "Jy kan niks breek nie. Jou keuses bly op hierdie foon tot jy dit self stuur." }),
    bronne(),
  ]);
}
function bronne() {
  const lys = [...new Set(Object.values(KLANKE).flatMap((k) => k.ops.flatMap((o) => o.b.split("; "))))].sort();
  return el("details", { class: "bronne" }, el("summary", { teks: "Waar die klanke vandaan kom" }),
    el("p", { teks: "Die ander opsies is gesny, sterker of sagter gemaak, en party is stadiger gemaak of saamgevoeg." }),
    el("ul", {}, ...lys.map((b) => el("li", { teks: b })),
      el("li", {}, el("a", { href: "../klank/effekte/BRONNE.md", teks: "Die klanke wat nou op die webwerf is" })),
      ...[["CC0", "https://creativecommons.org/publicdomain/zero/1.0/"], ["CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"],
        ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], ["ODC-By", "https://opendatacommons.org/licenses/by/1-0/"]]
        .map(([teks, href]) => el("li", {}, el("a", { href, teks: `Lisensie ${teks}` })))));
}

// ---------- skerm 2: een storie ----------
/** Die sin waarin die klankwoord staan. */
function sin(s, p) {
  if (!p.w.startsWith("*")) return [p.w];
  const n = s.tonele[p.t].narration, i = n.indexOf(p.w);
  if (i < 0) return [el("em", { teks: p.w.replaceAll("*", "") })];
  const skoon = (x) => x.replaceAll("*", "");
  const agter = n.slice(i + p.w.length);
  const voor = n.slice(0, i).match(/(?:^|[.!?…][”*]* |\n)([^.!?\n]*)$/)?.[1] ?? "";
  const klaar = voor && /[.!?]\*$/.test(p.w) && !/^”? ?[a-zê]/.test(agter); // die woord maak self die sin toe
  return [skoon(voor), el("em", { teks: skoon(p.w) }), klaar ? "" : skoon(agter.match(/^[^.!?\n]*[.!?…]?”?/)[0])];
}
function kaart(s, p) {
  const k = p.k, v = KLANKE[k], t = s.tonele[p.t];
  const tik = merk(gehoor(k));
  const vak = el("article", { class: "kaart", "aria-label": v.n });
  const groep = `keuse-${k}`;
  const lys = el("ul", { class: "opsies", role: "radiogroup", "aria-label": `Kies: ${v.n}` });
  const stel = (id) => { if (id === `${k}-nou`) delete werk.keuse[k]; else werk.keuse[k] = id; bêre(); teken(); };
  const rye = opsies(k).map((o, i) => {
    const luister = el("button", { type: "button", class: `rond speel ${werk.gehoor.includes(o.id) ? "gehoor" : ""}`, "aria-label": `Luister ${i + 1}: ${o.n}`,
      op: async () => { await speel(k, o, luister); if (gehoor(k) && !tik.classList.contains("klaar")) { tik.classList.add("klaar"); tik.setAttribute("aria-label", "Geluister"); tik.append(ikoon("merk")); voet(s); } } }, ikoon("speel"));
    const kies = el("button", { type: "button", class: "rond kies", role: "radio", name: groep, "aria-label": `Kies ${i + 1}: ${o.n}`, op: () => stel(o.id) }, ikoon("merk"));
    const ry = el("li", { class: "opsie", role: "none" }, luister, el("span", { class: "wat", teks: o.n }), kies);
    return { o, ry, kies };
  });
  lys.append(...rye.map((r) => r.ry));
  const geen = el("button", { type: "button", class: "rond", "aria-label": "Nie een pas nie", op: () => stel(keuse(k) === "geen" ? `${k}-nou` : "geen") }, ikoon("geen"));
  const veld = el("textarea", { lang: "af", rows: 2, maxlength: 400, "aria-label": `Nota oor: ${v.n}`, placeholder: "Byvoorbeeld: Te hard, of moet dieper klink." });
  veld.value = werk.nota[k] ?? "";
  veld.hidden = !veld.value;
  const nota = el("button", { type: "button", class: "rond", "aria-label": "Skryf iets", "aria-expanded": String(!veld.hidden), op: () => {
    if (veld.value.trim()) { veld.hidden = false; veld.focus(); return; } // ’n geskrewe nota bly sigbaar
    veld.hidden = !veld.hidden;
    nota.setAttribute("aria-expanded", String(!veld.hidden));
    if (!veld.hidden) veld.focus();
  } }, ikoon("nota"));
  veld.addEventListener("input", () => {
    const w = veld.value.replace(/\s+/g, " ").trim();
    if (w) werk.nota[k] = w; else delete werk.nota[k];
    nota.setAttribute("aria-pressed", String(!!w));
    bêre();
    voet(s);
  });
  nota.setAttribute("aria-pressed", String(!!veld.value));
  const woord = el("p", { teks: "Nie een pas nie" });
  function teken() {
    const nou = keuse(k);
    for (const { o, ry, kies } of rye) { ry.classList.toggle("gekies", o.id === nou); kies.setAttribute("aria-checked", String(o.id === nou)); }
    geen.setAttribute("aria-pressed", String(nou === "geen"));
    woord.hidden = nou !== "geen";
    voet(s);
  }
  const sinne = [p, ...(p.ook ?? [])].map((q) => el("p", { class: "sin" }, ...sin(s, q)));
  vak.append(el("div", { class: "kop" }, el("img", { src: t.prent, alt: "", loading: "lazy", width: 101, height: 101 }),
    el("div", {}, v.nuut && el("span", { class: "nuut", teks: "Nuut" }), el("h2", { teks: v.n }), ...sinne), tik), lys, el("div", { class: "ander" }, geen, nota, woord), veld);
  teken();
  return vak;
}
function voet(s) {
  const i = stories.indexOf(s), volg = stories[i + 1];
  const klaar = klaarMet(s);
  onder.replaceChildren(el("div", { class: "binne" }, volg && klaar
    ? knop(`Volgende: ${volg.titel}`, () => gaan(volg.id), "vol") : knop(klaar ? "Klaar, stuur" : `${stand(s)} geluister`, () => gaan("stuur"), klaar ? "vol" : "")));
}
function storieskerm(s) {
  wys([
    el("div", { class: "balk" }, el("button", { type: "button", op: () => gaan("") }, ikoon("terug"), "Stories")),
    el("h1", { tabindex: "-1", teks: s.titel }),
    el("div", { class: "kaarte" }, ...PLEKKE[s.id].map((p) => kaart(s, p))),
  ]);
  voet(s);
  for (const k of klankeVan(s)) for (const o of opsies(k)) for (const f of o.f) haal(adres(o, f)).catch(() => {}); // dan speel die eerste tik dadelik
}

// ---------- stuur ----------
/** Mense lees dit in WhatsApp; keuses_in.py lees net die reëls wat met [ begin, en die Nota daaronder. */
function briefie() {
  const wat = { geen: [], ander: [], goed: [], nie: [] };
  for (const [k, v] of Object.entries(KLANKE)) {
    const id = keuse(k), o = v.ops.find((x) => x.id === id), nota = werk.nota[k];
    const waar = stories.filter((s) => klankeVan(s).includes(k)).map((s) => s.titel).join(", ");
    const groep = id === "geen" ? "geen" : o ? "ander" : gehoor(k) || nota ? "goed" : "nie";
    wat[groep].push(`[${k}] ${id === "geen" ? "geen" : o ? o.id : groep === "goed" ? "nou" : "nie"}: ${v.n}${o ? `, ${o.n}` : ""} (${waar})${nota ? `\n  Nota: ${nota}` : ""}`);
  }
  const deel = (kop, l) => (l.length ? `${kop} (${l.length})\n${l.join("\n")}\n` : "");
  return `Klankkeuses vir die stories, ${new Date().toLocaleDateString("af-ZA", { day: "numeric", month: "long", year: "numeric" })}\n\n${[
    deel("NEEM ’N ANDER EEN", wat.ander), deel("NIE EEN PAS NIE", wat.geen), deel("GOED SOOS DIT IS", wat.goed), deel("NOG NIE GELUISTER NIE", wat.nie)].filter(Boolean).join("\n")}`;
}
function stuurvak() {
  const vak = el("section", { class: "stuur" });
  const lêer = new File([briefie()], "klankkeuses.txt", { type: "text/plain" });
  const klaar = () => { werk.gestuur = Date.now(); skryf(); };
  const almal = werk.gestuur && werk.gestuur >= (werk.verander ?? 0);
  const alles = stories.every(klaarMet);
  const perStoor = () => {
    const stappe = el("div", { class: "stappe", hidden: true },
      el("ol", {},
        el("li", { teks: "Maak WhatsApp oop, en die gesprek waarheen dit moet gaan." }),
        el("li", { teks: "Druk op die skuifspeld (of die +) en kies “Dokument”." }),
        el("li", { teks: `Kies ${lêer.name}. Dit is een van die nuutste lêers.` })),
      knop("Ek het dit gestuur", () => { klaar(); teken(); berig("Baie dankie!"); }));
    vak.replaceChildren(el("p", { teks: "Eers stoor jy die lêer, en dan stuur jy dit met WhatsApp of e-pos." }),
      el("a", { class: "knop vol", href: URL.createObjectURL(lêer), download: lêer.name, teks: "Stoor dit", op: () => { stappe.hidden = false; } }), stappe);
  };
  if (!navigator.canShare?.({ files: [lêer] })) { perStoor(); return vak; }
  const b = knop(almal ? "Stuur weer" : alles ? "Stuur" : "Stuur wat klaar is", async () => {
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
  vak.append(el("p", { teks: almal ? "Jy het dit gestuur. Verander jy nog iets, stuur dit net weer." : "Druk hier en kies WhatsApp. Jou keuses bly ook hier." }),
    b, skakel("Werk dit nie? Stoor dit eers", perStoor));
  return vak;
}
function stuurskerm() {
  const nog = stories.filter((s) => !klaarMet(s));
  wys([
    el("div", { class: "balk" }, el("button", { type: "button", op: () => gaan("") }, ikoon("terug"), "Stories")),
    el("h1", { tabindex: "-1", teks: nog.length ? "Stuur jou keuses" : "Alles is klaar!" }),
    el("p", { class: "inleiding", teks: nog.length ? `Nog nie klaar nie: ${nog.map((s) => s.titel).join(", ")}. Jy kan ook nou al stuur.` : "Baie dankie! Nou kan jy dit stuur." }),
    stuurvak(),
  ]);
}

// ---------- begin ----------
function teken() {
  stil();
  const hek = location.hash.slice(1);
  const s = stories.find((x) => x.id === hek);
  if (s) storieskerm(s);
  else if (hek === "stuur") stuurskerm();
  else tuis();
  scrollTo(0, 0);
  blad.querySelector("h1")?.focus({ preventScroll: true });
}
async function haalJson(pad) {
  const r = await fetch(pad, { cache: "no-cache" });
  if (!r.ok) throw new Error(pad);
  return r.json();
}
try {
  const [lys, v] = await Promise.all([haalJson("../inhoud/verhale.json"), haalJson("klanke.json")]);
  KLANKE = v.klanke;
  PLEKKE = v.plekke;
  stories = await Promise.all(lys.stories.filter((s) => PLEKKE[s.id]).map(async (s) => {
    const d = await haalJson(`../inhoud/${s.id}.json`);
    const prente = new Map(d.assets.map((a) => [a.id, a.files?.[0]?.file]));
    return { id: s.id, titel: s.title, kenteken: s.badge,
      tonele: Object.fromEntries(d.scenes.map((t) => [t.id, { narration: t.narration, prent: `../beelde/${s.id}/${prente.get(t.asset_id)}` }])) };
  }));
  for (const s of stories) PLEKKE[s.id] = PLEKKE[s.id].filter((p) => s.tonele[p.t] && KLANKE[p.k]);
  addEventListener("hashchange", teken);
  teken();
} catch (fout) {
  console.error(fout);
  wys([el("h1", { teks: "Dit wou nie oopmaak nie" }), el("p", { class: "inleiding", teks: "Kyk of daar internet is, en probeer weer." })],
    [knop("Probeer weer", () => location.reload(), "vol")]);
}
