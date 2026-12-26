// Die Speletjies-tab op die tuisblad. Watter speletjies hier staan, en of hulle toe bly tot die storie klaar is, staan in inhoud/speelblad.json.
// Alle woorde en prente kom uit die storie se eie JSON, so ’n speletjie lyk hier presies soos in die storie.
import { adres, el, ikoon, laai, wortel } from "./gedeel.js";
import { dinkspel } from "./dinkspel.js";
import { hartspel } from "./hart.js";
import { laai as laaiKlanke, klankAan, stil } from "./klank.js";
import { volspel } from "./volspel.js";
import * as voorlees from "./voorlees.js";

const SLOT = "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6zM12 14.500v2.500";
const WOORDE = { back: "Terug na speletjies" };
const kaartprent = (src) => el("img", { src, alt: "", width: 1024, height: 1024, loading: "lazy", decoding: "async" });

/** Een stap uit ’n toneel met stappe, soos Chris se bloedpad, as ’n speletjie op sy eie. */
function stapspel(toneel, stap, gids, prent, etiket) {
  const laag = el("div", { class: "laag" });
  const raam = el("div", { class: "raam" }, laag);
  // Die eerste deel is die stapnommers; een stap het dit nie nodig nie.
  const [, ...dele] = hartspel({ ...toneel, game: { ...toneel.game, steps: [stap] } }, raam, gids);
  return el("section", { class: "toneel" }, volspel({
    inhoud: [raam, el("div", { class: "teks" }, ...dele)],
    prent: kaartprent(prent),
    woorde: { ...WOORDE, title: stap.title, text: stap.call },
    etiket,
    stop: () => { voorlees.stop(); stil(); },
  }));
}

function slotkaart(prent, titel, storie) {
  return el("div", { class: "spelkaart slot" }, kaartprent(prent),
    el("div", { class: "kaartsê" }, ikoon("slotjie", SLOT), el("p", { class: "etiket", text: storie.title }),
      el("p", { class: "kaartkop", text: titel }), el("p", { text: "Lees eers die storie klaar. Dan gaan die speletjie oop." })));
}

async function maakKaart(g, storie, oop) {
  const d = await laai(`inhoud/${g.story}.json`);
  const bates = new Map(d.assets.map((a) => [a.id, a]));
  const gids = (naam) => `${wortel}beelde/${g.story}/${bates.get(naam).files.at(-1).file}`;
  const toneel = d.scenes.find((t) => t.id === g.scene);
  const stap = g.step && toneel.game.steps.find((s) => s.kind === g.step);
  const prent = gids((stap ? toneel.game.full?.card : toneel.think.card) ?? toneel.asset_id);
  if (!oop) return slotkaart(prent, (stap || toneel.think).title, storie);
  const kaart = stap ? stapspel(toneel, stap, gids, prent, storie.title)
    : dinkspel({ ...toneel.think, label: storie.title }, gids, prent, WOORDE);
  kaart.querySelector(".beginspel").addEventListener("click", () => { if (klankAan()) laaiKlanke(d.recordings ?? []); }, { once: true });
  return kaart;
}

/** Vul die lys. isOop(g) sê of die kind hierdie speletjie al mag speel. */
export async function bouSpeelblad(lys, games, stories, isOop) {
  const items = await Promise.all(games.map(async (g) => {
    const storie = stories.find((s) => s.id === g.story);
    if (!storie) return null;
    const oop = isOop(g);
    const lees = oop ? "Lees weer die storie" : "Lees die storie";
    let kaart;
    try {
      kaart = await maakKaart(g, storie, oop);
    } catch (fout) { // sonder internet, of ’n ou aflaai: die ander speletjies werk steeds
      console.warn(`Speletjie by ${g.story} wys nie:`, fout);
      kaart = el("p", { class: "nota", text: `Die speletjie by ${storie.title} wil nie nou oopmaak nie. Probeer weer as daar internet is.` });
    }
    return el("li", {}, kaart, el("a", { class: "nastorie", href: adres(storie.route), "aria-label": `${lees}: ${storie.title}`, text: lees }));
  }));
  lys.replaceChildren(...items.filter(Boolean));
}
