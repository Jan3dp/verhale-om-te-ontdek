// ’n Eenvoudige opname-app: kies ’n storie, lees een kort stukkie op ’n slag, en stuur die storie as een lêer.
import * as stoor from "./stoor.js";
import { verdeel, vinger } from "./blokke.js";
import { stem } from "./stem.js";
import { zip } from "./zip.js";

const blad = document.getElementById("blad");
const onder = document.getElementById("onder");
const berigvak = document.getElementById("berig");
const IKOON = { terug: "M15 5l-7 7 7 7", merk: "M5 13l5 5 9-11" };
const NIE_GEHOOR = 0.006; // onder hierdie piek is daar omtrent niks op die band nie

let stories = [];
let opname = null; // die opname wat nou loop
let speler = null; // wat nou speel
let beurt = 0; // tel elke skerm, sodat ’n stadige antwoord nie ’n nuwer skerm oorskryf nie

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
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", IKOON[naam]);
  s.append(p);
  return s;
}
const knop = (teks, op, klas = "", ...voor) => el("button", { type: "button", class: `knop ${klas}`, op }, ...voor, teks);
const tyd = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const onthou = {
  lees(k) { try { return localStorage.getItem(`verhale-opneem:${k}`); } catch { return null; } },
  skryf(k, v) { try { localStorage.setItem(`verhale-opneem:${k}`, v); } catch { /* nie nodig nie */ } },
};
let berigklok;
function berig(teks, lank = 6000) {
  berigvak.textContent = teks;
  clearTimeout(berigklok);
  if (lank) berigklok = setTimeout(() => { berigvak.textContent = ""; }, lank);
}
addEventListener("pointerdown", () => { berigvak.textContent = ""; });

const gaan = (hek) => { location.hash = hek; };
function balk(teks, op, ...regs) {
  return el("div", { class: "balk" }, el("button", { type: "button", op }, ikoon("terug"), teks), ...regs);
}
function wys(inhoud, voet = []) {
  blad.replaceChildren(...inhoud.filter(Boolean));
  onder.replaceChildren(...(voet.length ? [el("div", { class: "binne" }, ...voet.filter(Boolean))] : []));
}

/** Wat is opgeneem? Voeg by elke toneel van ’n storie sy stukkies, soos die teks nou is. */
async function plan() {
  const o = [...(await stoor.oorsig()).values()];
  return new Map(stories.map((s) => {
    const tonele = s.tonele.map((t) => {
      const eie = o.filter((x) => x.sleutel === t.sleutel || x.sleutel.startsWith(`${t.sleutel}#`));
      const blokke = verdeel(t.teks, eie.filter((x) => x.teks && !x.opsy)).map(({ teks, opname }) => ({
        toneel: t, klaar: false, ...opname, leesteks: teks, sleutel: opname?.sleutel ?? `${t.sleutel}#${vinger(teks)}`,
      }));
      const gebruik = new Set(blokke.map((k) => k.sleutel));
      // Iets is hier gelees wat nie meer by die teks pas nie: die woorde het verander.
      const verander = eie.some((x) => x.klaar && !x.opsy && !gebruik.has(x.sleutel));
      return { t, blokke, verander, klaar: blokke.every((k) => k.klaar) };
    });
    const alles = tonele.flatMap((x) => x.blokke);
    return [s.id, { tonele, alles, gelees: alles.filter((k) => k.klaar) }];
  }));
}

