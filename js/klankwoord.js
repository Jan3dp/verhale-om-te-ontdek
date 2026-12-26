// Klankwoorde in die storieteks: raak “doef-doef” en dit maak doef-doef. Ook die Klank-knoppie bo in die balk.
import { el } from "./gedeel.js";
import { gereed, klankAan, magVanself, speel, stelKlank, stil } from "./klank.js";

// Woord -> klank. ’n Verhaal of toneel kan dit met `sounds` in die JSON verander: by Japie is “doef” perde.
// ’n Woord wat nie hier is nie, bly gewone teks. “Klik” (die gewere by Japie se muur) is met opset nie hier nie.
const WOORDE = {
  doef: "hart", klop: "klop", moe: "moe", woeeee: "wind", sjoe: "sjoe", plof: "brander", plas: "plas", fwieeee: "ketel",
  boem: "boem", krrraak: "kraak", stamp: "stamp", boems: "boems", poef: "poef", paf: "paf", uche: "uche", pfff: "pfff",
  krap: "krap", wapper: "fladder", ritsel: "ritsel", woesj: "woesj", zap: "zap", kletter: "hoef", tjoef: "tjoef",
};

/** “Poef! Paf! Uche, uche!” word [[poef, 1], [paf, 1], [uche, 1], [uche, 1]]; “doef-doef” word [[hart, 2]]. */
export function ontleed(teks, eie = {}) {
  const ry = [];
  for (const w of teks.toLowerCase().split(/[^\p{L}-]+/u).filter(Boolean)) {
    const dele = w.split("-").filter(Boolean);
    const naam = eie[dele[0]] ?? WOORDE[dele[0]];
    if (!naam) return null;
    ry.push([naam, dele.length]);
  }
  return ry.length ? ry : null;
}

export function klankwoord(teks, eie) {
  const ry = ontleed(teks, eie);
  const e = el("em", { class: "klank", text: teks });
  if (!ry || !gereed(ry)) return e;
  e.classList.add("hoorbaar");
  e.setAttribute("role", "button");
  e.tabIndex = 0;
  const maak = () => {
    if (!klankAan()) return;
    speel(ry, { lyn: "woord" });
    e.classList.remove("klink");
    void e.offsetWidth;
    e.classList.add("klink");
  };
  e.addEventListener("click", maak);
  e.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    maak();
  });
  return e;
}

/** Klank wat een keer sag begin as die prent op die skerm kom: Japie se perde, Louis se hart. */
export function vanself(raam, { sound, times = 1, loud = 0.7 }) {
  const lyn = `vanself-${sound}`;
  let klaar = false;
  new IntersectionObserver((r) => {
    const { intersectionRatio } = r.at(-1);
    if (!klaar && intersectionRatio >= 0.6 && magVanself()) {
      klaar = true;
      speel(Array.from({ length: times }, () => [sound]), { lyn, krag: loud });
    } else if (intersectionRatio < 0.2) stil(lyn);
  }, { threshold: [0, 0.2, 0.6] }).observe(raam);
  return () => { klaar = true; stil(lyn); }; // die kind raak self: dan neem daardie klank oor
}

export function klankskakel() {
  const b = el("button", { class: "balkknop", id: "klank", type: "button", "aria-label": "Klank" });
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9.500v5h3.500L12 19V5L7 9.500z"/><path class="golf-aan" d="M15.500 9a4 4 0 0 1 0 6M18 6a8.500 8.500 0 0 1 0 12"/><path class="golf-af" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
  const wys = () => {
    b.setAttribute("aria-pressed", String(klankAan()));
    document.documentElement.dataset.klank = klankAan() ? "aan" : "af";
  };
  b.addEventListener("click", () => {
    stelKlank(!klankAan());
    if (klankAan()) speel([["vind"]]);
  });
  addEventListener("klankverander", wys);
  wys();
  b.hidden = true; // verhaal.js wys dit as die verhaal klanke het
  document.querySelector(".balkregs").append(b);
}
