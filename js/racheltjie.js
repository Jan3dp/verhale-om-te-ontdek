// Net vir Racheltjie de Beer: die karos, die spore in die sneeu, die oefening en die vraag oor die kalfie.
import { el } from "./gedeel.js";
import { klank } from "./klank.js";

/** Spore wat vanself toesneeu, of die kind nou daaraan raak of nie. ’n Vinger laat hulle net saggies gloei.
 *  Die uitkoms is altyd dieselfde: die kind lei niemand verkeerd nie en kan ook niks verander nie. */
export function spoor(toneel, gids, sneeu) {
  const t = toneel.trail;
  const e = el("div", { class: "effek spoor", "aria-hidden": "true" });
  const toe = el("img", { class: "toe", src: gids(t.cover), alt: "", draggable: "false" });
  const ligte = t.steps.map(([x, y]) => {
    const l = el("i", {});
    l.style.cssText = `left:${x}%;top:${y}%`;
    return { x, y, l };
  });
  const [x0, y0, x1, y1] = t.area;
  const vat = el("span", { class: "spoorvat" }); // net hier volg die vinger; op die res van die prent blaai ’n mens gewoon
  vat.style.cssText = `left:${x0}%;top:${y0}%;width:${x1 - x0}%;height:${y1 - y0}%`;
  e.append(toe, ...ligte.map((p) => p.l), sneeu(), vat);

  let tyd = 0, laas = 0, raf = 0, rand = 0;
  const klaar = () => tyd >= t.wait + t.close;
  function teken() {
    const deel = Math.min(1, Math.max(0, (tyd - t.wait) / t.close));
    rand = t.from + (t.to - t.from) * deel; // alles bokant hierdie lyn is toegesneeu
    const masker = deel ? `linear-gradient(to bottom, #000 ${rand - 2}%, transparent ${rand}%)` : "linear-gradient(transparent, transparent)";
    toe.style.webkitMaskImage = masker;
    toe.style.maskImage = masker;
    if (deel) for (const p of ligte) if (p.y < rand) p.l.classList.remove("aan");
  }
  function wysTeks(teks) {
    const s = e.closest("section");
    const a = s.querySelector(".wenkplek .ontdekking");
    s.classList.toggle("ontdek", Boolean(teks));
    if (a.textContent !== teks) a.textContent = teks;
  }
  function stap(nou) {
    tyd += Math.min(0.2, Math.max(0, nou - laas) / 1000);
    laas = nou;
    teken();
    if (klaar()) {
      raf = 0;
      wysTeks(t.done);
      return;
    }
    raf = requestAnimationFrame(stap);
  }
  // Die tyd loop net terwyl die spore op die skerm is. Van die skerm af begin dit volgende keer weer van voor af.
  new IntersectionObserver((r) => {
    if (r.at(-1).isIntersecting) {
      if (raf || klaar()) return;
      laas = performance.now();
      raf = requestAnimationFrame(stap);
      return;
    }
    cancelAnimationFrame(raf);
    raf = 0;
    if (!klaar()) return;
    tyd = 0;
    for (const p of ligte) p.l.classList.remove("aan");
    teken();
    wysTeks("");
  }).observe(vat);
  teken();

  e.raakEffek = (ev) => {
    if (klaar()) return t.done;
    const oop = ligte.filter((p) => p.y >= rand);
    if (!ev || (ev.type === "click" && ev.detail === 0)) { // sleutelbord: al die spore gelyk
      for (const p of oop) p.l.classList.add("aan");
      return t.found;
    }
    const r = e.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 100, y = ((ev.clientY - r.top) / r.height) * 100;
    for (const p of oop) if (Math.hypot(p.x - x, p.y - y) < 4.5) p.l.classList.add("aan");
    return oop.some((p) => p.l.classList.contains("aan")) ? t.found : t.look;
  };
  for (const s of ["pointerdown", "pointermove"]) {
    vat.addEventListener(s, (ev) => { if (ev.buttons) wysTeks(e.raakEffek(ev)); });
  }
  return e;
}

const IKONE = [
  "M8 10a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM16 12a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5zM3 20v-3a5 5 0 0 1 9.500-2M12 20v-2a4 4 0 0 1 8 0v2M12 20H3M20 20h-8",
  "M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5z",
  "M4 10v4h3l6 4V6L7 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11",
];

/** Oefening: hou vas, staan stil, roep. Elke roep bring ’n lig nader. Geen tyd of punte nie, en dit kan nie misluk nie.
 *  Haal `game` uit die toneel in die JSON, dan is die drie gewone keuseknoppies terug. */
