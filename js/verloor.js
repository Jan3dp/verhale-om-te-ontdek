// Verloor en weer probeer: een gedeelde meter en een skerm vir al die speletjies wat ’n kind kan verloor.
// Reëls: verloor sê nooit dat ’n mens in die storie seerkry nie, en “Probeer weer” begin dadelik met dieselfde een.
import { el } from "./gedeel.js";
import { ikoonknop, teken } from "./ikone.js";

const WEER = "Probeer weer";

/** Hoeveel kanse of krag nog oor is. Dit staan bo in die volskermlaag, langs die kruisie; anders in `plek`.
 *  ikoon: wat getel word (js/ikone.js). label, vir skermlesers: “Kanse oor: {}”. Tot vyf wys as kolletjies, meer as ’n balk met ’n getal. */
export function meter({ raam, plek, label = "Oor: {}", ikoon = "hart" }) {
  const e = el("div", { class: "meter", role: "img" });
  const wat = el("span", { class: "wat" });
  wat.innerHTML = teken(ikoon);
  let vol = 1;
  const sit = () => {
    const kop = raam.closest("dialog")?.querySelector("header");
    if (kop) { if (e.parentElement !== kop) kop.lastElementChild.before(e); } else if (!e.isConnected) plek.prepend(e);
  };
  return {
    begin(n) { vol = n; if (!n) e.remove(); this.stel(n); },
    stel(n) {
      if (!vol) return; // hierdie vlak het niks om te tel nie
      sit();
      const nou = Math.max(0, n);
      e.setAttribute("aria-label", label.replace("{}", nou));
      e.classList.toggle("min", nou <= Math.max(1, Math.floor(vol / 4)));
      if (vol <= 5) return e.replaceChildren(wat, ...Array.from({ length: vol }, (_, i) => el("i", { class: i < nou ? "" : "op" })));
      const balk = el("span", { class: "balkie" }, el("b", {}));
      balk.firstChild.style.width = `${(nou / vol) * 100}%`;
      e.replaceChildren(wat, balk, el("span", { text: String(nou) }));
    },
    weg() { e.remove(); },
  };
}

/** Die speletjie is verloor. teks: wat gebeur het. weer(): begin dieselfde een oor. Gee ’n funksie terug wat die skerm wegvat. */
export function verloor({ raam, teks = "Dis verby. Probeer nog ’n keer!", knop = WEER, weer }) {
  raam.querySelector(".verloor")?.remove();
  const b = ikoonknop("oor", knop, null, "groot");
  const skerm = el("div", { class: "verloor" }, el("p", { class: "kaartkop", role: "alert", text: teks }), b);
  const van = performance.now();
  for (const s of ["pointerdown", "pointermove", "pointerup", "click", "keydown"]) skerm.addEventListener(s, (ev) => ev.stopPropagation()); // die bord onder vat niks
  b.addEventListener("click", () => {
    if (performance.now() - van < 500) return; // ’n vinger wat nog besig was om te speel
    skerm.remove();
    weer();
  });
  raam.append(skerm);
  raam.scrollIntoView({ block: "nearest", behavior: "auto" });
  b.focus({ preventScroll: true });
  return () => skerm.remove();
}