// ---------- skerm 1: stories ----------
async function tuis(ek) {
  const p = await plan();
  if (ek !== beurt) return;
  const lys = el("ul", { class: "lys stories" }, ...stories.map((s) => {
    const { alles, gelees } = p.get(s.id);
    const klaar = gelees.length === alles.length;
    return el("li", {}, el("button", { type: "button", op: () => gaan(s.id) },
      el("img", { src: `../${s.kenteken}`, alt: "", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: s.titel }),
        el("span", { class: "stand", teks: klaar ? "Alles is opgeneem" : gelees.length ? `${gelees.length} van ${alles.length} opgeneem` : "Nog nie begin nie" })),
      merk(klaar)));
  }));
  wys([
    balk("Tuisblad", () => { location.href = "../index.html"; }),
    el("h1", { tabindex: "-1", teks: "Lees vir ons ’n storie" }),
    el("p", { class: "inleiding", teks: "Kies ’n storie. Jy lees een kort stukkie op ’n slag, en jy kan enige tyd ophou en later aangaan." }),
    lys,
    el("ul", { class: "wenke" },
      el("li", { teks: "Sit in ’n stil kamer, met die TV en radio af." }),
      el("li", { teks: "Hou die foon omtrent twee handbreedtes van jou mond af." }),
      el("li", { teks: "Lees rustig, soos vir ’n kind op jou skoot." })),
    el("p", { class: "klein", teks: "Jou opnames bly op hierdie foon tot jy dit self stuur. Later sal almal dit op die storie-webwerf kan hoor." }),
  ]);
}
function merk(klaar) {
  return el("span", { class: `merk ${klaar ? "klaar" : ""}`, role: "img", "aria-label": klaar ? "Klaar" : "Nog nie klaar nie" }, klaar && ikoon("merk"));
}

// ---------- skerm 2: een storie ----------
async function storieskerm(s, ek) {
  const { tonele, alles, gelees } = (await plan()).get(s.id);
  if (ek !== beurt) return;
  const eerste = (x) => `${s.id}/${x.t.nommer}/${Math.max(0, x.blokke.findIndex((k) => !k.klaar)) + 1}`;
  const volgende = tonele.find((x) => !x.klaar);
  const lys = el("ol", { class: "lys" }, ...tonele.map((x) => {
    const n = x.blokke.filter((k) => k.klaar).length;
    const stand = x.klaar ? (x.blokke.every((k) => k.gestuur) ? "Gestuur" : "Opgeneem")
      : x.verander ? "Die woorde het verander" : n ? `${n} van ${x.blokke.length} opgeneem` : "Nog nie opgeneem nie";
    return el("li", {}, el("button", { type: "button", op: () => gaan(eerste(x)) },
      el("img", { src: x.t.prent, alt: "", loading: "lazy", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: `${x.t.nommer}. ${x.t.titel}` }), el("span", { class: "stand", teks: stand })),
      merk(x.klaar)));
  }));
  const vak = gelees.length ? el("section", { class: "stuur" }) : null;
  wys([
    balk("Stories", () => gaan("")),
    el("h1", { tabindex: "-1", teks: s.titel }),
    el("p", { class: "inleiding", teks: volgende ? `${gelees.length} van ${alles.length} stukkies opgeneem.` : "Alles is opgeneem. Baie dankie! Nou kan jy dit stuur." }),
    volgende ? null : vak,
    lys,
    volgende ? vak : null,
  ], volgende ? [knop(gelees.length ? "Gaan aan met lees" : "Begin lees", () => gaan(eerste(volgende)), "vol")] : []);
  if (vak) stuurvak(vak, s, gelees, alles, ek);
}

/**
 * Een lêer met alles wat tot nou toe vir die storie gelees is, en watter woorde in watter stukkie is: op Android ’n MP3
 * (sien stem.js), op iPhone ’n ZIP met ’n inhoud.json. Die lêer moet klaar wees vóór sy druk, want die foon laat stuur net dadelik ná ’n druk toe.
 */
