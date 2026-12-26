// Stap 2 van “Die lang nag”: draai die pype totdat donker bloed by die masjien uitkom en rooi bloed terugloop.
// Die kind kies eers een van drie vlakke. In die laaste twee kruis die pype op brûe. Niks lek nie.
// Elke draai tel. Is die draaie op, haal die span asem en begin dieselfde pad oor. Louis slaap altyd rustig.
import { el } from "./gedeel.js";
import { klank, speel } from "./klank.js";
import { ikoonknop, stelIkoon, sterre } from "./ikone.js";
import { meter, verloor } from "./verloor.js";

// Ry en kolom as twee syfers; ry 0 is bo, by die masjien. op = donker bloed, af = rooi bloed. ’n Vakkie in albei is ’n brug.
const VLAKKE = {
  kort: { n: 3, paaie: [{ op: [20, 10, 0], af: [2, 12, 11, 21, 22] }, { op: [20, 21, 11, 10, 0], af: [2, 12, 22] }] },
  lank: { n: 4, paaie: [
    { op: [30, 20, 21, 31, 32, 22, 12, 2, 3], af: [0, 1, 11, 12, 13, 23, 33] }, { op: [30, 31, 21, 11, 1, 2, 3], af: [0, 10, 11, 12, 13, 23, 22, 32, 33] },
    { op: [30, 31, 32, 22, 12, 13, 3], af: [0, 1, 11, 10, 20, 21, 22, 23, 33] }, { op: [30, 20, 10, 11, 12, 2, 3], af: [0, 1, 11, 21, 31, 32, 22, 23, 33] }] },
  kruis: { n: 5, paaie: [
    { op: [40, 41, 31, 30, 20, 10, 11, 12, 13, 14, 4], af: [0, 1, 11, 21, 22, 12, 2, 3, 13, 23, 24, 34, 33, 32, 42, 43, 44] },
    { op: [40, 30, 31, 32, 33, 34, 24, 14, 13, 3, 4], af: [0, 1, 2, 12, 11, 10, 20, 21, 31, 41, 42, 32, 22, 23, 33, 43, 44] },
    { op: [40, 41, 31, 30, 20, 21, 11, 1, 2, 12, 22, 23, 13, 3, 4], af: [0, 10, 11, 12, 13, 14, 24, 34, 33, 32, 42, 43, 44] },
    { op: [40, 41, 31, 21, 22, 32, 42, 43, 33, 23, 24, 14, 13, 12, 2, 3, 4], af: [0, 1, 11, 10, 20, 30, 31, 32, 33, 34, 44] }] },
};
const EKSTRA = { kort: 8, lank: 12, kruis: 16 }; // draaie bo die minste wat nodig is
const ORDE = Object.keys(VLAKKE);
const D = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const m4 = (x) => ((x % 4) + 4) % 4;
const KLEUR = { donker: "#7c1f3d", rooi: "#f0433a" };
const beweeg = () => document.documentElement.dataset.beweging !== "af";

// ’n Klein prentjie van die pype, sodat ’n kind wat nog nie lees nie ook kan kies.
function prentjie({ n, paaie }) {
  const { op, af } = paaie[0], X = (c) => (c % 10) + 0.5, Y = (c) => Math.floor(c / 10) + 0.5;
  const lyn = (lys) => `M${X(lys[0])} ${lys === op ? n : 0}${lys.map((c) => `L${X(c)} ${Y(c)}`).join("")}V${lys === op ? 0 : n}`;
  const blok = [...new Set([...op, ...af])].map((c) => `<rect x="${X(c) - 0.46}" y="${Y(c) - 0.46}" width=".92" height=".92" rx=".1" fill="#8fb3a8"/>`).join("");
  const pyp = (lys, kleur) => `<path d="${lyn(lys)}" stroke="#f6f1e1" stroke-width=".46"/><path d="${lyn(lys)}" stroke="${kleur}" stroke-width=".3"/>`;
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true">${blok}<g fill="none" stroke-linejoin="round">${pyp(op, KLEUR.donker)}${pyp(af, KLEUR.rooi)}</g></svg>`;
}

