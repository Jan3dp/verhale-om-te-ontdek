// “Maak die pad oop!”: skuif die goed op die werf uit die pad, dan jaag Pa vanself by die hek uit.
// ’n Kind hoef niks te lees nie: die pad blink, ’n hand wys die eerste skuif, en Pa ry sodra die pad oop is.
// Die raaisels (padoopborde.js) kom uit gereedskap/japie-greyling/2_raaisels.py. Elke skuif kan teruggeskuif word, so niks kan vashaak nie.
// Met elke skuif kom die ruiters op die heuwel nader. Is die skuiwe op voor die pad oop is, begin dieselfde werf oor. Niemand word gevang nie.
import { el } from "./gedeel.js";
import { klank, speel } from "./klank.js";
import { RAAISELS as raaisels } from "./padoopborde.js";
import { ikoonknop, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";

const beweeg = () => document.documentElement.dataset.beweging !== "af";
const ORDE = ["maklik", "medium", "moeilik"];
const EKSTRA = { maklik: 3, medium: 4, moeilik: 5 }; // skuiwe bo die minste wat nodig is
const LENGTE = { wa: 3, hout: 3, hooi: 2, vate: 2, trog: 2 };
const KLANK = { wa: "kraak", hout: "skrop", hooi: "ritsel", vate: "stamp", trog: "plas" };
const BO = 168; // so hoog is die strook met die huis, die veld en die hek (alles in 400ste van die prent se breedte)
const HAND = '<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M17 30V8.500a4.500 4.500 0 0 1 9 0V24l13 3.200c4 1 6 3.800 5.400 7.800L42.500 47c-.8 5-3.500 7.500-8.500 7.500h-9c-3.500 0-6-1.300-8-4L5.500 35.500c-3-4.500 2.500-8.500 6-5z" fill="#fff" stroke="#123047" stroke-width="2.600" stroke-linejoin="round"/></svg>';

export function padoop({ W: teks, raam, plek, adres: prent, sê }) {
  const adres = (n) => prent(`po-${n}`);
  let V, S, e, x0, H, vlak = "maklik", klaar, werf, perd, trek = null, beurt = 0, geraak = false;
  let vol = 1, oor = 1, haalWeg = null;
  const tel = meter({ raam, plek, label: teks.moves, ikoon: "skuif" });
  const nr = { maklik: 0, medium: 0, moeilik: 0 };

  // ---- Reëls. S is [soort, staan, kolom, ry] per stuk; plek i is die een getal wat kan verander. ----
  const as = (s) => (s[1] ? 3 : 2);
  const stand = () => S.map((s) => s[as(s)]);
  const blokke = (s, p) => Array.from({ length: LENGTE[s[0]] }, (_, i) => (s[1] ? (p + i) * 10 + s[2] : s[3] * 10 + p + i));
  const oop = (st) => !S.some((s, i) => blokke(s, st[i]).some((c) => c % 10 === V.x && c < (V.n - 2) * 10));
  const inPad = (i) => blokke(S[i], S[i][as(S[i])]).some((c) => c % 10 === V.x && c < (V.n - 2) * 10);
  /** Van waar tot waar stuk i kan skuif as die ander op st lê. */
  function ruimte(i, st) {
    const vol = new Set([(V.n - 1) * 10 + V.x, (V.n - 2) * 10 + V.x]);
    S.forEach((s, j) => { if (j !== i) for (const c of blokke(s, st[j])) vol.add(c); });
    const pas = (p) => p >= 0 && p + LENGTE[S[i][0]] <= V.n && !blokke(S[i], p).some((c) => vol.has(c));
    let a = st[i], b = st[i];
    while (pas(a - 1)) a -= 1;
    while (pas(b + 1)) b += 1;
    return [a, b];
  }
  /** Die eerste skuif van die kortste oplossing: { i, p }. */
  function raad() {
    const tou = [{ st: stand(), eerste: null }], gesien = new Set([tou[0].st.join()]);
    for (const { st, eerste } of tou) {
      if (oop(st)) return eerste;
      for (let i = 0; i < S.length; i++) {
        const [a, b] = ruimte(i, st);
        for (let p = a; p <= b; p++) {
          if (p === st[i]) continue;
          const n = st.with ? st.with(i, p) : st.map((q, j) => (j === i ? p : q));
          if (gesien.has(n.join())) continue;
          gesien.add(n.join());
          tou.push({ st: n, eerste: eerste ?? { i, p } });
        }
      }
    }
    return null;
  }

  // ---- Knoppies ----
  // Op ’n klein skerm staan die knoppies onder die werf. Bring die werf terug as een gedruk word.
  const kyk = () => raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
  const nog = ikoonknop("volgende", teks.another, () => { begin(); kyk(); }, "groot");
  const help = ikoonknop("help", teks.help, () => { geraak = true; kyk(); wysHand(1); });
  const weer = ikoonknop("oor", teks.restart, () => { if (!klaar) { begin(); kyk(); } });
  const vlakke = ORDE.map((v, i) => {
    const b = el("button", { type: "button", "aria-label": teks.levels[v], title: teks.levels[v] }, sterre(i + 1));
    b.addEventListener("click", () => { vlak = v; begin(); kyk(); });
    return b;
  });
  const knopry = el("div", { class: "knopry" }, help, weer);
  plek.append(nog, knopry, el("div", { class: "vlakry", role: "group", "aria-label": teks.pick }, ...vlakke));

  // ---- Teken ----
  const skaal = () => { if (werf) werf.style.transform = `scale(${raam.clientWidth / 400})`; };
  new ResizeObserver(skaal).observe(raam);
  const set = (d, x, y) => { d.style.transform = `translate(${x}px, ${y}px)`; };
  const plaas = (i, p = S[i][as(S[i])]) => set(S[i].d, x0 + e * (S[i][1] ? S[i][2] : p), BO + e * (S[i][1] ? p : S[i][3]));

  function teken() {
    e = 384 / V.n;
    x0 = 8;
    H = BO + e * V.n + 10;
    raam.style.aspectRatio = `400 / ${H}`;
    raam.style.setProperty("--v", String(400 / H));
    const mx = x0 + e * (V.x + 0.5), hoog = e * (V.n - 2), heining = [];
    for (let x = -14; x < 400; x += 43) if (x + 45 < mx - e / 2 + 2 || x > mx + e / 2 - 2) heining.push(`<image href="${adres("klip")}" x="${x}" y="${BO - 20}" width="48" height="22.500"/>`);
    const paal = (x) => `<path d="M${x - 4} ${BO + 3}V${BO - 35}Q${x} ${BO - 39} ${x + 4} ${BO - 35}V${BO + 3}Z" fill="#6d4a2c" stroke="#2f1d10" stroke-width="1.200"/><path d="M${x - 1.500} ${BO + 1}V${BO - 33}" stroke="#a57a4e" stroke-width="1.300"/>`;
    const lyne = Array.from({ length: V.n - 1 }, (_, i) => `M${x0 + e * (i + 1)} ${BO + 3}V${BO + e * V.n}M${x0} ${BO + e * (i + 1)}H${x0 + 384}`).join("");
    const pyle = Array.from({ length: Math.ceil(hoog / 34) + 1 }, (_, i) => `<path class="pyl" d="M${mx - 11} ${BO - 10 + i * 34}l11 -11l11 11"/>`).join("");
    werf = el("div", { class: "werf", role: "group", "aria-label": teks.board });
    werf.style.height = `${H}px`;
    werf.innerHTML = `<svg viewBox="0 0 400 ${H}" width="400" height="${H}" aria-hidden="true">
<defs><linearGradient id="po-oor" x2="0" y2="1"><stop stop-color="#2b2530" stop-opacity="0"/><stop offset="1" stop-color="#2b2530"/></linearGradient></defs>
<image href="${adres("grond")}" x="-20" y="${BO - 14}" width="440" height="477"/>
<image href="${adres("strook")}" x="0" y="-4" width="400" height="172.500"/>
<g class="heuwel">${[["r1", 643, 121], ["r3", 834, 114], ["r2", 744, 114]].map(([n, x, w]) => `<image class="${n}" href="${adres(n)}" x="${x * 0.319}" y="37.500" width="${w * 0.319}" height="60.600"/>`).join("")}</g>
<rect y="${BO - 44}" width="400" height="46" fill="url(#po-oor)"/>
<path d="${lyne}" stroke="#c6d0f2" stroke-opacity=".13"/>
${heining.join("")}<rect class="laan" x="${mx - e / 2 + 5}" y="${BO - 30}" width="${e - 10}" height="${hoog + 34}" rx="10"/><g class="pyle">${pyle}</g>${paal(mx - e / 2 + 2)}${paal(mx + e / 2 - 2)}</svg>`;
    werf.querySelectorAll(".pyl").forEach((p, i) => { p.style.animationDelay = `${i * -0.22}s`; });
    perd = el("button", { class: "perd", type: "button", "aria-label": teks.horse });
    perd.innerHTML = `<span><img src="${adres("pa")}" alt="" draggable="false"></span>`;
    perd.style.width = `${e}px`;
    perd.style.height = `${2 * e}px`;
    set(perd, x0 + e * V.x, BO + e * (V.n - 2));
    perd.addEventListener("click", runnik);
    werf.append(perd);
    S.forEach((s, i) => {
      const L = LENGTE[s[0]], d = el("div", { class: `stuk ${s[1] ? "staan" : "lê"}`, role: "button", tabindex: "0", "aria-label": teks.things[s[0]] });
      d.innerHTML = `<span><img src="${adres(s[0] + (s[1] ? "_s" : ""))}" alt="" draggable="false"></span><i class="p1"></i><i class="p2"></i>`;
      d.style.width = `${s[1] ? e : L * e}px`;
      d.style.height = `${s[1] ? L * e : e}px`;
      s.d = d;
      plaas(i);
      // Sonder dit dink die blaaier ’n vinnige sleep is ’n rol, en sluk hy die volgende tik in.
      d.addEventListener("touchstart", (ev) => ev.preventDefault(), { passive: false });
      d.addEventListener("pointerdown", (ev) => vat(ev, i));
      d.addEventListener("pointermove", (ev) => sleep(ev));
      for (const n of ["pointerup", "pointercancel"]) d.addEventListener(n, (ev) => los(ev));
      d.addEventListener("keydown", (ev) => sleutel(ev, i));
      werf.append(d);
    });
    raam.replaceChildren(werf);
    skaal();
    pyltjies();
  }
  // Wit pyltjies wys na watter kant ’n ding kan skuif.
  function pyltjies() {
    const st = stand();
    S.forEach((s, i) => {
      const [a, b] = klaar ? [st[i], st[i]] : ruimte(i, st);
      s.d.classList.toggle("af1", a < st[i]);
      s.d.classList.toggle("af2", b > st[i]);
    });
  }

  // ---- Skuif ----
  const wikkel = (d) => { if (beweeg()) d.firstChild.animate([{ translate: "0" }, { translate: "4px 0" }, { translate: "-4px 0" }, { translate: "3px 0" }, { translate: "0" }], 320); };
  let laasteSleutel = -1; // met die sleutelbord skuif ’n ding vakkie vir vakkie; dit bly een skuif
  function neersit(i, p, sleutels) {
    const s = S[i], was = s[as(s)];
    s[as(s)] = p;
    plaas(i);
    if (p !== was) {
      klank[KLANK[s[0]]](0.7);
      if (!sleutels || laasteSleutel !== i) tel.stel(oor -= 1);
      laasteSleutel = sleutels ? i : -1;
      nader();
    }
    pyltjies();
    if (oop(stand())) wen();
    else if (oor <= 0) teLaat();
    else sê(teks.start);
  }
  // Die ruiters word ewe veel groter soos hulle nader kom; hulle voete bly op die heuwel.
  function nader() {
    const f = 1 + 0.75 * (1 - Math.max(0, oor) / vol);
    werf.querySelector(".heuwel").setAttribute("transform", `translate(${250 * (1 - f)} ${97 * (1 - f)}) scale(${f})`);
  }
  function teLaat() {
    klaar = true;
    hou();
    pyltjies();
    help.disabled = true;
    speel([["hoef"]], { lyn: "klop" });
    sê(teks.lost);
    haalWeg = verloor({ raam, teks: teks.lost, knop: teks.retry, weer: begin });
  }
  function vat(ev, i) {
    if (klaar || trek) return;
    geraak = true;
    hou();
    const s = S[i], [a, b] = ruimte(i, stand());
    trek = { i, id: ev.pointerId, a, b, van: s[as(s)], begin: s[1] ? ev.clientY : ev.clientX, p: s[as(s)], ver: 0 };
    s.d.setPointerCapture(ev.pointerId);
    s.d.classList.add("vas");
  }
  function sleep(ev) {
    if (!trek || ev.pointerId !== trek.id) return;
    const s = S[trek.i], d = ((s[1] ? ev.clientY : ev.clientX) - trek.begin) / (raam.clientWidth / 400);
    trek.ver = Math.max(trek.ver, Math.abs(d));
    trek.p = Math.min(trek.b, Math.max(trek.a, trek.van + d / e));
    if (trek.ver > 5) plaas(trek.i, trek.p);
  }
  function los(ev) {
    if (!trek || ev.pointerId !== trek.id) return;
    const { i, a, b, van, p, ver } = trek;
    trek = null;
    S[i].d.classList.remove("vas");
    if (ev.type === "pointercancel") return neersit(i, Math.round(p));
    if (ver > 5) {
      if (a === b) { wikkel(S[i].d); klank.klik(); }
      return neersit(i, Math.round(p));
    }
    // Net geraak, nie gesleep nie: skuif dit self, liefs uit die pad uit.
    if (a === b) { wikkel(S[i].d); klank.klik(); sê(teks.stuck); return; }
    const uit = (q) => !blokke(S[i], q).some((c) => c % 10 === V.x && c < (V.n - 2) * 10);
    const kort = Array.from({ length: b - a + 1 }, (_, k) => a + k).filter((q) => q !== van && uit(q)).sort((q, r) => Math.abs(q - van) - Math.abs(r - van));
    neersit(i, inPad(i) && kort.length ? kort[0] : b - van > van - a ? b : a);
  }
  function sleutel(ev, i) {
    const s = S[i], r = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1] }[ev.key];
    if (!r || klaar) return;
    ev.preventDefault();
    geraak = true;
    hou();
    const [a, b] = ruimte(i, stand()), p = s[as(s)] + r[1];
    if (r[0] === s[1] && p >= a && p <= b) neersit(i, p, true); else { wikkel(s.d); klank.klik(); }
  }
  // Raak ’n kind vir Pa, wil die perd loop. Alles wat in die pad is, wikkel dan.
  function runnik() {
    if (klaar) return;
    klank.runnik();
    if (beweeg()) perd.firstChild.animate([{ translate: "0" }, { translate: "0 -9px" }, { translate: "0" }], 420);
    S.forEach((s, i) => { if (inPad(i)) wikkel(s.d); });
    sê(teks.blocked);
  }

  // ---- Die hand wys wat om te doen ----
  let hand = null;
  function hou() { hand?.remove(); hand = null; }
  function wysHand(keer) {
    hou();
    if (klaar) return;
    const r = raad();
    if (!r) return;
    const s = S[r.i], L = LENGTE[s[0]], v = s[as(s)], x = x0 + e * (s[1] ? s[2] : v), y = BO + e * (s[1] ? v : s[3]), ver = (r.p - v) * e;
    const na = s[1] ? `0px ${ver}px` : `${ver}px 0px`;
    hand = el("div", { class: "wyshand", "aria-hidden": "true" });
    set(hand, x, y);
    hand.innerHTML = `<div class="skim"><img src="${adres(s[0] + (s[1] ? "_s" : ""))}" alt=""></div><div class="vinger">${HAND}</div>`;
    hand.style.width = `${s[1] ? e : L * e}px`;
    hand.style.height = `${s[1] ? L * e : e}px`;
    werf.append(hand);
    sê(teks.show);
    if (!beweeg()) { hand.style.translate = na; return; }
    const hierdie = hand, tyd = 1500 + Math.abs(ver) * 4;
    hand.animate([{ translate: "0px 0px", opacity: 0 }, { translate: "0px 0px", opacity: 1, offset: 0.2 }, { translate: "0px 0px", opacity: 1, offset: 0.3, easing: "ease-in-out" }, { translate: na, opacity: 1, offset: 0.78 }, { translate: na, opacity: 0 }], { duration: tyd, iterations: keer })
      .finished.then(() => { if (hand === hierdie) hou(); }, () => {});
  }

  function wen() {
    klaar = true;
    beurt += 1;
    nr[vlak] += 1;
    if (nr[vlak] % raaisels[vlak].length === 0 && vlak !== "moeilik") vlak = ORDE[ORDE.indexOf(vlak) + 1];
    pyltjies();
    werf.classList.add("oop");
    help.disabled = true;
    sê(teks.done);
    const hierdie = beurt, ry = () => {
      if (hierdie !== beurt) return;
      speel([["galop"]], { lyn: "klop" });
      const mx = x0 + e * V.x, onderaan = BO + e * (V.n - 2);
      const klaarmaak = () => {
        raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
        if (hierdie !== beurt) return;
        werf.classList.add("weg");
        knopry.hidden = true; // die groot knoppie kom op dieselfde plek
        nog.hidden = false;
        nog.focus({ preventScroll: true });
      };
      if (!beweeg()) return klaarmaak();
      // Die hele prent word ewe veel kleiner soos hy wegry; niks rek of buig nie.
      perd.firstChild.animate([{ translate: "0 0" }, { translate: "0 -5px" }, { translate: "0 0" }], { duration: 230, iterations: 8 });
      perd.animate([
        { transform: `translate(${mx}px, ${onderaan}px) scale(1)`, easing: "ease-in" },
        { transform: `translate(${mx}px, ${BO - e * 1.2}px) scale(.8)`, offset: 0.55, easing: "ease-out" },
        { transform: `translate(${256 - e / 2}px, ${68 - e}px) scale(${22 / e})` },
      ], { duration: 1900, fill: "forwards" }).finished.then(klaarmaak, () => {});
    };
    setTimeout(ry, beweeg() ? 380 : 0);
  }

  function begin() {
    beurt += 1;
    trek = null;
    hou();
    V = raaisels[vlak][nr[vlak] % raaisels[vlak].length];
    S = V.s.map((s) => [...s]);
    klaar = false;
    haalWeg?.();
    laasteSleutel = -1;
    vol = oor = V.skuiwe + EKSTRA[vlak];
    tel.begin(vol);
    nog.hidden = true;
    knopry.hidden = false;
    help.disabled = false;
    vlakke.forEach((b, i) => b.setAttribute("aria-pressed", String(ORDE[i] === vlak)));
    teken();
    sê(teks.start);
  }
  begin();
  // Die heel eerste keer dat die kind die werf sien, wys die hand self, oor en oor, totdat die kind iets raak.
  new IntersectionObserver((r, k) => {
    if (!r.some((x) => x.isIntersecting)) return;
    k.disconnect();
    setTimeout(() => { if (!geraak) wysHand(Infinity); }, 700);
  }, { threshold: 0.6 }).observe(raam);
}