async function stuurvak(vak, s, gelees, alles, ek) {
  const wag = knop("Maak reg om te stuur …", null, "vol");
  wag.disabled = true;
  vak.replaceChildren(wag);
  const lêers = [], inhoud = [], pogings = [];
  for (const [n, k] of gelees.entries()) {
    const { goed } = await stoor.kry(k.sleutel);
    if (!goed) continue;
    const mp3 = goed.mp3 ?? await maakMp3(k.sleutel, goed);
    if (ek !== beurt) return;
    const agter = mp3 ? "mp3" : /mp4/.test(goed.tipe) ? "m4a" : "weba";
    const naam = `${String(n + 1).padStart(2, "0")}_${k.toneel.id}.${agter}`;
    lêers.push({ naam, data: new Uint8Array(mp3 ?? goed.data) });
    // k.teks is wat sy gelees het, nie wat die storie dalk nou sê nie.
    inhoud.push({ lêer: naam, storie: s.id, toneel: k.toneel.id, tyd: Number(goed.id.split("|")[1]), teks: k.teks });
    pogings.push([k.sleutel, goed.id]);
  }
  lêers.push({ naam: "inhoud.json", data: new TextEncoder().encode(JSON.stringify({ weergawe: 1, opnames: inhoud }, null, 1)) });
  const lêer = new File([zip(lêers)], `stem_${s.id}.zip`, { type: "application/zip" });
  // Chrome en ander blaaiers op Android weier om ’n ZIP te deel, maar ’n MP3 is reg. Wou die foon nie MP3’s maak nie, bly net die ZIP oor.
  const apple = /^Apple/.test(navigator.vendor);
  const heel = lêers.slice(0, -1).every((x) => x.naam.endsWith(".mp3"));
  const deel = apple ? lêer : heel && new File([stem(`${s.titel}, voorgelees`, inhoud.map((o, n) => ({ ...o, data: lêers[n].data })))], `stem_${s.id}.mp3`, { type: "audio/mpeg" });
  const klaar = async () => {
    await Promise.all(pogings.map(([sleutel, id]) => stoor.verander(sleutel, (r) => {
      if (r.goed?.id === id) r.goed.gestuur = Date.now();
      return r;
    })));
    if (ek === beurt) teken();
  };
  const teks = gelees.every((k) => k.gestuur) ? "Stuur weer" : gelees.length === alles.length ? "Stuur die storie" : "Stuur wat klaar is";

  // As deel nie werk nie: stoor die ZIP en heg dit self aan.
  const perStoor = () => {
    const stappe = el("div", { class: "stappe", hidden: true },
      el("ol", {},
        el("li", { teks: "Maak WhatsApp oop, en die gesprek waarheen dit moet gaan." }),
        el("li", { teks: "Druk op die skuifspeld (of die +) en kies “Dokument”." }),
        el("li", { teks: `Kies ${lêer.name}. Dit is een van die nuutste lêers.` })),
      knop("Ek het dit gestuur", async () => { await klaar(); berig("Dankie!"); }));
    const a = el("a", { class: "knop vol", href: URL.createObjectURL(lêer), download: lêer.name, teks: "Stoor dit op die foon", op: () => { stappe.hidden = false; } });
    vak.replaceChildren(el("p", { teks: "Eers stoor jy dit op die foon, en dan stuur jy dit met WhatsApp." }), a, stappe);
  };
  if (!deel || !navigator.canShare?.({ files: [deel] })) return perStoor();
  const b = knop(teks, async () => {
    b.disabled = true;
    try {
      await navigator.share({ files: [deel] });
      await klaar();
      berig("Dankie! Kyk net gou in die ander app of dit regtig gestuur is.", 9000);
    } catch (fout) {
      if (fout.name !== "AbortError") { berig("Dit wou nie stuur nie. Stoor dit eers op die foon."); perStoor(); }
    }
    b.disabled = false;
  }, "vol");
  vak.replaceChildren(el("p", { teks: "Druk hier en kies WhatsApp. Die opnames bly ook op jou foon." }), b,
    el("button", { type: "button", class: "skakel", teks: "Werk dit nie? Stoor dit op die foon", op: perStoor }));
}