export function bloedpad(k) {
  const { stap } = k;
  let P, n, sel, loop, pad, vorige, vlak = null, laas = -1, bord;
  let draaie = 0, op = false, haalWeg = null;
  const tel = meter({ raam: k.raam, plek: k.bord, label: stap.turns, ikoon: "oor" });
  k.raam.append(k.bord); // die bord is hoër as die vierkantige prent
  const help = ikoonknop("help", stap.help);
  const weer = ikoonknop("oor", stap.restart);
  const ander = ikoonknop("vlak", stap.other);
  const ry = el("div", { class: "pypry" });
  k.ekstra(ry);

  // Eers kies die kind hoe moeilik. Die gordyn bly toe totdat daar gekies is.
  function kies(ev) {
    ry.hidden = true;
    haalWeg?.();
    tel.weg();
    k.raam.classList.remove("hoog");
    k.raam.style.aspectRatio = "1";
    k.raam.style.removeProperty("--v");
    const knoppies = el("div", { class: "vlakke", role: "group", "aria-label": stap.pick }, ...ORDE.map((v, i) => {
      const b = el("button", { type: "button" });
      b.innerHTML = prentjie(VLAKKE[v]);
      b.setAttribute("aria-label", stap.levels[v].label);
      b.append(sterre(i + 1));
      b.addEventListener("click", (e) => {
        begin(v);
        if (e.detail === 0) bord.querySelector('[role="button"]').focus({ preventScroll: true });
      });
      return b;
    }));
    const doek = (kant) => el("img", { class: `doek ${kant}`, src: k.adres("gordyn"), alt: "", draggable: "false" });
    k.bord.replaceChildren(doek("links"), doek("regs"), knoppies);
    k.knop(null);
    k.sê(stap.start);
    if (!ev) return;
    k.raam.scrollIntoView({ block: "nearest", behavior: beweeg() ? "smooth" : "auto" });
    if (ev.detail === 0) knoppies.firstChild.focus({ preventScroll: true });
  }

  function bou() {
    sel = {};
    for (const [kleur, lys] of [["donker", P.op], ["rooi", P.af]]) {
      lys.forEach((c, i) => {
        const rig = (b) => D.findIndex(([r, q]) => c + r * 10 + q === b);
        const van = i ? rig(lys[i - 1]) : kleur === "rooi" ? 0 : 2;
        const na = i < lys.length - 1 ? rig(lys[i + 1]) : kleur === "rooi" ? 2 : 0;
        if (sel[c]) { sel[c].brug = true; sel[c].d = 0; return; }
        const reguit = m4(van + 2) === na;
        const reg = reguit ? van % 2 : m4(van + 1) === na ? van : na;
        const lê = vlak === "kort" && kleur === "donker" && !i; // een pyp lê reeds reg, as voorbeeld
        sel[c] = { c, reguit, reg, d: lê ? reg : reg + 1 + (reguit ? 0 : Math.floor(Math.random() * 3)) };
      });
    }
  }
  const reg = (s) => s.brug || (s.reguit ? m4(s.d) % 2 === s.reg : m4(s.d) === s.reg);

  // Volg die bloed regtig deur die pype, soos hulle nou lê.
  function volg(begin, ingang, einde, uitgang) {
    let c = begin, e = ingang;
    const loopstap = [];
    for (let i = 0; i < 60; i++) {
      const s = sel[c];
      let uit;
      if (!s) break;
      if (s.brug) uit = m4(e + 2);
      else if (s.reguit) {
        if (m4(s.d) % 2 !== e % 2) break;
        uit = m4(e + 2);
      } else {
        const a = m4(s.d), b = m4(s.d + 1);
        if (e === a) uit = b; else if (e === b) uit = a; else break;
      }
      loopstap.push({ c, e });
      if (c === einde && uit === uitgang) return { stap: loopstap, klaar: true };
      const r = Math.floor(c / 10) + D[uit][0], q = (c % 10) + D[uit][1];
      if (r < 0 || r >= n || q < 0 || q >= n) break;
      c = r * 10 + q;
      e = m4(uit + 2);
    }
    return { stap: loopstap, klaar: false };
  }

  function teken() {
    const b = n === 3 ? 100 : n === 4 ? 88 : 72, x0 = (400 - b * n) / 2, y0 = 240, onder = y0 + b * n, H = onder + 84;
    const X = (c) => x0 + b * ((c % 10) + 0.5), Y = (c) => y0 + b * (Math.floor(c / 10) + 0.5);
    const dIn = X(P.op[0]), dUit = X(P.op.at(-1)), rIn = X(P.af[0]), rUit = X(P.af.at(-1));
    k.raam.style.aspectRatio = `400 / ${H}`;
    k.raam.style.setProperty("--v", String(400 / H));
    const V = "M0 -.515V.515", O = "M-.515 0H.515", B = "M0 -.515V-.5A.5 .5 0 0 0 .5 0H.515";
    const beeld = (naam, klas) => `<image class="${klas}" href="${k.adres(naam)}" x="-.52" y="-.52" width="1.04" height="1.04"/>`;
    const lae = (vorm, d) => `${beeld(`${vorm}leeg`, "leegpyp")}${beeld(`${vorm}donker`, "bloed donker")}${beeld(`${vorm}rooi`, "bloed rooi")}<path class="stroom" d="${d}"/>`;
    const pyp = (s) => `<g class="pyp${s.brug ? " brug" : ""}" data-c="${s.c}" ${s.brug ? `aria-label="${stap.bridge}" role="img"` : 'role="button" tabindex="0"'} transform="translate(${X(s.c)} ${Y(s.c)}) scale(${b})"><rect class="fokus" x="-.48" y="-.48" width=".96" height=".96" rx=".1"/>${s.brug
      ? `<g class="as" data-as="1"><g transform="rotate(90)">${lae("reg", V)}</g></g><path class="skadu" d="M0 -.3V.3"/><g class="as" data-as="0">${lae("reg", V)}</g>`
      : `<g class="draai as">${s.reguit ? lae("reg", V) : lae("bog", B)}</g>`}</g>`;
    const teel = (s) => `<g transform="translate(${X(s.c)} ${Y(s.c)}) scale(${b})">${beeld(s.brug ? "teelbrug" : "teel", "")}</g>`;
    const D3 = { donker: ["#3d0c1c", "#6d1a30", "#8f2440", "#b84c62"], rooi: ["#5f1512", "#a32a22", "#c93a30", "#ee7a66"] };
    // ’n Glasslang soos dié in die prent: skaduwee, donker rand, blink rand, bloed en ’n ligstreep.
    const slang = (d, kleur) => `<g fill="none" stroke-linejoin="round">${[["#081818", 0.4, 0.4, "translate(3 4)"], ["#625f55", 0.36, 1], ["#f6f1e1", 0.335, 1], ["#a9a698", 0.29, 1], [D3[kleur][0], 0.272, 1], [D3[kleur][1], 0.24, 1], [D3[kleur][2], 0.17, 1], [D3[kleur][3], 0.05, 0.9]].map(([kl, w, o, t]) => `<path d="${d}" stroke="${kl}" stroke-width="${b * w}" stroke-opacity="${o}"${t ? ` transform="${t}"` : ""}/>`).join("")}</g>`;
    const kraag = (x, y) => `<g transform="translate(${x} ${y})"><rect x="${-b * 0.222}" y="${-b * 0.05}" width="${b * 0.444}" height="${b * 0.1}" rx="2" fill="url(#bp-staal)" stroke="#4d463c" stroke-width=".8"/><path d="M${-b * 0.21} ${b * 0.015}H${b * 0.21}" stroke="#4d463c" stroke-opacity=".55" stroke-width="1"/></g>`;
    // Die pype kruis nie bo nie: die linkerkantste een gaan na die masjien se linkerkant.
    const punt = (x) => (x < 200 ? 196 : 366);
    const na = (x) => {
      const q = punt(x), r = 13 * Math.sign(q - x);
      return `M${x} ${y0 + 1}V${226 + 9}Q${x} 226 ${x + r} 226H${q - r}Q${q} 226 ${q} 214V200`;
    };
    const lap = k.adres("lappe"), span = k.adres("span"), kombers = k.adres("radio");
    k.bord.innerHTML = `<svg class="pypbord toe" viewBox="0 0 400 ${H}" role="group" aria-label="${stap.board}">
<defs><radialGradient id="bp-kol" cx=".5" cy=".45" r=".55"><stop stop-color="#fff0bd" stop-opacity=".9"/><stop offset="1" stop-color="#fff0bd" stop-opacity="0"/></radialGradient>
<linearGradient id="bp-staal"><stop stop-color="#5d554a"/><stop offset=".16" stop-color="#cfc6b6"/><stop offset=".32" stop-color="#857b6d"/><stop offset=".5" stop-color="#fbf5e8"/><stop offset=".68" stop-color="#857b6d"/><stop offset=".84" stop-color="#cfc6b6"/><stop offset="1" stop-color="#5d554a"/></linearGradient>
<linearGradient id="bp-val" x2="0" y2="1"><stop stop-color="#04191a" stop-opacity=".75"/><stop offset="1" stop-color="#04191a" stop-opacity="0"/></linearGradient>
<radialGradient id="bp-nag" cx=".5" cy=".5" r=".72"><stop offset=".45" stop-color="#03161b" stop-opacity="0"/><stop offset="1" stop-color="#03161b"/></radialGradient></defs>
<image href="${lap}" x="${-(H - 180 - 400) / 2 - 60}" y="150" width="${H - 60}" height="${H - 60}"/><rect y="190" width="400" height="${H}" fill="#0a3034" fill-opacity=".34"/>
<svg y="0" width="400" height="214" viewBox="500 236 754 403.400"><image href="${span}" width="1254" height="1254"/></svg>
<image class="wiel" href="${k.adres("wiel")}" x="320.500" y="144.900" width="45" height="45"/>
<rect class="vog" x="264" y="93" width="27" height="64" rx="4" fill="${KLEUR.donker}"/>
<g fill="#fff"><circle class="borrel" cx="271" cy="150" r="2.500"/><circle class="borrel b2" cx="281" cy="146" r="2"/><circle class="borrel b3" cx="277" cy="153" r="3"/></g>
<rect y="213" width="400" height="20" fill="url(#bp-val)"/><circle class="lampie l1" cx="238.200" cy="197.800" r="17" fill="url(#bp-kol)"/><circle class="lampie l2" cx="315.200" cy="197.800" r="17" fill="url(#bp-kol)"/>
<ellipse class="straal" cx="200" cy="${y0 + (b * n) / 2}" rx="330" ry="${H * 0.62}" fill="url(#bp-kol)"/>
${Object.values(sel).map(teel).join("")}
${slang(na(dUit), "donker")}${slang(na(rIn), "rooi")}
${slang(`M${dIn} ${onder - 1}V${onder + 60}`, "donker")}${slang(`M${rUit} ${onder - 1}V${onder + 60}`, "rooi")}${kraag(punt(dUit), 206)}${kraag(punt(rIn), 206)}${kraag(dUit, y0)}${kraag(rIn, y0)}${kraag(dIn, onder)}${kraag(rUit, onder)}
<svg y="${onder + 14}" width="400" height="${H - onder - 14}" viewBox="330 1138 600 105"><image href="${kombers}" width="1254" height="1254"/></svg><rect y="${onder + 14}" width="400" height="12" fill="url(#bp-val)"/>
<text x="200" y="${onder + 62}" class="byt">${stap.blanket}</text>
<rect class="donkerte" width="400" height="${H}" fill="url(#bp-nag)"/>
${Object.values(sel).map(pyp).join("")}
<g class="gordyn links"><image href="${k.adres("gordyn")}" width="203" height="${H}" preserveAspectRatio="none"/></g>
<g class="gordyn regs"><image href="${k.adres("gordyn")}" width="203" height="${H}" preserveAspectRatio="none" transform="translate(400 0) scale(-1 1)"/></g></svg>`;
    bord = k.bord.firstChild;
    bord.querySelectorAll(".pyp").forEach((g) => {
      const s = sel[g.dataset.c];
      s.g = g;
      if (s.brug) return;
      g.addEventListener("click", () => draai(s));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draai(s); } });
    });
    bord.querySelector(".wiel").addEventListener("click", wielOm); // die wiel in die prent werk ook
  }

  function wys(eerste) {
    const a = volg(P.op[0], 2, P.op.at(-1), 0), r = a.klaar ? volg(P.af[0], 0, P.af.at(-1), 2) : { stap: [], klaar: false };
    for (const s of Object.values(sel)) {
      s.g.querySelectorAll(".as").forEach((x) => x.classList.remove("aan", "donker", "rooi"));
      if (s.brug) continue;
      s.g.querySelector(".draai").style.transform = `rotate(${s.d * 90}deg)`;
      s.g.setAttribute("aria-label", stap.pipe.replace("{r}", Math.floor(s.c / 10) + 1).replace("{k}", (s.c % 10) + 1).replace("{t}", reg(s) ? stap.right : stap.turn));
    }
    // Die bloed loop pyp vir pyp verder: net die nuwe stukke wag.
    for (const [kleur, w] of [["donker", a], ["rooi", r]]) {
      const was = vorige[kleur] ?? 0;
      w.stap.forEach(({ c, e }, i) => {
        const s = sel[c], x = s.g.querySelector(s.brug ? `[data-as="${e % 2}"]` : ".as"), bl = x.querySelector(`.bloed.${kleur}`);
        x.style.setProperty("--w", `${eerste ? 0 : Math.max(0, i - was) * 0.09 + 0.12}s`);
        void bl.getBoundingClientRect();
        x.classList.add("aan", kleur);
        x.querySelector(".stroom").classList.toggle("om", !(s.brug ? e === 0 || e === 3 : m4(s.d) === e));
      });
      if (!eerste && w.stap.length > was) klank.gloep();
    }
    const klaar = a.klaar && r.klaar;
    if (!eerste && ((a.klaar && !pad.a) || (klaar && !pad.k))) klank.helder();
    vorige = { donker: a.stap.length, rooi: r.stap.length };
    pad = { a: a.klaar, k: klaar };
    for (const [klas, aan] of [["half", a.klaar], ["heel", klaar], ["loop", loop]]) bord.classList.toggle(klas, aan);
    bord.querySelector(".vog").style.fill = loop ? KLEUR.rooi : "";
    help.hidden = klaar;
    stelIkoon(weer, "oor", loop ? stap.replay : stap.restart);
    if (!loop) {
      k.sê(klaar ? stap.whole : a.klaar ? stap.half : !eerste && a.stap.length > 1 ? stap.flows : stap.levels[vlak].start);
      k.knop(klaar ? stap.wheel : null, wielOm, "zapknop", "wiel");
    }
  }
  function draai(s) {
    if (loop || op || pad.k) return;
    s.d += 1;
    klank.klik();
    tel.stel(draaie -= 1);
    wys();
    if (draaie > 0 || pad.k) return;
    op = true;
    help.hidden = true;
    k.sê(stap.lost);
    haalWeg = verloor({ raam: k.raam, teks: stap.lost, knop: stap.retry, weer: () => begin(vlak, true) });
  }
  function wielOm() {
    if (loop || !pad.k) return;
    loop = true;
    wys();
    speel([["woesj"], ["woesj"], ["woesj"]], { lyn: "masjien" });
    const volgende = ORDE[ORDE.indexOf(vlak) + 1];
    if (volgende) {
      weer.before(ikoonknop("volgende", `${stap.harder} ${stap.levels[volgende].label}`, () => begin(volgende), "", ORDE.indexOf(volgende) + 1));
    }
    k.klaar();
  }
  /** Die minste draaie wat nog nodig is; ’n tik draai altyd na regs. */
  const nodig = () => Object.values(sel).reduce((t, s) => t + (reg(s) ? 0 : s.reguit ? 1 : m4(s.reg - s.d)), 0);
  function begin(v, dieselfde) {
    haalWeg?.();
    const V = VLAKKE[v];
    let i = laas;
    if (!dieselfde) do i = Math.floor(Math.random() * V.paaie.length); while (v === vlak && i === laas);
    vlak = v;
    laas = i;
    P = V.paaie[i];
    n = V.n;
    loop = false;
    pad = {};
    vorige = {};
    k.raam.classList.add("hoog");
    ry.hidden = false;
    ry.replaceChildren(help, weer, ander);
    op = false;
    bou();
    draaie = nodig() + EKSTRA[v];
    tel.begin(draaie);
    teken();
    wys(true);
    const hierdie = bord;
    void hierdie.getBoundingClientRect();
    k.later(() => hierdie.classList.remove("toe"), beweeg() ? 350 : 0);
  }
  help.addEventListener("click", () => {
    const s = [...P.op, ...P.af].map((c) => sel[c]).find((q) => !reg(q));
    if (!s) return;
    while (!reg(s)) s.d += 1;
    klank.klik();
    wys();
  });
  weer.addEventListener("click", () => begin(vlak));
  ander.addEventListener("click", kies);
  kies();
}
