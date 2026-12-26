// Die ouerhoekie agter die ratjie op die tuisblad. ’n Som hou jong kinders uit; dit is nie ’n wagwoord nie.
// Alles lê net op hierdie toestel, in localStorage: `ouers:speletjies` ("na", "oop" of "af") en `ouers:weg` (id’s met kommas).
import { el, ikoon, lees, REG, STER, stoor, veeVordering, versteek, wortel } from "./gedeel.js";

const KRUIS = "M6 6l12 12M18 6L6 18";
const OOG = "M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z";
const OOGTOE = "M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12zM4 20L20 4";
const BOEK = "M12 6C9.500 4 6 4 3 5v14c3-1 6.500-1 9 1c2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v14";
const SLOTOOP = "M7 11V8a5 5 0 0 1 9.600-2M6 11h12v9H6zM12 14.500v2.500";
const AF = "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M5.700 5.700l12.600 12.600";
const POTLOOD = "M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500";
const LUIDSPREKER = "M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11";
const MIKROFOON = "M12 3a3 3 0 0 1 3 3v5.500a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500M8.500 21.500h7";
const SPELE = [["na", BOEK, "Ná die storie"], ["oop", SLOTOOP, "Altyd oop"], ["af", AF, "Af"]];

const lukraak = (van, tot) => van + Math.floor(Math.random() * (tot - van + 1));

/** Die som. Reg: roep reg(). Verkeerd: ’n nuwe som, sodat raai nie help nie. */
function hek(reg) {
  const som = el("label", { class: "som", for: "ouersom" });
  const vak = el("input", { id: "ouersom", type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: 3, autocomplete: "off" });
  const sê = el("p", { class: "ouersê", role: "status" });
  let antwoord;
  const nuut = () => {
    const a = lukraak(6, 9), b = lukraak(6, 9);
    antwoord = a * b;
    som.textContent = `${a} × ${b} =`;
    vak.value = "";
  };
  nuut();
  const vorm = el("form", { class: "ouerhek" }, som, vak,
    el("button", { class: "ikoonknop groot", type: "submit", "aria-label": "Maak oop", title: "Maak oop" }, ikoon("ikoon", REG)), sê);
  vorm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!vak.value.trim()) return vak.focus();
    if (Number(vak.value) === antwoord) return reg();
    nuut();
    sê.textContent = `Nie reg nie. Probeer ${som.textContent.replace(" =", "")}.`;
    vak.focus();
  });
  return vorm;
}

