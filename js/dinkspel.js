// Dinkspeletjies: ’n eie blok ná ’n toneel (`think` in die JSON). Alles is opsioneel, sonder tyd, punte of straf.
// Woorde staan in die JSON. Die speletjie self word eers gebou as die kind naby kom, sodat sy prente nie vroeg laai nie.
import { el } from "./gedeel.js";
import { brandpad } from "./brandpad.js";
import { kraalmuur } from "./kraalmuur.js";
import { padoop } from "./padoop.js";
import * as voorlees from "./voorlees.js";
import { wolkspel } from "./wolkspel.js";

const SPELE = { brandpad: [brandpad, 640 / 830], wolke: [wolkspel, 900 / 1120], kraalmuur: [kraalmuur, 1], padoop: [padoop, 400 / 562] };
const LUISTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';

export function dinkspel(d, adres) {
  const [bou, v] = SPELE[d.kind] ?? [];
  if (!bou) return null;
  const id = `dink-${d.kind}`;
  const raam = el("div", { class: "raam hoog" });
  raam.style.aspectRatio = String(v);
  raam.style.setProperty("--v", String(v));
  raam.addEventListener("dragstart", (ev) => ev.preventDefault());
  const taal = el("p", { class: "speltaal", role: "status", text: d.words.start });
  const hoor = el("button", { class: "hoor", type: "button", hidden: true, "aria-label": "Luister wat om te doen" });
  hoor.innerHTML = LUISTER;
  hoor.addEventListener("click", () => voorlees.begin({ teks: taal.textContent }, () => {}));
  voorlees.wagVirStem(() => { hoor.hidden = false; });
  const plek = el("div", { class: "dinkplek" });
  const blok = el("section", { id, class: `toneel dinkspel ${id}`, "aria-labelledby": `${id}-kop` },
    el("div", { class: "teks dinkkop" }, el("p", { class: "etiket", text: d.label }), el("h2", { id: `${id}-kop`, text: d.title })),
    raam,
    el("div", { class: "teks" }, el("div", { class: "opdrag" }, taal, hoor), plek, d.safety ? el("p", { class: "veiligheid", text: d.safety }) : null));
  new IntersectionObserver((r, kyk) => {
    if (!r.some((x) => x.isIntersecting)) return;
    kyk.disconnect();
    try {
      bou({ W: d.words, raam, plek, adres, sê: (t) => { if (taal.textContent !== t) taal.textContent = t; } });
    } catch (fout) { // ’n ou aflaai met nuwe kode: laat die speletjie weg, die storie gaan aan
      console.warn(`${id} kan nie oopmaak nie:`, fout);
      blok.remove();
    }
  }, { rootMargin: "100% 0px" }).observe(blok);
  return blok;
}
