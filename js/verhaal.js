// Bou ’n verhaal uit sy JSON-lêer. Dieselfde kode werk vir latere verhale.
import { el, laai, lees, stoor, wortel } from "./gedeel.js";
import { effek } from "./effekte.js";
import * as voorlees from "./voorlees.js";
import { kyksoek, reddingspel, swemtoneel, volgordespel } from "./speletjies.js";
import { leef } from "./lewend.js";

const id = document.body.dataset.verhaal;
const main = document.getElementById("verhaal");
const beeldgids = `${wortel}beelde/${id}/`;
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

function prent(toneel, bate, eerste) {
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
  });
  img.src = beeldgids + lêers.at(-1).file;
  laag.append(img);
  if (bate.living) raam.vlaag = leef(raam, img, bate.living, beeldgids + bate.living.mask);
  const e = effek(toneel.effect);
  if (e) laag.append(e);
  return raam;
}

const KEUSE_IKONE = {
  roep: "M4 10v4h3l6 4V6L7 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11",
  troos: "M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z",
  help: "M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5",
};

function maakKeuses(toneel, antwoord) {
  const ry = el("div", { class: "keuses", role: "group", "aria-label": toneel.hint });
  for (const k of toneel.choices) {
    const b = el("button", { class: "keuse", type: "button", "aria-pressed": "false" });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KEUSE_IKONE[k.id] ?? ""}"/></svg>`;
    b.append(k.label);
    b.addEventListener("click", () => {
      for (const ander of ry.children) ander.setAttribute("aria-pressed", String(ander === b));
      antwoord.textContent = k.reply;
    });
    ry.append(b);
  }
  return ry;
}

/** Alinea’s uit gewone teks; *klankwoorde* kry hul eie styl. */
function vertelling(teks) {
  return el("div", { class: "vertel" }, ...teks.split("\n\n").map((alinea) =>
    el("p", {}, ...alinea.split(/\*(.+?)\*/).map((deel, i) => (i % 2 ? el("em", { class: "klank", text: deel }) : deel)))));
}

function luisterknop(toneel) {
  const b = el("button", { class: "luister", type: "button", text: "Luister", hidden: true });
  const klank = toneel.audio_file ? `${wortel}klank/${id}/${toneel.audio_file}` : null;
  let besig = false;
  b.addEventListener("click", () => {
    if (besig) return voorlees.stop();
    voorlees.begin({ teks: toneel.narration.replaceAll("*", ""), klank }, () => { besig = false; b.textContent = "Luister weer"; });
    besig = true;
    b.textContent = "Stop";
  });
  if (klank) b.hidden = false;
  else voorlees.wagVirStem(() => { b.hidden = false; });
  return b;
}