// ---------- skerm 3: een stukkie ----------
async function stukskerm(s, i, n, ek, sê) {
  const { tonele } = (await plan()).get(s.id);
  const x = tonele[i];
  n = Math.min(n, x.blokke.length - 1);
  const k = x.blokke[n];
  const r = await stoor.kry(k.sleutel);
  if (ek !== beurt) return;
  const weer = (sê2) => { const nuwe = ++beurt; stop(); return stukskerm(s, i, n, nuwe, sê2); };
  const neem = () => begin(k, weer);
  const kop = [
    balk("Terug", () => gaan(s.id),
      el("span", { class: "waar", teks: `${i + 1} van ${tonele.length}` }),
      el("button", { type: "button", class: "letters", "aria-label": "Maak die letters groter of kleiner", op: letters, teks: "Aa" })),
    el("h1", { tabindex: "-1", teks: x.t.titel }),
    x.blokke.length > 1 ? el("div", { class: "nommers", role: "group", "aria-label": "Stukkies" }, ...x.blokke.map((q, m) =>
      el("button", { type: "button", class: q.klaar ? "klaar" : "", "aria-current": m === n ? "step" : null,
        "aria-label": `Stukkie ${m + 1}${q.klaar ? ", klaar" : ""}`, op: () => gaan(`${s.id}/${i + 1}/${m + 1}`) }, q.klaar && m !== n ? ikoon("merk") : String(m + 1)))) : null,
  ];
  const na = x.blokke[n + 1] ? `${s.id}/${i + 1}/${n + 2}` : tonele[i + 1] ? `${s.id}/${i + 2}/1` : s.id;
  let voet;
  if (r.nuut) {
    kop.push(el("p", { class: "vra", teks: r.goed ? "Jy het nou twee opnames van hierdie stukkie. Luister, en kies watter een ons hou." : "Hierdie opname is dalk afgesny. Luister eers of dit reg is." }));
    const kies = (fn) => async () => { await stoor.verander(k.sleutel, ({ goed, nuut, ...res }) => ({ ...res, ...fn({ goed, nuut }) })); weer(); };
    voet = [
      el("div", { class: "ry" }, r.goed ? luister("Luister na oue", r.goed) : null, luister(r.goed ? "Luister na nuwe" : "Luister", r.nuut)),
      el("div", { class: "ry" },
        knop(r.goed ? "Hou die oue" : "Gooi weg", kies(({ goed }) => (goed ? { goed } : {}))),
        knop(r.goed ? "Hou die nuwe" : "Hou dit", kies(({ nuut }) => ({ goed: nuut })), "vol")),
    ];
  } else if (r.goed) {
    if (x.blokke.length === 1 && verdeel(x.t.teks, []).length > 1) {
      kop.push(el("div", { class: "vra" }, el("p", { teks: "Hierdie hele deel is in een opname." }),
        el("button", { type: "button", class: "skakel", teks: "Lees dit liewer in kort stukkies", op: async () => {
          await stoor.verander(k.sleutel, (q) => ({ ...q, opsy: true }));
          weer();
        } })));
    }
    voet = [
      el("div", { class: "ry" }, luister("Luister", r.goed), knop("Neem weer op", neem)),
      knop(na === s.id ? "Klaar" : "Volgende stukkie", () => gaan(na), "vol"),
    ];
  } else {
    if (x.verander) kop.push(el("p", { class: "vra", teks: "Die woorde van hierdie stukkie het verander. Lees dit asseblief weer." }));
    voet = [knop("Neem op", neem, "neem", el("span", { class: "kol" }))];
  }
  if (sê) kop.push(el("p", { class: "vra", role: "status", teks: sê }));
  wys([...kop, leesteks(k.leesteks)], voet);
}
function leesteks(teks) {
  return el("div", { class: "lees" }, ...teks.split("\n\n").map((a) =>
    el("p", {}, ...a.split(/\*(.+?)\*/).map((d, i) => (i % 2 ? el("em", { teks: d }) : d)))));
}
const GROOTTES = ["1.3rem", "1.5rem", "1.8rem", "2.1rem"];
function stelLetters(n) { document.documentElement.style.setProperty("--lees", GROOTTES[n]); }
function letters() {
  const n = (Number(onthou.lees("letters") ?? 1) + 1) % GROOTTES.length;
  onthou.skryf("letters", n);
  stelLetters(n);
}