function instellings(stories, verander) {
  const sê = el("p", { class: "ouersê", role: "status" });
  const hou = (sleutel, waarde) => {
    sê.textContent = stoor(sleutel, waarde) ? "" : "Hierdie blaaier kan dit net vir nou onthou.";
    verander();
  };

  const nou = lees("ouers:speletjies") ?? "na";
  const spele = el("fieldset", { class: "ouerblok" }, el("legend", { text: "Speletjies" }),
    el("div", { class: "ouerkeuse" }, ...SPELE.map(([waarde, prent, woord]) => {
      const r = el("input", { type: "radio", name: "ouerspele", value: waarde });
      r.checked = waarde === (SPELE.some(([w]) => w === nou) ? nou : "na");
      r.addEventListener("change", () => hou("ouers:speletjies", waarde));
      return el("label", {}, r, ikoon("lyn", prent), el("span", { text: woord }));
    })));

  const weg = versteek();
  const wys = el("fieldset", { class: "ouerblok" }, el("legend", { text: "Stories" }),
    el("div", { class: "ouerstories" }, ...stories.map((s) => {
      const oog = el("span", { class: "oog" });
      const b = el("button", { type: "button", role: "switch", "aria-label": `Wys ${s.title}` },
        el("span", { class: "ouerprent" }, el("img", { src: wortel + s.badge, alt: "", width: 440, height: 440 }), oog), el("span", { text: s.title }));
      const teken = () => {
        const sien = !weg.has(s.id);
        b.setAttribute("aria-checked", String(sien));
        oog.replaceChildren(ikoon("lyn", sien ? OOG : OOGTOE));
      };
      teken();
      b.addEventListener("click", () => {
        if (!weg.delete(s.id)) weg.add(s.id);
        teken();
        hou("ouers:weg", [...weg].join());
      });
      return b;
    })));

  const oor = el("fieldset", { class: "ouerblok" }, el("legend", { text: "Begin oor" }));
  const vra = (fokus) => {
    const n = stories.filter((s) => lees(`ontdek:${s.id}`) === "ja").length;
    const b = el("button", { class: "ouerknop", type: "button", disabled: !n }, ikoon("ouerster", STER), n ? `Vee ${n === 1 ? "die ster" : `al ${n} sterre`} uit` : "Nog geen sterre nie");
    b.addEventListener("click", () => {
      const nee = el("button", { class: "ouerknop", type: "button" }, ikoon("lyn", KRUIS), "Nee");
      const ja = el("button", { class: "ouerknop ja", type: "button" }, ikoon("lyn", REG), "Ja, vee uit");
      nee.addEventListener("click", () => vra(true));
      ja.addEventListener("click", () => {
        const gewis = veeVordering();
        vra();
        sê.textContent = gewis ? "Klaar. Die volgende kind kan begin." : "Hierdie blaaier wou dit nie uitvee nie.";
        kop.focus();
        verander();
      });
      oor.replaceChildren(oor.firstChild, el("p", { text: "Is jy seker? Dit kan nie teruggesit word nie." }), el("div", { class: "ouerry" }, nee, ja));
      nee.focus();
    });
    const kop = oor.firstChild;
    kop.tabIndex = -1;
    oor.replaceChildren(kop, b);
    if (fokus) b.focus();
  };
  const kop = oor.firstChild;
  vra();

  // Die twee blaaie maak self ’n lêer en laat die ouer kies vir wie. Hier en daar staan geen nommer, naam of adres nie, en so moet dit bly.
  const help = el("fieldset", { class: "ouerblok" }, el("legend", { text: "Iets verkeerd?" }),
    el("p", { text: "Merk dit en stuur dit met WhatsApp." }),
    el("div", { class: "ouerry" }, ...[["proeflees", POTLOOD, "Teks"], ["klanke", LUIDSPREKER, "Klank"]].map(([gids, prent, woord]) =>
      el("a", { class: "ouerknop", href: `${wortel}${gids}/index.html`, "aria-label": `${woord}: merk en stuur regstellings` }, ikoon("lyn", prent), woord))));

  const voorlees = el("fieldset", { class: "ouerblok" }, el("legend", { text: "Lees self voor" }),
    el("div", { class: "ouerry" }, el("a", { class: "ouerknop", href: `${wortel}opneem/index.html` }, ikoon("lyn", MIKROFOON), "Neem ’n storie op")));

  return el("div", { class: "ouerstel" }, spele, wys, voorlees, help, oor, sê, el("p", { class: "klein", text: "Dit geld net op hierdie toestel." }));
}

/** Maak die hoekie oop. verander() laat die tuisblad dadelik nuut wys. */
export function maakOuers(stories, verander) {
  const kop = el("h2", { id: "ouerkop", tabindex: "-1", text: "Vir ouers" });
  const toe = el("button", { class: "maaktoe", type: "button", "aria-label": "Maak toe" }, ikoon("", KRUIS));
  const plek = el("div");
  const laag = el("dialog", { class: "ouers", "aria-labelledby": "ouerkop" }, el("header", {}, kop, toe), plek);
  plek.append(hek(() => {
    plek.replaceChildren(instellings(stories, verander));
    kop.focus();
  }));
  toe.addEventListener("click", () => laag.close());
  laag.addEventListener("click", (ev) => { if (ev.target === laag) laag.close(); }); // langs die hoekie
  laag.addEventListener("close", () => laag.remove());
  document.body.append(laag);
  laag.showModal();
  laag.querySelector("input").focus();
}
