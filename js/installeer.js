// “Sit op jou foon”: help ’n grootmens om die werf as ’n app op die tuisskerm te sit.
// Android en rekenaars kan self vra (beforeinstallprompt). Op iPhone en iPad moet dit met die hand.
import { el, wortel } from "./gedeel.js";

export const isApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// ’n iPad gee voor dit is ’n Mac, maar ’n Mac het nie ’n raakskerm nie.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const android = /Android/.test(navigator.userAgent);

let vraag = null;
let wys = () => {};
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); // geen balk wat ’n kind steur nie; die knoppie doen dit
  vraag = e;
  wys();
});

const stap = (...dele) => el("li", {}, ...dele);
const knopnaam = (t) => el("b", { lang: "en", text: t });

function appleStappe() {
  return [
    el("ol", {},
      stap("Raak aan die Deel-knoppie ", knopnaam("Share"), ": ’n blokkie met ’n pyl na bo. Sien jy dit nie, raak eers aan die kieslys-knoppie langs die webadres."),
      stap("Rol af en kies ", knopnaam("Add to Home Screen"), "."),
      stap("As jy ", knopnaam("Open as Web App"), " sien, los dit aan. Raak dan aan ", knopnaam("Add"), ".")),
    el("p", {}, el("b", { text: "Doen dit voor jy verhale aflaai. " }),
      "Op ’n iPhone of iPad begin die app skoon. Sterre en afgelaaide verhale in die blaaier kom nie saam nie, maar hulle bly in die blaaier."),
    el("p", { text: "Werk dit nie? Maak hierdie blad in Safari oop en probeer weer." }),
  ];
}

const androidStappe = () => [
  el("ol", {},
    stap("Raak aan die blaaier se kieslys, gewoonlik drie kolletjies of strepies."),
    stap("Kies ", knopnaam("Add to Home screen"), " of ", knopnaam("Install app"), ".")),
  el("p", { text: "Werk dit nie? Maak hierdie blad in Chrome oop en probeer weer." }),
];

/** Vul die houer, maar net waar die werf geïnstalleer kan word en dit nog nie die app is nie. */
export function wysInstalleer(houer) {
  if (isApp) return;
  const knop = el("button", { class: "laaiaf", type: "button", "aria-expanded": "false", "aria-controls": "installeerhulp" },
    el("img", { class: "appikoon", src: `${wortel}ikoon/ikoon-96.png`, alt: "", width: 32, height: 32 }), "Sit die app op jou toestel");
  const hulp = el("div", { class: "nota installeerhulp", id: "installeerhulp", hidden: true });
  const boodskap = el("p", { class: "aflaaisê", role: "status" });
  houer.className = "installeer";
  houer.append(knop, hulp, boodskap);

  wys = () => { houer.hidden = !(apple || android || vraag); };
  wys();

  knop.addEventListener("click", async () => {
    if (vraag) {
      const v = vraag;
      vraag = null; // ’n vraag kan net een keer gebruik word
      await v.prompt();
      await v.userChoice;
      wys();
      return;
    }
    hulp.hidden = !hulp.hidden;
    knop.setAttribute("aria-expanded", String(!hulp.hidden));
    if (!hulp.hidden) hulp.replaceChildren(el("p", {}, el("b", { text: "Vir grootmense" })), ...(apple ? appleStappe() : androidStappe()));
  });
  addEventListener("appinstalled", () => {
    vraag = null;
    knop.hidden = hulp.hidden = true;
    houer.hidden = false;
    boodskap.textContent = "Klaar! Soek die lantern tussen jou toestel se apps.";
  });
}
