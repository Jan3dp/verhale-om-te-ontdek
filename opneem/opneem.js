// ’n Eenvoudige opname-app: kies ’n storie, lees een toneel op ’n slag, en stuur die opnames.
import * as stoor from "./stoor.js";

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

// ---------- skerm 1: stories ----------
async function tuis(ek) {
  const o = await stoor.oorsig();
  if (ek !== beurt) return;
  const lys = el("ul", { class: "lys stories" }, ...stories.map((s) => {
    const n = s.tonele.filter((t) => o.get(t.sleutel)?.klaar).length;
    const klaar = n === s.tonele.length;
    return el("li", {}, el("button", { type: "button", op: () => gaan(s.id) },
      el("img", { src: `../${s.kenteken}`, alt: "", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: s.titel }),
        el("span", { class: "stand", teks: klaar ? "Alles is opgeneem" : n ? `${n} van ${s.tonele.length} opgeneem` : "Nog nie begin nie" })),
      merk(klaar)));
  }));
  wys([
    el("h1", { tabindex: "-1", teks: "Lees vir ons ’n storie" }),
    el("p", { class: "inleiding", teks: "Kies ’n storie. Jy lees een stukkie op ’n slag, en jy kan enige tyd ophou en later aangaan." }),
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
  const o = await stoor.oorsig();
  if (ek !== beurt) return;
  const klaar = s.tonele.filter((t) => o.get(t.sleutel)?.klaar);
  const volgende = s.tonele.findIndex((t) => !o.get(t.sleutel)?.klaar);
  const lys = el("ol", { class: "lys" }, ...s.tonele.map((t, i) => {
    const q = o.get(t.sleutel);
    const stand = !q?.klaar ? "Nog nie opgeneem nie" : `${q.gestuur ? "Gestuur" : "Opgeneem"}, ${tyd(q.sekondes)}`;
    return el("li", {}, el("button", { type: "button", op: () => gaan(`${s.id}/${i + 1}`) },
      el("img", { src: t.prent, alt: "", loading: "lazy", width: 83, height: 83 }),
      el("span", {}, el("span", { class: "naam", teks: `${i + 1}. ${t.titel}` }), el("span", { class: "stand", teks: stand })),
      merk(q?.klaar)));
  }));
  const vak = klaar.length ? el("section", { class: "stuur" }) : null;
  wys([
    balk("Stories", () => gaan("")),
    el("h1", { tabindex: "-1", teks: s.titel }),
    el("p", { class: "inleiding", teks: volgende < 0 ? "Alles is opgeneem. Baie dankie! Nou kan jy dit stuur." : `${klaar.length} van ${s.tonele.length} opgeneem.` }),
    volgende < 0 ? vak : null,
    lys,
    volgende < 0 ? null : vak,
  ], volgende < 0 ? [] : [knop(klaar.length ? `Gaan aan met nommer ${volgende + 1}` : "Begin lees", () => gaan(`${s.id}/${volgende + 1}`), "vol")]);
  if (vak) stuurvak(vak, s, klaar, o, ek);
}

/** Die lêers moet klaar wees vóór sy druk, want die foon laat stuur net dadelik ná ’n druk toe. */
async function stuurvak(vak, s, klaar, o, ek) {
  const ongestuur = klaar.filter((t) => !o.get(t.sleutel).gestuur);
  const stel = ongestuur.length ? ongestuur : klaar;
  const teks = !ongestuur.length ? "Stuur weer alles" : ongestuur.length === s.tonele.length ? "Stuur die hele storie" : ongestuur.length === 1 ? "Stuur 1 opname" : `Stuur ${ongestuur.length} opnames`;
  const wag = knop("Maak reg om te stuur …", null, "vol");
  wag.disabled = true;
  vak.replaceChildren(wag);
  const lêers = [];
  for (const t of stel) {
    const { goed } = await stoor.kry(t.sleutel);
    if (!goed) continue;
    const mp3 = goed.mp3 ?? await maakMp3(t, goed);
    if (ek !== beurt) return;
    const soort = mp3 ? "audio/mpeg" : goed.tipe;
    const agter = mp3 ? "mp3" : /mp4/.test(goed.tipe) ? "m4a" : "weba";
    lêers.push({ t, id: goed.id, lêer: new File([mp3 ?? goed.data], `${t.lêernaam}.${agter}`, { type: soort }) });
  }
  const files = lêers.map((x) => x.lêer);
  const merkGestuur = () => Promise.all(lêers.map(({ t, id }) => stoor.verander(t.sleutel, (r) => {
    if (r.goed?.id === id) r.goed.gestuur = Date.now();
    return r;
  })));
  const stoorlys = () => el("div", { class: "lêers" },
    el("p", { teks: "Druk op elkeen om dit op die foon te stoor. Stuur dit dan soos ’n gewone lêer, met WhatsApp of e-pos." }),
    ...files.map((f) => el("a", { href: URL.createObjectURL(f), download: f.name, teks: f.name })));
  if (!navigator.canShare?.({ files })) return vak.replaceChildren(stoorlys());
  const b = knop(teks, async () => {
    b.disabled = true;
    try {
      await navigator.share({ files });
      await merkGestuur();
      berig("Dankie! Kyk net gou in die ander app of dit regtig gestuur is.", 9000);
      if (ek === beurt) teken();
    } catch (fout) {
      if (fout.name !== "AbortError") {
        berig("Dit wou nie stuur nie. Stoor dit eers op die foon.");
        vak.append(stoorlys());
        meer.remove();
      }
    }
    b.disabled = false;
  }, "vol");
  const meer = el("button", { type: "button", class: "skakel", teks: "Werk dit nie? Stoor dit op die foon", op: () => { vak.append(stoorlys()); meer.remove(); } });
  vak.replaceChildren(el("p", { teks: "Druk hier en kies WhatsApp. Die opnames bly ook op jou foon." }), b, meer);
}

// ---------- skerm 3: een toneel ----------
async function toneelskerm(s, i, ek, sê) {
  const t = s.tonele[i];
  const r = await stoor.kry(t.sleutel);
  if (ek !== beurt) return;
  const laaste = i === s.tonele.length - 1;
  const teken2 = (sê2) => { const nuwe = ++beurt; stop(); return toneelskerm(s, i, nuwe, sê2); };
  const neem = () => begin(t, teken2);
  const kop = [
    balk("Terug", () => gaan(s.id),
      el("span", { class: "waar", teks: `${i + 1} van ${s.tonele.length}` }),
      el("button", { type: "button", class: "letters", "aria-label": "Maak die letters groter of kleiner", op: letters, teks: "Aa" })),
    el("h1", { tabindex: "-1", teks: t.titel }),
  ];
  let voet;
  if (r.nuut) {
    kop.push(el("p", { class: "vra", teks: r.goed ? "Jy het nou twee opnames van hierdie stukkie. Luister, en kies watter een ons hou." : "Hierdie opname is dalk afgesny. Luister eers of dit reg is." }));
    const kies = (fn) => async () => { await stoor.verander(t.sleutel, fn); teken2(); };
    voet = [
      el("div", { class: "ry" }, r.goed ? luister("Luister na oue", r.goed) : null, luister(r.goed ? "Luister na nuwe" : "Luister", r.nuut)),
      el("div", { class: "ry" },
        knop(r.goed ? "Hou die oue" : "Gooi weg", kies(({ goed }) => (goed ? { goed } : {}))),
        knop(r.goed ? "Hou die nuwe" : "Hou dit", kies(({ nuut }) => ({ goed: nuut })), "vol")),
    ];
  } else if (r.goed) {
    voet = [
      el("div", { class: "ry" }, luister("Luister", r.goed), knop("Neem weer op", neem)),
      knop(laaste ? "Klaar" : "Volgende stukkie", () => gaan(laaste ? s.id : `${s.id}/${i + 2}`), "vol"),
    ];
  } else {
    voet = [knop("Neem op", neem, "neem", el("span", { class: "kol" }))];
  }
  if (sê) kop.push(el("p", { class: "vra", role: "status", teks: sê }));
  wys([...kop, leesteks(t.teks)], voet);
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
async function begin(t, terug) {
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
    neemOp(t, terug, { stroom, ctx, band, meet });
  } catch (fout) {
    stroom?.getTracks().forEach((x) => x.stop());
    ctx?.close();
    berig(hoekom(fout), 0);
  } finally {
    vra = false;
  }
}

function neemOp(t, terug, { stroom, ctx, band, meet }) {
  const sessie = `${t.sleutel}|${Date.now()}`;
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
      return stoor.stukIn(sessie, nr, { data: b, tipe: band.mimeType }).catch(() => {});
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
        await bêre(t.sleutel, poging);
        await stoor.stukkeUit(sessie);
        if (piek < NIE_GEHOOR) sê = "Ek het amper niks gehoor nie. Luister eers of jou stem daar is.";
        maakMp3(t, poging);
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
const bêre = (sleutel, poging) => stoor.verander(sleutel, (r) => (r.goed || poging.onklaar ? { ...r, nuut: poging } : { goed: poging }));

document.addEventListener("visibilitychange", () => { if (document.hidden) { opname?.stop(); stop(); } });
addEventListener("pagehide", () => opname?.stop());

// ---------- MP3 ----------
let werker, wagters = new Map(), nommer = 0;
const besig = new Map();
function kodeer(golf, tempo, merkie) {
  if (!werker) {
    werker = new Worker("mp3.js");
    werker.onmessage = ({ data }) => { wagters.get(data.nr)?.(data.mp3 ?? null); wagters.delete(data.nr); };
    werker.onerror = () => { for (const f of wagters.values()) f(null); wagters.clear(); werker.terminate(); werker = null; };
  }
  return new Promise((ja) => {
    const nr = ++nommer;
    wagters.set(nr, ja);
    werker.postMessage({ nr, golf, tempo, merk: merkie }, [golf.buffer]);
  });
}
/** Gee die MP3 terug, of null as die foon dit nie kan maak nie; dan stuur ons die oorspronklike opname. */
function maakMp3(t, poging) {
  if (!besig.has(poging.id)) besig.set(poging.id, (async () => {
    try {
      const TEMPO = 44100;
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, TEMPO);
      const b = await ctx.decodeAudioData(poging.data.slice(0));
      if (b.duration < poging.sekondes * 0.9 - 1) return null; // iets het weggeraak: hou liewer die oorspronklike
      const golf = b.getChannelData(0).slice();
      const mp3 = await kodeer(golf, TEMPO, { titel: `${t.storie} ${t.nommer}: ${t.titel}`, sleutel: t.sleutel });
      if (mp3) {
        await stoor.verander(t.sleutel, (r) => {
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
  const [id, nr] = location.hash.slice(1).split("/");
  const s = stories.find((x) => x.id === id);
  const i = Number(nr) - 1;
  if (!s) await tuis(ek);
  else if (s.tonele[i]) await toneelskerm(s, i, ek);
  else await storieskerm(s, ek);
  if (ek !== beurt) return;
  scrollTo(0, 0);
  blad.querySelector("h1")?.focus({ preventScroll: true });
}

async function laai() {
  const haal = async (p) => { const r = await fetch(`../inhoud/${p}.json`); if (!r.ok) throw new Error(p); return r.json(); };
  const lys = (await haal("verhale")).stories;
  return Promise.all(lys.map(async (v) => {
    const d = await haal(v.id);
    const prente = new Map(d.assets.map((a) => [a.id, a.files?.[0]?.file]));
    return {
      id: v.id, titel: v.title, kenteken: v.badge,
      tonele: d.scenes.map((t, i) => ({
        sleutel: `${v.id}/${t.id}`, lêernaam: `${v.id}_${String(i + 1).padStart(2, "0")}_${t.id}`,
        storie: v.title, nommer: i + 1, titel: t.title, teks: t.narration, prent: `../beelde/${v.id}/${prente.get(t.asset_id)}`,
      })),
    };
  }));
}

async function red() {
  for (const [sessie, stukke] of await stoor.verlore()) {
    const data = await new Blob(stukke.map((x) => x.data)).arrayBuffer();
    await bêre(sessie.split("|")[0], { id: sessie, data, tipe: stukke[0].tipe, sekondes: stukke.length, onklaar: true });
    await stoor.stukkeUit(sessie);
  }
}

try {
  stelLetters(Number(onthou.lees("letters") ?? 1));
  await stoor.maakOop();
  await red();
  stories = await laai();
  addEventListener("hashchange", teken);
  await teken();
} catch {
  wys([el("h1", { teks: "Dit wou nie oopmaak nie" }),
    el("p", { class: "inleiding", teks: "Kyk of die foon internet het, en probeer weer. Maak die bladsy in Chrome of Safari oop, en nie in ’n privaat venster nie." })],
  [knop("Probeer weer", () => location.reload(), "vol")]);
}
