// “Pad deur die branders”: vind die pad na die skip en weer terug. Strome dra die perd saam, rotse keer hom.
// Elke slag, ook ’n tree terug, vat krag. Is Vonk se krag op voor almal veilig is, rus hy en begin dieselfde bord oor. Niemand verdrink nie.
import { el } from "./gedeel.js";
import { klank, speel } from "./klank.js";
import { BORDE } from "./borde.js";
import { D, KANTE, kortste, lees, swem } from "./reels.js";
import { ikoonknop, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";

const ORDE = Object.keys(BORDE);
const B = 640, H = 894, BO = 30, HOOG = 830, X0 = 12, Y0 = 200, BREED = 616; // die bord se plek op die geskilderde see
const EKSTRA = { maklik: 5, medium: 5, moeilik: 6 }; // slae bo die kortste pad heen en terug
const HOEK = { "^": -90, ">": 0, v: 90, "<": 180 };
const beweeg = () => document.documentElement.dataset.beweging !== "af";
const wag = (ms) => new Promise((k) => setTimeout(k, ms));

function prentjie(rye) {
  const b = lees(rye), n = b.n, x = (c) => (c % n) + 0.5, y = (c) => Math.floor(c / n) + 0.5;
  const vakkies = [...b.vak].map((v, c) => {
    if (v === "R") return `<ellipse cx="${x(c)}" cy="${y(c) + 0.08}" rx=".4" ry=".27" fill="#6f6a62"/><path d="M${x(c) - 0.42} ${y(c) + 0.3}h.84" stroke="#fff" stroke-width=".09" stroke-linecap="round"/>`;
    if (D[v]) return `<g transform="translate(${x(c)} ${y(c)}) rotate(${HOEK[v]})"><rect x="-.5" y="-.34" width="1" height=".68" fill="#bfe6e6" fill-opacity=".45"/><path d="M-.14 -.2L.12 0L-.14 .2" fill="none" stroke="#fff" stroke-width=".13" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    return "";
  }).join("");
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><rect width="${n}" height="${n}" rx="${n * 0.06}" fill="#24596b"/>${vakkies}<path d="M${x(b.skip) - 0.36} .5h.72l-.14 .26h-.44zM${x(b.skip)} .46V.08l.28 .3z" fill="#fff" stroke="#fff" stroke-width=".05"/><circle cx="${n - 0.5}" cy="${n - 0.5}" r=".28" fill="#f3d9a8"/></svg>`;
}

export function brandpad({ W, raam, plek, adres, sê: wysTaal }) {
  const ry = el("div", { class: "pypry" });
  plek.append(ry);
  let nouTaal = "";
  const knop = (teks, doen, klas = "luister") => { const k = el("button", { class: klas, type: "button", text: teks }); k.addEventListener("click", doen); return k; };
  const terugKnop = ikoonknop("terug", W.terug, () => terug()), helpKnop = ikoonknop("help", W.help, () => wenk());

  let b, n, s, vlak, nr = {}, spore, been, besig = false, klaar = false, svg, perd, greep, kyk = 1, beurt = 0;
  let krag = 0, haalWeg = null;
  const tel = meter({ raam, plek, label: W.strength, ikoon: "krag" });
  const X = (c) => X0 + s * ((c % n) + 0.5), Y = (c) => Y0 + s * (Math.floor(c / n) + 0.5);
  const hier = () => spore.at(-1).na;
  const sê = (t) => { nouTaal = t; wysTaal(t); };
  const doel = () => (been === "heen" ? b.skip : b.strand);
  const $ = (q) => svg.querySelector(q);

  function kies(ev) {
    beurt++;
    haalWeg?.();
    tel.weg();
    besig = klaar = false;
    const knoppe = el("div", { class: "vlakke", role: "group", "aria-label": W.kies }, ...ORDE.map((v, i) => {
      const k = knop("", () => begin(v), "vlak");
      k.innerHTML = prentjie(BORDE[v][0]);
      k.setAttribute("aria-label", W.vlakke[v]);
      k.append(sterre(i + 1));
      return k;
    }));
    raam.replaceChildren(el("img", { class: "agter", src: `${adres("branders")}`, alt: "Tafelbaai in die storm, met die houtskip op die see.", width: 1180, height: 1648 }), knoppe);
    ry.replaceChildren();
    sê(W.kies);
    if (ev?.detail === 0) knoppe.firstChild.focus();
  }

  function begin(v, dieselfde) {
    beurt++;
    haalWeg?.();
    vlak = v;
    if (!dieselfde) nr[v] = nr[v] === undefined ? 0 : (nr[v] + 1) % BORDE[v].length;
    b = lees(BORDE[v][nr[v]]);
    n = b.n;
    s = BREED / n;
    krag = kortste(b, b.strand, b.skip).length + kortste(b, b.skip, b.strand).length + EKSTRA[v];
    tel.begin(krag);
    besig = klaar = false;
    been = "heen";
    spore = [{ na: b.strand, deur: [b.strand] }];
    kyk = -1;
    helpKnop.disabled = false;
    teken();
    ry.replaceChildren(terugKnop, helpKnop, ikoonknop("oor", W.oor, () => begin(vlak, true)), ikoonknop("vlak", W.ander, kies));
    sê(W.begin);
    wys();
    svg.focus({ preventScroll: true });
    if (!dieselfde) raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
  }

  function teken() {
    const breed = s * (n === 4 ? 1.12 : n === 5 ? 1.3 : 1.42), hoog = (breed * 425) / 640;
    const rots = (c, i) => {
      const w = s * 0.94, x = X(c), y = Y(c), links = i % 2 ? -1 : 1;
      return `<g transform="translate(${x} ${y}) scale(${links} 1)"><image href="${adres(i % 3 === 2 ? "rots-drie" : "rots-een")}" x="${-w / 2}" y="${i % 3 === 2 ? -s * 0.02 : -s * 0.2}" width="${w}" height="${w * (i % 3 === 2 ? 49 / 238 : 76 / 197)}"/>
<image href="${adres(i % 3 === 2 ? "rots-een" : "rots-twee")}" x="${i % 3 === 2 ? -w * 0.3 : -w * 0.5}" y="${i % 3 === 2 ? -s * 0.22 : s * 0.1}" width="${w * (i % 3 === 2 ? 0.66 : 0.52)}" height="${w * (i % 3 === 2 ? (0.66 * 76) / 197 : (0.52 * 28) / 121)}"/>
<image class="skuim" href="${adres("golf-twee")}" x="${-s * 0.58}" y="${s * 0.03}" width="${s * 1.16}" height="${(s * 1.16 * 80) / 416}" data-wag="${-i * 0.7}"/></g>`;
    };
    // ’n Stroom is ligter water met skuimpyle wat wys waarheen dit loop.
    const stroom = (c) => {
      const pyl = (x, i) => `<path data-wag="${-i * 1.1}" d="M${x - s * 0.09} ${-s * 0.16}L${x + s * 0.08} 0L${x - s * 0.09} ${s * 0.16}"/>`;
      return `<g class="pyle" transform="translate(${X(c)} ${Y(c)}) rotate(${HOEK[b.vak[c]]})">${pyl(-s * 0.24, 0)}${pyl(s * 0.24, 1)}</g>`;
    };
    const baan = (c) => { // die ligter water: tot in die volgende stroomvakkie, of net tot by die rand
      const [r, q] = D[b.vak[c]], ver = D[b.vak[c + r * n + q]] ? s : s * 0.3, agter = s * 0.22;
      return `M${X(c) - q * agter} ${Y(c) - r * agter}L${X(c)} ${Y(c)}l${q * ver} ${r * ver}`;
    };
    const lyste = [...b.vak].map((v, c) => [v, c]);
    raam.innerHTML = `<svg viewBox="0 ${BO} ${B} ${HOOG}" tabindex="0" role="application" aria-label="${W.bord}">
<defs><filter id="bp-sag" filterUnits="userSpaceOnUse" x="0" y="${Y0 - 40}" width="${B}" height="${BREED + 80}"><feGaussianBlur stdDeviation="${s * 0.07}"/></filter></defs>
<image href="${adres("branders")}" width="${B}" height="${H}"/>
<g class="vakkies">${lyste.map(([, c]) => `<rect x="${X(c) - s * 0.46}" y="${Y(c) - s * 0.46}" width="${s * 0.92}" height="${s * 0.92}" rx="${s * 0.16}"/>`).join("")}</g>
<g class="strome"><path class="water" filter="url(#bp-sag)" stroke-width="${s * 0.62}" d="${lyste.filter(([v]) => D[v]).map(([, c]) => baan(c)).join("")}"/>${lyste.filter(([v]) => D[v]).map(([, c]) => stroom(c)).join("")}</g>
<circle class="ring" r="${s * 0.4}"/>
<path class="spoor oud"/><path class="spoor rand"/><path class="spoor"/>
<g class="rotse">${lyste.filter(([v]) => v === "R").map(([, c], i) => rots(c, i)).join("")}</g>
<g class="kante">${KANTE.map((k) => `<g data-kant="${k}"><g transform="rotate(${HOEK[k]})"><circle r="${s * 0.17}"/><path d="M${-s * 0.045} ${-s * 0.075}L${s * 0.05} 0L${-s * 0.045} ${s * 0.075}"/></g></g>`).join("")}</g>
<g class="perd"><g class="kant"><g class="dein">
<image class="mense" href="${adres("matrose-los")}" x="${-breed * 0.867}" y="${-hoog * 0.62 + hoog * 0.306}" width="${breed / 2}" height="${(breed / 2) * (220 / 320)}"/>
<image href="${adres("ruiter-los")}" x="${-breed / 2}" y="${-hoog * 0.62}" width="${breed}" height="${hoog}"/></g></g></g>
<g class="veilig" transform="translate(382 738)"><image href="${adres("mens-sit")}" x="0" width="70" height="110"/><image href="${adres("mens-staan")}" x="${-34}" y="-26" width="48" height="109"/></g></svg>`;
    svg = raam.firstChild;
    // Die werf se sekuriteitsreël (CSP) laat geen style="…" in die HTML toe nie, dus hier.
    svg.style.setProperty("--stap", `${s / 2}px`);
    svg.querySelectorAll("[data-wag]").forEach((e) => { e.style.animationDelay = `${e.dataset.wag}s`; });
    // Die handvatsel is HTML: op ’n foon tel touch-action nie op ’n vorm binne ’n SVG nie, en dan blaai die bladsy.
    greep = el("div", { class: "greep" });
    greep.style.width = `${(Math.max(s * 1.24, 124) / B) * 100}%`;
    raam.append(greep);
    perd = $(".perd");
    plaas(X(hier()), Y(hier()));
    greepAan();
    svg.addEventListener("keydown", (ev) => {
      const k = { ArrowUp: "^", ArrowRight: ">", ArrowDown: "v", ArrowLeft: "<" }[ev.key];
      if (k) { ev.preventDefault(); slag(k); } else if (ev.key === "Backspace") { ev.preventDefault(); terug(); }
    });
  }
  function plaas(x, y) {
    perd.setAttribute("transform", `translate(${x} ${y})`);
    $(".perd .kant").setAttribute("transform", `scale(${kyk} 1)`);
    greep.style.left = `${(x / B) * 100}%`;
    greep.style.top = `${((y - BO) / HOOG) * 100}%`;
  }
  const lyn = (sp) => `M${sp.flatMap((x) => x.deur).map((c) => `${X(c).toFixed(1)} ${Y(c).toFixed(1)}`).join("L")}`;

  function wys() {
    const d = lyn(spore);
    svg.querySelectorAll(".spoor:not(.oud)").forEach((p) => p.setAttribute("d", d));
    const ring = $(".ring");
    ring.setAttribute("cx", X(doel()));
    ring.setAttribute("cy", Y(doel()));
    svg.classList.toggle("terugtog", been === "terug");
    svg.classList.toggle("klaar", klaar);
    greep.hidden = klaar;
    svg.classList.toggle("besig", besig);
    terugKnop.disabled = spore.length < 2;
    terugKnop.classList.remove("kyk");
    svg.querySelectorAll(".kante [data-kant]").forEach((g) => {
      const k = g.dataset.kant, [r, q] = D[k];
      g.setAttribute("transform", `translate(${X(hier()) + q * s * 0.74} ${Y(hier()) + r * s * 0.74})`);
      g.classList.toggle("kan", !besig && !klaar && swem(b, hier(), k).kan);
      g.classList.remove("raai");
    });
  }

  // Laat die perd van vakkie tot vakkie swem. In ’n stroom gaan dit vinniger.
  function reis(deur, vinnig) {
    if (!beweeg()) { plaas(X(deur.at(-1)), Y(deur.at(-1))); return Promise.resolve(); }
    const my = beurt;
    return new Promise((klaarmaak) => {
      let i = 1, t = 0, laas = performance.now();
      const stap = (nou) => {
        if (my !== beurt) return klaarmaak();
        const duur = (vinnig ? 130 : i > 1 ? 270 : 400);
        t += Math.min(50, nou - laas) / duur;
        laas = nou;
        while (t >= 1 && i < deur.length) { t -= 1; i++; }
        if (i >= deur.length) { plaas(X(deur.at(-1)), Y(deur.at(-1))); return klaarmaak(); }
        const e = deur.length === 2 ? t * t * (3 - 2 * t) : t, a = deur[i - 1], z = deur[i];
        if (!vinnig && X(z) !== X(a)) kyk = X(z) > X(a) ? 1 : -1;
        plaas(X(a) + (X(z) - X(a)) * e, Y(a) + (Y(z) - Y(a)) * e);
        requestAnimationFrame(stap);
      };
      requestAnimationFrame(stap);
    });
  }

  async function slag(k) {
    if (besig || klaar || !b) return false;
    const u = swem(b, hier(), k), my = beurt;
    if (!u.kan) {
      sê(W[u.hoekom]);
      klank.klik();
      if (beweeg()) {
        const [r, q] = D[k], p = $(".perd .dein");
        p.animate([{ translate: "0 0" }, { translate: `${q * kyk * s * 0.13}px ${r * s * 0.13}px` }, { translate: "0 0" }], { duration: 320, easing: "ease-out" });
      }
      return false;
    }
    besig = true;
    tel.stel(krag -= 1);
    if (D[k][1]) kyk = D[k][1];
    const van = hier(), ou = spore.findIndex((x) => x.na === u.na);
    const roete = [van, ...u.deur];
    if (ou >= 0) spore.length = ou + 1; // terug op ’n plek waar ons al was: die spoor word weer korter
    else spore.push({ na: u.na, deur: u.deur });
    const spoor = spore;
    if (ou < 0) spore = spore.slice(0, -1);
    wys();
    spore = spoor;
    if (u.deur.length > 1) speel([["swiep"]], { lyn: "stroom", krag: 0.8 }); else klank.plas(0.45);
    await reis(roete);
    if (my !== beurt) return false;
    besig = false;
    if (hier() === doel()) { aangekom(); return u.deur.length === 1; }
    if (krag <= 0) { moeg(); return false; }
    sê(u.deur.length > 1 ? W.stroom : spore.length === 2 && been === "heen" ? W.weg : nouTaal === W.begin || Object.values([W.teen, W.rots, W.rand, W.wenk, W.vas, W.stroom]).includes(nouTaal) ? W.weg : nouTaal);
    wys();
    return u.deur.length === 1;
  }

  function moeg() {
    klaar = true;
    terugKnop.disabled = helpKnop.disabled = true;
    sê(W.lost);
    wys();
    terugKnop.disabled = true;
    haalWeg = verloor({ raam, teks: W.lost, knop: W.retry, weer: () => begin(vlak, true) });
  }

  function aangekom() {
    if (been === "heen") {
      $(".spoor.oud").setAttribute("d", lyn(spore));
      been = "terug";
      spore = [{ na: b.skip, deur: [b.skip] }];
      kyk = 1;
      plaas(X(b.skip), Y(b.skip));
      klank.vind();
      if (krag <= 0) return moeg();
      sê(W.skip);
    } else {
      klaar = true;
      kyk = -1;
      plaas(X(b.strand), Y(b.strand));
      sê(W.klaar);
      raam.dispatchEvent(new Event("spelklaar", { bubbles: true }));
      klank.helder();
      const volgende = ORDE[ORDE.indexOf(vlak) + 1];
      ry.replaceChildren(...[volgende && ikoonknop("volgende", `${W.hoër} ${W.vlakke[volgende].toLowerCase()}`, () => begin(volgende), "groot", ORDE.indexOf(volgende) + 1), ikoonknop("oor", W.nog, () => begin(vlak), volgende ? "" : "groot"), ikoonknop("vlak", W.ander, kies)].filter(Boolean));
    }
    wys();
  }

  async function terug() {
    if (besig || klaar || spore.length < 2) return;
    const my = beurt, laaste = spore.pop();
    besig = true;
    tel.stel(krag -= 1);
    wys();
    klank.klik();
    await reis([...laaste.deur].reverse().concat(hier()), true);
    if (my !== beurt) return;
    besig = false;
    if (krag <= 0) return moeg();
    sê(been === "heen" ? W.begin : W.skip);
    wys();
  }
  function wenk() {
    if (besig || klaar) return;
    raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" }); // op ’n klein skerm staan die knoppie onder die bord
    const pad = kortste(b, hier(), doel());
    wys();
    klank.klik();
    if (!pad) { sê(W.vas); terugKnop.classList.add("kyk"); return; }
    sê(W.wenk);
    svg.querySelector(`.kante [data-kant="${pad[0].kant}"]`).classList.add("raai");
  }

  // Vinger of muis: trek die perd, of tik waarheen hy moet swem. Ná ’n stroom vat die kind hom weer vas.
  function greepAan() {
    const g = greep;
    let vas = null;
    const punt = (ev) => { const r = svg.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * B, y: ((ev.clientY - r.top) / r.height) * HOOG + BO }; };
    const rigting = (p, drempel) => {
      const dx = p.x - X(hier()), dy = p.y - Y(hier());
      if (Math.max(Math.abs(dx), Math.abs(dy)) < s * drempel) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ">" : "<") : dy > 0 ? "v" : "^";
    };
    const volg = async () => {
      while (vas && !besig && !klaar) {
        const k = rigting(vas.p, 0.55);
        if (!k || vas.nee === k + hier()) return;
        vas.geskuif = true;
        const my = vas, was = hier(), stil = await slag(k);
        if (hier() === was) my.nee = k + was;
        else if (!stil && vas === my) vas = null; // die stroom het hom gevat
      }
    };
    g.addEventListener("pointerdown", (ev) => {
      if (!ev.isPrimary || ev.button > 0 || klaar) return;
      vas = { p: punt(ev), geskuif: false };
      g.setPointerCapture(ev.pointerId);
      g.classList.add("vas");
    });
    g.addEventListener("pointermove", (ev) => { if (vas) { vas.p = punt(ev); volg(); } });
    const los = () => { vas = null; g.classList.remove("vas"); };
    g.addEventListener("pointerup", los);
    g.addEventListener("pointercancel", los);
    // ’n Tik langs die perd: swem een slag in daardie rigting. ’n Trek tel nie as nog ’n tik nie.
    let druk = null;
    for (const e of [svg, g]) {
      e.addEventListener("pointerdown", (ev) => { druk = ev.isPrimary && !ev.button ? { x: ev.clientX, y: ev.clientY, van: hier() } : null; });
      e.addEventListener("pointerup", (ev) => {
        const d = druk;
        druk = null;
        if (!d || besig || klaar || d.van !== hier() || Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 12) return;
        const k = rigting(punt(ev), 0.5);
        if (k) slag(k);
      });
    }
  }
  kies();
}
