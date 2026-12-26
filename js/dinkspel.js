// Dinkspeletjies: ’n eie blok ná ’n toneel (`think` in die JSON). Alles is opsioneel. ’n Kind kan verloor (js/verloor.js) en dan dadelik weer probeer.
// Woorde staan in die JSON. In die storie staan net ’n kaart; die speletjie maak oor die hele skerm oop (js/volspel.js) en word eers dan gebou.
import { el } from "./gedeel.js";
import { brandpad } from "./brandpad.js";
import { stil } from "./klank.js";
import { kraalmuur } from "./kraalmuur.js";
import { padoop } from "./padoop.js";
import { soldate } from "./soldate.js";
import { speurtrein } from "./speurtrein.js";
import { volspel } from "./volspel.js";
import * as voorlees from "./voorlees.js";
import { wolkspel } from "./wolkspel.js";

const SPELE = { brandpad: [brandpad, 640 / 830], wolke: [wolkspel, 900 / 1120], kraalmuur: [kraalmuur, 1], padoop: [padoop, 400 / 562], soldate: [soldate, 9 / 13], speurtrein: [speurtrein, 9 / 13] };
const LUISTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';

/** prent: die toneel se prent, vir die kaart in die storie. woorde: ander knoppiewoorde vir js/volspel.js. */
export function dinkspel(d, adres, prent, woorde = {}) {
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
  const bouNou = () => {
    try {
      bou({ W: d.words, raam, plek, adres, sê: (t) => { if (taal.textContent !== t) taal.textContent = t; } });
      return true;
    } catch (fout) { // ’n ou aflaai met nuwe kode: laat die speletjie weg, die storie gaan aan
      console.warn(`${id} kan nie oopmaak nie:`, fout);
      setTimeout(() => blok.remove(), 200);
      return false;
    }
  };
  const blok = el("section", { id, class: `toneel dinkspel ${id}`, "aria-labelledby": `${id}-kop` }, volspel({
    inhoud: [raam, el("div", { class: "teks" }, el("div", { class: "opdrag" }, taal, hoor), plek, d.safety ? el("p", { class: "veiligheid", text: d.safety }) : null)],
    prent: el("img", { src: prent, alt: "", width: 1024, height: 1024, loading: "lazy", decoding: "async" }),
    woorde: { ...woorde, title: d.title, text: d.text ?? "" },
    etiket: d.label,
    opskrif: `${id}-kop`,
    eers: bouNou,
    stop: () => { voorlees.stop(); stil(); },
  }));
  return blok;
}
