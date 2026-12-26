// Een gedeelde raam vir ’n speletjie oor die hele skerm. In die storie staan net ’n kaart met ’n Begin-knoppie.
// Dit weet niks van stories nie: gee enige speletjie se elemente, ’n prent en die woorde, dan werk dit ook op ’n ander bladsy.
// Ons gebruik ’n laag oor die bladsy (<dialog>), nie die blaaier se eie volskerm nie: dié werk nie op ’n iPhone nie.
// ’n Speletjie sê hy is klaar met: element.dispatchEvent(new Event("spelklaar", { bubbles: true })).
import { el } from "./gedeel.js";
import { ikoonknop } from "./ikone.js";

const KRUIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SPEEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg>';
let tel = 0;

const WOORDE = { begin: "Speel", resume: "Speel", again: "Speel", back: "Terug na die storie", close: "Maak toe" };

/** woorde: { title, text } en, as dit anders moet wees, die ander in WOORDE. opskrif: die kaart kry ’n eie h2 met hierdie id.
 *  eers() bou die speletjie die eerste keer dat dit oopgaan; gee dit false terug, gaan die laag weer toe.
 *  stop() maak klanke en stemme stil as die speletjie toegaan. */
export function volspel({ kop = null, inhoud, prent, woorde, etiket = null, opskrif = null, eers = null, stop = () => {} }) {
  const W = { ...WOORDE, ...woorde };
  const id = `volspel-${tel += 1}`;
  const teken = el("span", { class: "teken" }), sê = el("span", { text: W.begin });
  teken.innerHTML = SPEEL;
  const begin = el("button", { class: "groot beginspel", type: "button", "aria-label": `${W.begin}: ${W.title}` }, teken, sê);
  const kaart = el("div", { class: "spelkaart" }, prent,
    el("div", { class: "kaartsê" }, etiket ? el("p", { class: "etiket", text: etiket }) : null,
      el(opskrif ? "h2" : "p", { class: "kaartkop", id: opskrif, text: W.title }), el("p", { text: W.text }), begin));
  const toe = el("button", { class: "maaktoe", type: "button", "aria-label": W.close });
  toe.innerHTML = KRUIS;
  const terug = ikoonknop("klaar", W.back, null, "groot terugstorie");
  terug.hidden = true;
  const laag = el("dialog", { class: "volspel", "aria-label": W.title },
    el("header", {}, kop ?? el("p", { class: "kaartkop", text: W.title }), toe),
    el("div", { class: "volplek" }, ...inhoud), terug);
  let plek = 0, inGeskiedenis = false;

  function maakOop() {
    plek = scrollY;
    history.scrollRestoration = "manual"; // anders spring die bladsy met die terugknoppie na ’n ou plek
    laag.showModal();
    document.documentElement.classList.add("speloop"); // die bladsy agter rol nie
    history.pushState({ spel: id }, "");
    inGeskiedenis = true;
    laag.querySelector(".volplek").scrollTop = 0;
    const bou = eers;
    eers = null;
    if (bou?.() === false) maakToe();
  }
  function maakToe() {
    if (!laag.open) return;
    laag.close();
    document.documentElement.classList.remove("speloop");
    scrollTo({ top: plek, behavior: "instant" });
    if (sê.textContent === W.begin) sê.textContent = W.resume;
    begin.focus({ preventScroll: true });
    stop();
    if (inGeskiedenis) { inGeskiedenis = false; history.back(); }
    setTimeout(() => { if (!laag.open) { scrollTo({ top: plek, behavior: "instant" }); history.scrollRestoration = "auto"; } }, 150);
  }
  begin.addEventListener("click", maakOop);
  toe.addEventListener("click", maakToe);
  terug.addEventListener("click", maakToe);
  laag.addEventListener("cancel", (ev) => { ev.preventDefault(); maakToe(); }); // Esc, of Android se terug
  addEventListener("popstate", () => { // die foon se terugknoppie maak net die speletjie toe
    if (!laag.open) return;
    inGeskiedenis = false;
    maakToe();
  });
  laag.addEventListener("spelklaar", () => {
    terug.hidden = false;
    sê.textContent = W.again;
    kaart.classList.add("klaar");
  });
  kaart.append(laag);
  return kaart;
}