// ---------- luister ----------
function stop() {
  speler?.();
  speler = null;
}
function luister(teks, poging) {
  const b = knop(teks, () => {
    const speel = b.dataset.speel;
    stop();
    if (speel) return;
    const adres = URL.createObjectURL(poging.mp3 ? new Blob([poging.mp3], { type: "audio/mpeg" }) : new Blob([poging.data], { type: poging.tipe }));
    const a = new Audio(adres);
    const einde = () => {
      a.pause();
      URL.revokeObjectURL(adres);
      b.textContent = teks;
      delete b.dataset.speel;
      if (speler === einde) speler = null;
    };
    speler = einde;
    b.dataset.speel = "1";
    b.textContent = "Stop";
    a.addEventListener("ended", einde);
    a.play().catch(() => { if (speler === einde) { einde(); berig("Ek kon dit nie speel nie. Probeer weer."); } });
  });
  return b;
}

// ---------- opneem ----------
function hoekom(fout) {
  if (fout?.name === "NotAllowedError") return "Die foon laat my nie toe om te luister nie. Druk weer op “Neem op” en kies “Laat toe”. Help dit nie, kyk in die foon se instellings of die blaaier die mikrofoon mag gebruik.";
  if (fout?.name === "NotReadableError") return "Iets anders gebruik nou die mikrofoon. Is jy dalk in ’n oproep? Probeer daarna weer.";
  return "Ek kan nie by die mikrofoon uitkom nie. Maak hierdie bladsy in Chrome of Safari oop en probeer weer.";
}

let vra = false;
async function begin(k, terug) {
  if (opname || vra) return;
  vra = true;
  stop();
  const ek = beurt;
  let stroom, ctx;
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("geen mikrofoon");
    // Die foon se oproepfilters maak ’n stem dun, so ons sit hulle af.
    stroom = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (ek !== beurt || document.hidden) { stroom.getTracks().forEach((x) => x.stop()); return; }
    const soorte = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
    if (/^Apple/.test(navigator.vendor)) soorte.reverse(); // Safari se eie formaat is mp4
    const tipe = soorte.find((x) => MediaRecorder.isTypeSupported(x));
    const band = new MediaRecorder(stroom, { ...(tipe && { mimeType: tipe }), audioBitsPerSecond: 128000 });
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
    const meet = ctx.createAnalyser();
    meet.fftSize = 1024;
    ctx.createMediaStreamSource(stroom).connect(meet);
    neemOp(k, terug, { stroom, ctx, band, meet });
  } catch (fout) {
    stroom?.getTracks().forEach((x) => x.stop());
    ctx?.close();
    berig(hoekom(fout), 0);
  } finally {
    vra = false;
  }
}