function maakToneel(toneel, bates, nommer) {
  const bate = bates.get(toneel.asset_id);
  const raam = prent(toneel, bate, nommer === 0);
  const kopId = `toneel-${toneel.id}`;
  const teks = el("div", { class: "teks" },
    el("h2", { id: kopId, tabindex: "-1", text: toneel.title }),
    el("p", { class: "skerm", text: toneel.screen_text }),
    vertelling(toneel.narration),
    luisterknop(toneel));
  const antwoord = el("p", { class: "ontdekking", "aria-live": "polite" });

  const gids = (naam) => beeldgids + bates.get(naam).files.at(-1).file;
  if (toneel.game) {
    const spel = el("div", { class: "spel" }, raam, el("div", { class: "teks" }, ...reddingspel(toneel, raam, gids)));
    return el("section", { id: toneel.id, class: `toneel metspel ${toneel.id}`, "aria-labelledby": kopId }, teks, spel);
  }
  if (toneel.effect === "keuses") {
    teks.append(el("p", { class: "wenk stil", text: toneel.hint }), maakKeuses(toneel, antwoord), antwoord);
    antwoord.textContent = toneel.optional_text;
  } else if (toneel.find) {
    teks.append(el("p", { class: "ontdekking", text: toneel.optional_text }));
    const soek = el("div", { class: "soekblok" }, raam, kyksoek(toneel, raam));
    return el("section", { id: toneel.id, class: `toneel ${toneel.id}`, "aria-labelledby": kopId }, soek, teks);
  } else if (!toneel.effect && !toneel.swim) {
    teks.append(el("p", { class: "ontdekking", text: toneel.optional_text }), el("p", { class: "wenk stil", text: toneel.hint }));
  } else {
    const wenk = el("p", { class: "wenk", "aria-hidden": "true", text: toneel.hint });
    const raak = el("button", { class: "raak", type: "button", "aria-label": toneel.hint });
    raam.append(raak, el("div", { class: "wenkplek" }, wenk, antwoord));
    const swem = toneel.swim ? swemtoneel(toneel, raam, gids) : null;
    const ontdek = (vanvoor) => {
      raam.vlaag?.();
      const art = raak.closest("section");
      if (vanvoor) {
        art.classList.remove("wakker");
        void art.offsetWidth; // begin die beweging weer van voor af
      }
      art.classList.add("wakker", "ontdek");
      if (antwoord.textContent !== toneel.optional_text) antwoord.textContent = toneel.optional_text;
    };
    // ’n Vee na die kant toe laat die wind waai; op en af bly gewone blaai.
    let veeg = null;
    raak.addEventListener("pointerdown", (ev) => { veeg = ev.clientX; });
    raak.addEventListener("pointermove", (ev) => {
      if (veeg === null || Math.abs(ev.clientX - veeg) < 40) return;
      veeg = ev.clientX;
      ontdek(false);
    });
    for (const s of ["pointerup", "pointercancel", "pointerleave"]) raak.addEventListener(s, () => { veeg = null; });
    raak.addEventListener("click", (ev) => {
      swem?.();
      ontdek(true);
      if (ev.detail > 0) rimpel(raam, ev);
    });
  }
  return el("section", { id: toneel.id, class: `toneel ${toneel.id}`, "aria-labelledby": kopId }, raam, teks);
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

function maakEinde(d) {
  const sleutel = `ontdek:${id}`;
  const knop = el("button", { class: "groot", type: "button" });
  const boodskap = el("p", { class: "klein", role: "status" });
  const wys = (klaar) => {
    knop.textContent = klaar ? d.completion_label : `Merk as ${d.completion_label}`;
    knop.classList.toggle("klaar", klaar);
    knop.setAttribute("aria-pressed", String(klaar));
  };
  wys(lees(sleutel) === "ja");
  knop.addEventListener("click", () => {
    const gestoor = stoor(sleutel, "ja");
    wys(true);
    boodskap.textContent = gestoor
      ? "Jy het hierdie verhaal ontdek."
      : "Jy het hierdie verhaal ontdek. Hierdie blaaier kan die merk net vir nou onthou.";
  });
  return el("section", { class: "einde", "aria-label": "Einde van die verhaal" },
    el("img", { src: beeldgids + d.badge_asset, alt: "", width: 440, height: 440, loading: "lazy" }),
    knop, boodskap, el("a", { class: "groot lig", href: `${wortel}index.html`, text: "Terug na verhale" }));
}

function maakGrootmense(d) {
  return el("details", { class: "grootmense" },
    el("summary", { text: "Vir grootmense" }),
    ...d.caregiver_info.map((t) => el("p", { text: t })),
    el("p", { text: "Bronne wat ons gebruik het:" }),
    el("ul", {}, ...d.source_names.map((b) => el("li", { text: b }))));
}

function skakelaars() {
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

skakelaars();
try {
  const d = await laai(`inhoud/${id}.json`);
  const bates = new Map(d.assets.map((a) => [a.id, a]));
  const tonele = d.scenes.map((t, i) => maakToneel(t, bates, i));
  main.append(...[
    el("section", { class: "begin" },
      el("img", { src: beeldgids + d.badge_asset, alt: "Wolraad en die perd", width: 440, height: 440 }),
      el("h1", { text: d.title }),
      el("p", { class: "onder", text: d.subtitle }),
      el("p", { class: "nota" }, el("strong", { text: "Vir grootmense: " }), d.caregiver_note),
      el("a", { class: "groot", href: `#${d.scenes[0].id}`, text: "Begin die verhaal" })),
    ...tonele, d.order_game ? volgordespel(d.order_game, (naam) => beeldgids + bates.get(naam).files[0].file) : null, maakEinde(d), maakGrootmense(d),
  ].filter(Boolean));
} catch (fout) {
  console.error(fout);
  main.append(el("p", { class: "nota", role: "alert", text: "Die verhaal wil nie nou oopmaak nie. Probeer asseblief weer." }));
}