export function oefenspel(toneel, raam) {
  const g = toneel.game;
  const ligte = g.lights.map((groep) => groep.map(([x, y, r]) => {
    const l = el("span", {});
    l.style.cssText = `left:${x}%;top:${y}%;width:${r * 2}%`;
    return l;
  }));
  raam.querySelector(".laag").append(el("div", { class: "effek gloei", "aria-hidden": "true" }, ...ligte.flat()));

  const stappe = g.steps.map((s, i) => {
    const li = el("li", { class: "keuse" });
    li.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKONE[i]}"/></svg>`;
    li.append(s.label);
    return li;
  });
  const taal = el("p", { class: "speltaal", role: "status" });
  const knop = el("button", { class: "groot swem", type: "button" });
  let nr = 0, roepe = 0, wag = 0;

  function wys(teks) {
    const klaar = nr === g.steps.length;
    stappe.forEach((li, i) => {
      li.classList.toggle("klaar", i < nr);
      if (i === nr) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    taal.textContent = teks ?? g.steps[nr].text;
    knop.textContent = klaar ? g.again : g.steps[nr].button;
    knop.classList.toggle("lig", klaar);
  }
  function tel(i) { // tel rustig saam; niemand hoef gou te maak nie
    knop.setAttribute("aria-disabled", "true");
    taal.textContent = g.counts.slice(0, i + 1).join(" … ");
    wag = setTimeout(() => {
      if (i + 1 < g.counts.length) return tel(i + 1);
      wag = 0;
      knop.removeAttribute("aria-disabled");
      nr += 1;
      wys();
    }, 1000);
  }
  knop.addEventListener("click", () => {
    if (wag) return;
    const s = g.steps[nr];
    if (!s) { // oefen weer
      nr = roepe = 0;
      for (const l of ligte.flat()) l.classList.remove("aan");
      wys();
    } else if (s.count) {
      tel(0);
    } else if (s.calls) {
      for (const l of ligte[roepe]) l.classList.add("aan");
      klank.gloei();
      const teks = s.calls[roepe];
      roepe += 1;
      if (roepe === s.calls.length) nr += 1;
      wys(teks);
    } else {
      nr += 1;
      wys();
    }
  });
  wys();
  return [el("h3", { class: "oefenkop", text: g.title }), el("ol", { class: "keuses oefenstappe" }, ...stappe), taal, knop,
    el("p", { class: "ontdekking", text: toneel.optional_text })];
}

/** Toneel 3: hang vir Boetie die karos om. Sleep of tik; dit kan nie misluk nie. Die res is die gewone kyk-en-soek.
 *  Niks word vervorm nie: ’n los laag wys Boetie sonder karos, en verdwyn wanneer die karos op sy plek is. */
export function karossoek(toneel, raam, gids, kyksoek) {
  const k = toneel.dress;
  const pil = kyksoek(toneel, raam);
  const laag = raam.querySelector(".laag");
  const vind = [...laag.querySelectorAll(".vind")].filter((v) => v.getAttribute("aria-label") === k.label);
  const sonder = el("img", { class: "sonderkaros", src: gids(k.without), alt: "", draggable: "false" });
  const ring = el("div", { class: "teiken karosplek", "aria-hidden": "true" });
  ring.style.cssText = `left:${k.target[0]}%;top:${k.target[1]}%`;
  const karos = el("button", { class: "loskaros", type: "button", "aria-label": k.action }, el("img", { src: gids(k.cloak), alt: "", draggable: "false" }));
  laag.querySelector(".vind").before(sonder, ring);
  laag.append(karos);
  for (const v of vind) v.hidden = true; // eers wanneer hy dit dra, kan ’n mens dit daar vind

  let plek = [...k.start], greep = null, om = false;
  const plaas = (p, skaal) => {
    karos.style.left = `${p[0]}%`;
    karos.style.top = `${p[1]}%`;
    karos.style.width = `${k.width * skaal}%`;
  };
  plaas(plek, k.scale);

  function hang() {
    if (om) return;
    om = true;
    raam.classList.add("karosom");
    plaas(k.home, 1);
    klank.fladder(0.5);
    for (const v of vind) v.hidden = false;
    vind[0].click(); // merk dit as gevind en sê die woorde
    if (document.activeElement === karos) laag.querySelector(".vind:not(.gevind)")?.focus({ preventScroll: true });
    karos.tabIndex = -1;
    karos.setAttribute("aria-hidden", "true");
  }
  karos.addEventListener("pointerdown", (ev) => {
    if (om || !ev.isPrimary || ev.button > 0) return;
    greep = { x: ev.clientX, y: ev.clientY, van: plek, r: laag.getBoundingClientRect(), geskuif: false };
    karos.setPointerCapture(ev.pointerId);
    karos.classList.add("vas");
  });
  karos.addEventListener("pointermove", (ev) => {
    if (!greep) return;
    const dx = ev.clientX - greep.x, dy = ev.clientY - greep.y;
    if (!greep.geskuif && Math.hypot(dx, dy) < 6) return;
    greep.geskuif = true;
    const perk = (v) => Math.min(88, Math.max(12, v));
    plek = [perk(greep.van[0] + (dx / greep.r.width) * 100), perk(greep.van[1] + (dy / greep.r.height) * 100)];
    plaas(plek, k.scale);
  });
  const los = () => {
    if (!greep) return;
    const { geskuif } = greep;
    greep = null;
    karos.classList.remove("vas");
    if (geskuif && Math.hypot(plek[0] - k.home[0], plek[1] - k.home[1]) < k.near) hang();
  };
  karos.addEventListener("pointerup", (ev) => {
    const tik = greep && !greep.geskuif;
    los();
    if (tik && ev.pointerType) hang(); // ’n gewone tik werk ook
  });
  karos.addEventListener("pointercancel", los);
  karos.addEventListener("click", (ev) => { if (ev.detail === 0) hang(); }); // sleutelbord
  return pil;
}

/** ’n Oop vraag sonder regte antwoord. Ons vertel nie ’n einde nie, want die ou storie sê nie. */
export function wonder(w, gids) {
  const antwoord = el("p", { class: "ontdekking", role: "status" });
  const knoppe = w.prompts.map((v) => {
    const b = el("button", { class: "keuse", type: "button", "aria-pressed": "false", text: v.label });
    b.addEventListener("click", () => {
      for (const a of knoppe) a.setAttribute("aria-pressed", String(a === b));
      antwoord.textContent = v.reply;
      klank.klik();
    });
    return b;
  });
  return el("section", { class: "wonder", "aria-labelledby": "wonder-kop" },
    el("img", { src: gids(w.asset_id), alt: w.alt, loading: "lazy" }),
    el("h2", { id: "wonder-kop", text: w.title }),
    ...w.text.map((t) => el("p", { text: t })),
    el("div", { class: "keuses", role: "group", "aria-label": w.title }, ...knoppe), antwoord);
}