function neemOp(k, terug, { stroom, ctx, band, meet }) {
  const sessie = `${k.sleutel}|${Date.now()}`;
  const stukke = [];
  let n = 0, piek = 0, slot, raamnr, klaar;
  const van = performance.now();
  const sekondes = () => (performance.now() - van) / 1000;
  const eie = { stop: () => { if (band.state !== "inactive") band.stop(); }, klaar: new Promise((ja) => { klaar = ja; }) };
  opname = eie;
  navigator.wakeLock?.request("screen").then((s) => { if (opname === eie) slot = s; else s.release(); }).catch(() => {});

  const klok = el("span", { teks: "0:00" });
  const vul = el("i");
  onder.replaceChildren(el("div", { class: "binne" },
    el("div", { class: "loop" }, klok, el("div", { class: "meter", role: "img", "aria-label": "Hoe hard ek jou hoor" }, vul)),
    knop("Stop", eie.stop, "neem", el("span", { class: "blok" }))));

  const golf = new Float32Array(meet.fftSize);
  const loop = () => {
    meet.getFloatTimeDomainData(golf);
    let h = 0;
    for (const v of golf) h = Math.max(h, Math.abs(v));
    if (sekondes() > 0.4) piek = Math.max(piek, h); // die druk op die knoppie tel nie
    vul.style.transform = `scaleX(${Math.min(1, Math.sqrt(h) * 1.2)})`;
    klok.textContent = tyd(sekondes());
    raamnr = requestAnimationFrame(loop);
  };
  loop();

  const skryf = [];
  band.ondataavailable = (e) => {
    if (!e.data.size) return;
    const nr = n++;
    skryf.push(e.data.arrayBuffer().then((b) => {
      stukke[nr] = b;
      return stoor.stukIn(sessie, nr, { data: b, tipe: band.mimeType, teks: k.leesteks }).catch(() => {});
    }));
  };
  band.onerror = eie.stop;
  stroom.getAudioTracks()[0].onended = eie.stop; // byvoorbeeld as iemand bel
  band.onstop = async () => {
    const duur = sekondes();
    cancelAnimationFrame(raamnr);
    stroom.getTracks().forEach((x) => x.stop());
    ctx.close();
    slot?.release();
    onder.replaceChildren(el("div", { class: "binne" }, el("p", { teks: "Stoor jou opname …" })));
    let sê;
    try {
      await Promise.all(skryf);
      if (!stukke.length || duur < 1) {
        sê = "Dit was te kort. Druk op “Neem op”, lees die stukkie, en druk dan eers op “Stop”.";
        await stoor.stukkeUit(sessie);
      } else {
        const poging = { id: sessie, data: await new Blob(stukke).arrayBuffer(), tipe: band.mimeType || "audio/mp4", sekondes: duur };
        await bêre(k.sleutel, k.leesteks, poging);
        await stoor.stukkeUit(sessie);
        if (piek < NIE_GEHOOR) sê = "Ek het amper niks gehoor nie. Luister eers of jou stem daar is.";
        maakMp3(k.sleutel, poging);
      }
    } catch {
      sê = "Die foon kon nie die opname stoor nie. Daar is dalk nie genoeg plek op die foon nie.";
    }
    opname = null;
    klaar();
    if (eie.stil) return;
    terug(sê);
  };
  band.start(1000);
}

/** ’n Eerste opname word dadelik gehou. Is daar al een, wag die nuwe tot sy kies. */
const bêre = (sleutel, teks, poging) => stoor.verander(sleutel, (r) => ({ ...r, teks, ...(r.goed || poging.onklaar ? { nuut: poging } : { goed: poging }) }));

document.addEventListener("visibilitychange", () => { if (document.hidden) { opname?.stop(); stop(); } });
addEventListener("pagehide", () => opname?.stop());

// ---------- MP3 ----------
let werker, wagters = new Map(), nommer = 0;
const besig = new Map();
function kodeer(golf, tempo) {
  if (!werker) {
    werker = new Worker("mp3.js");
    werker.onmessage = ({ data }) => { wagters.get(data.nr)?.(data.mp3 ?? null); wagters.delete(data.nr); };
    werker.onerror = () => { for (const f of wagters.values()) f(null); wagters.clear(); werker.terminate(); werker = null; };
  }
  return new Promise((ja) => {
    const nr = ++nommer;
    wagters.set(nr, ja);
    werker.postMessage({ nr, golf, tempo }, [golf.buffer]);
  });
}
/** Gee die MP3 terug, of null as die foon dit nie kan maak nie; dan stuur ons die oorspronklike opname. */
function maakMp3(sleutel, poging) {
  if (!besig.has(poging.id)) besig.set(poging.id, (async () => {
    try {
      const TEMPO = 44100;
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, TEMPO);
      const b = await ctx.decodeAudioData(poging.data.slice(0));
      if (b.duration < poging.sekondes * 0.9 - 1) return null; // iets het weggeraak: hou liewer die oorspronklike
      const golf = b.getChannelData(0).slice();
      const mp3 = await kodeer(golf, TEMPO);
      if (mp3) {
        await stoor.verander(sleutel, (r) => {
          for (const p of [r.goed, r.nuut]) if (p?.id === poging.id) Object.assign(p, { mp3, sekondes: b.duration, data: undefined }); // een kopie is genoeg; spaar plek
          return r;
        });
      }
      return mp3;
    } catch {
      return null;
    } finally {
      besig.delete(poging.id);
    }
  })());
  return besig.get(poging.id);
}

// ---------- begin ----------
async function teken() {
  const ek = ++beurt;
  if (opname) { opname.stil = true; opname.stop(); await opname.klaar; }
  if (ek !== beurt) return;
  stop();
  const [id, nr, stuk] = location.hash.slice(1).split("/");
  const s = stories.find((x) => x.id === id);
  const i = Number(nr) - 1;
  if (!s) await tuis(ek);
  else if (s.tonele[i]) await stukskerm(s, i, Math.max(0, (Number(stuk) || 1) - 1), ek);
  else await storieskerm(s, ek);
  if (ek !== beurt) return;
  scrollTo(0, 0);
  blad.querySelector("h1")?.focus({ preventScroll: true });
}

async function laai() {
  const haal = async (p) => { const r = await fetch(`../inhoud/${p}.json`, { cache: "no-cache" }); if (!r.ok) throw new Error(p); return r.json(); };
  const lys = (await haal("verhale")).stories;
  return Promise.all(lys.map(async (v) => {
    const d = await haal(v.id);
    const prente = new Map(d.assets.map((a) => [a.id, a.files?.[0]?.file]));
    return {
      id: v.id, titel: v.title, kenteken: v.badge,
      tonele: d.scenes.map((t, i) => ({
        id: t.id, sleutel: `${v.id}/${t.id}`, nommer: i + 1, titel: t.title, teks: t.narration,
        prent: `../beelde/${v.id}/${prente.get(t.asset_id)}`,
      })),
    };
  }));
}

async function red() {
  for (const [sessie, stukke] of await stoor.verlore()) {
    const data = await new Blob(stukke.map((x) => x.data)).arrayBuffer();
    await bêre(sessie.split("|")[0], stukke[0].teks, { id: sessie, data, tipe: stukke[0].tipe, sekondes: stukke.length, onklaar: true });
    await stoor.stukkeUit(sessie);
  }
}

/** Die eerste weergawe het ’n hele toneel op ’n slag opgeneem, sonder die teks. Die stories se woorde was toe nog soos nou. */
async function gradeerOp() {
  const o = await stoor.oorsig();
  for (const t of stories.flatMap((s) => s.tonele)) {
    if (o.has(t.sleutel) && !o.get(t.sleutel).teks) await stoor.verander(t.sleutel, (r) => ({ ...r, teks: t.teks }));
  }
}

try {
  stelLetters(Number(onthou.lees("letters") ?? 1));
  await stoor.maakOop();
  await red();
  stories = await laai();
  await gradeerOp();
  addEventListener("hashchange", teken);
  await teken();
} catch {
  wys([el("h1", { teks: "Dit wou nie oopmaak nie" }),
    el("p", { class: "inleiding", teks: "Kyk of die foon internet het, en probeer weer. Maak die bladsy in Chrome of Safari oop, en nie in ’n privaat venster nie." })],
  [knop("Probeer weer", () => location.reload(), "vol")]);
}
