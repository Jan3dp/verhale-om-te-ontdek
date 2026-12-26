import { el, ikoon, laai, adres, lees, STER, stoor, wortel } from "./gedeel.js";
import * as aflaai from "./aflaai.js";
import { isApp, wysInstalleer } from "./installeer.js";

const lys = document.getElementById("kentekens");
wysInstalleer(document.getElementById("installeer"));
const PYL = "M12 4v11M7 10.500l5 5 5-5M5 20h14";
const AFGELAAI = "M6 10.500l4.500 4.500L18.500 5M5 20h14";
const WEER = "M19 12a7 7 0 1 1-2.200-5.100M19.500 3.500v4.500H15";

/** Die aflaai-merkie op ’n kenteken: ’n pyl met die grootte, dan hoe ver dit is, dan ’n regmerk. Dit staan buite die skakel,
 *  so ’n tik daarop maak nie die storie oop nie. Die ster, wat sê die verhaal is klaar gedoen, sit aan die ander kant. */
async function aflaaiMerk(s, li) {
  const merk = el("div", { class: "aflaai" });
  const sê = el("p", { class: "aflaaisê", role: "status" });
  li.append(merk, sê);
  const plan = (await aflaai.kryPlan()).stories[s.id];
  const wys = async () => {
    const t = await aflaai.toestand(s.id);
    if (t === "ja") {
      merk.replaceChildren(el("span", { class: "afgelaai", role: "img", "aria-label": "Afgelaai. Werk sonder internet.", title: "Werk sonder internet" }, ikoon("lyn", AFGELAAI)));
      return;
    }
    const grootte = aflaai.mb(t === "oud" ? await aflaai.kort(s.id) : aflaai.stel(plan).grepe);
    const doen = t === "oud" ? "Kry die nuwe goed vir" : "Laai af:";
    const knop = el("button", { class: "aflaaiknop", type: "button", "aria-label": `${doen} ${s.title}, ${grootte}` },
      el("span", {}, ikoon("lyn", t === "oud" ? WEER : PYL), grootte));
    knop.addEventListener("click", async () => {
      const ver = el("span", { class: "besig", role: "progressbar", "aria-label": `Laai ${s.title} af`, "aria-valuemin": 0, "aria-valuemax": 100 });
      const vul = (v) => {
        const p = Math.round(v * 100);
        ver.textContent = `${p}%`;
        ver.setAttribute("aria-valuenow", p);
        ver.style.setProperty("--ver", `${p}%`);
      };
      vul(0);
      merk.replaceChildren(ver);
      sê.textContent = "";
      try {
        await aflaai.laaiAf(s.id, vul);
      } catch (fout) {
        console.warn(fout);
        sê.textContent = fout.name === "QuotaExceededError"
          ? "Daar is nie genoeg plek op hierdie toestel nie."
          : "Die aflaai het gestop. Druk weer, dan gaan dit aan waar dit was.";
      }
      await wys();
      opruim?.();
    });
    merk.replaceChildren(knop);
  };
  await wys();
  return wys;
}

/** Kom die kind nou net van ’n klaar verhaal af, wys watter kenteken die ster gekry het. */
function nuweSter(items) {
  let id = null;
  try {
    id = sessionStorage.getItem("verhale-ontdek:nuwe-ster");
    sessionStorage.removeItem("verhale-ontdek:nuwe-ster");
  } catch { return; }
  const kenteken = items.get(id)?.querySelector(".kenteken.ontdek");
  if (!kenteken) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    kenteken.scrollIntoView({ block: "center", behavior: "instant" });
    if (lees("beweging") === "af" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    kenteken.querySelector(".ster").animate([{ transform: "scale(0)" }, { transform: "scale(1.35)", offset: .6 }, { transform: "scale(.92)", offset: .8 }, { transform: "none" }], { duration: 900, delay: 350, easing: "ease-out", fill: "backwards" });
  }));
}

let opruim = null;
/** ’n Lysie vir grootmense om afgelaaide verhale weer uit te vee. */
function maakOpruim(stories, wysers) {
  const houer = el("details", { class: "grootmense", hidden: true });
  lys.parentElement.append(houer);
  return async () => {
    const af = [];
    for (const s of stories) if ((await aflaai.toestand(s.id)) !== "nee") af.push(s);
    houer.hidden = !af.length;
    houer.replaceChildren(
      el("summary", { text: "Vir grootmense: afgelaaide verhale" }),
      el("p", { text: "Afgelaaide verhale lê net op hierdie toestel. As die toestel min plek het, kan dit hulle self uitvee. Dan kan jy hulle weer aflaai." }),
      ...af.map((s) => {
        const b = el("button", { class: "veeuit", type: "button", text: `Vee ${s.title} se aflaai uit` });
        b.addEventListener("click", async () => {
          await aflaai.veeUit(s.id);
          await wysers.get(s.id)();
          await opruim();
        });
        return b;
      }));
  };
}

/** Die twee tabs. Die tuisblad maak altyd by Stories oop; net #speletjies (terug van ’n storie af) begin by Speletjies.
 *  Die speletjies se kode laai eers as die kind daardie tab kies. */
async function maakTabs(stories) {
  const tabs = ["stories", "speletjies"].map((naam) => ({ naam, knop: document.getElementById(`tab-${naam}`), blad: document.getElementById(naam) }));
  if (tabs.some((t) => !t.knop || !t.blad)) return; // ’n ou bladsy uit die kas
  const ry = tabs[0].knop.parentElement, houer = document.getElementById("speelblad");
  let blad;
  try {
    blad = await laai("inhoud/speelblad.json");
  } catch (fout) {
    console.warn("Geen speletjies-tab nie:", fout);
    ry.hidden = true;
    return;
  }
  const isOop = (g) => !blad.lock || lees(`ontdek:${g.story}`) === "ja";
  const oop = blad.games.filter(isOop).map((g) => `${g.story}/${g.scene}`);
  const gesien = (lees("speelblad:gesien") ?? "").split(",");
  const spelTab = tabs[1].knop;
  spelTab.replaceChildren("Speletjies", ...(oop.some((g) => !gesien.includes(g)) ? [el("span", { class: "nuut", text: "Nuut" })] : []));

  let gebou = false;
  const kies = async (naam) => {
    for (const t of tabs) {
      const hier = t.naam === naam;
      t.knop.setAttribute("aria-selected", String(hier));
      t.knop.tabIndex = hier ? 0 : -1;
      t.blad.hidden = !hier;
    }
    if (naam !== "speletjies") return;
    stoor("speelblad:gesien", oop.join());
    spelTab.querySelector(".nuut")?.remove();
    if (gebou) return;
    gebou = true;
    document.documentElement.dataset.beweging = lees("beweging") ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? "af" : "aan");
    try {
      const { bouSpeelblad } = await import("./speelblad.js");
      await bouSpeelblad(houer, blad.games, stories, isOop);
    } catch (fout) {
      console.error(fout);
      gebou = false;
      houer.replaceChildren(el("li", { class: "nota", role: "alert", text: "Die speletjies wil nie nou oopmaak nie. Probeer asseblief weer." }));
    }
  };
  const kiesSelf = (naam) => {
    // So bring die terugknoppie uit ’n storie die kind weer by hierdie tab.
    history.replaceState(history.state, "", naam === "speletjies" ? "#speletjies" : location.pathname + location.search);
    kies(naam);
  };
  tabs.forEach((t, i) => {
    t.knop.onclick = () => kiesSelf(t.naam);
    t.knop.onkeydown = (ev) => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      const ander = tabs[1 - i];
      ander.knop.focus();
      kiesSelf(ander.naam);
    };
  });
  await kies(location.hash === "#speletjies" ? "speletjies" : "stories");
}
// Met die terugknoppie wys die blaaier soms die ou bladsy. Laai weer, anders kort die nuwe ster en speletjie.
addEventListener("pageshow", (ev) => { if (ev.persisted) location.reload(); });

try {
  const { stories } = await laai("inhoud/verhale.json");
  const items = new Map();
  let klaarTel = 0;
  for (const s of stories) {
    const klaar = lees(`ontdek:${s.id}`) === "ja";
    if (klaar) klaarTel += 1;
    const li = el("li", {},
      el("a", { class: klaar ? "kenteken ontdek" : "kenteken", href: adres(s.route) },
        el("span", { class: "medalje" },
          el("img", { src: wortel + s.badge, alt: s.badge_alt, width: 440, height: 440 }),
          klaar ? ikoon("ster", STER) : null),
        el("span", { class: "naam", text: s.title }),
        klaar ? el("span", { class: "status", text: "Klaar gedoen" }) : null,
        s.label ? el("span", { class: "etiket", text: s.label }) : null,
        el("span", { class: "onder", text: s.subtitle })));
    lys.append(li);
    items.set(s.id, li);
  }
  if (klaarTel) {
    lys.before(el("p", { class: "telling", text: klaarTel === stories.length
      ? `Jy het al ${stories.length} verhale klaar gedoen!`
      : `Jy het ${klaarTel} van die ${stories.length} verhale klaar gedoen.` }));
  }
  nuweSter(items);
  maakTabs(stories);
  if (aflaai.kan) {
    // Aflaai is ’n ekstra: as dit nie wil werk nie, werk die verhale steeds.
    try {
      const wysers = new Map();
      for (const s of stories) wysers.set(s.id, await aflaaiMerk(s, items.get(s.id)));
      opruim = maakOpruim(stories, wysers);
      await opruim();
      await aflaai.houBy(isApp);
      // Nuwe klanke en klein prentjies kom vanself by verhale wat reeds afgelaai is.
      for (const id of await aflaai.vulAan()) await wysers.get(id)();
      if (isApp) await navigator.storage?.persist?.(); // vra die foon om aflaaie nie self uit te vee nie
    } catch (fout) {
      console.warn("Aflaai werk nie nou nie:", fout);
    }
  }
} catch (fout) {
  console.error(fout);
  lys.replaceWith(el("p", { class: "nota", role: "alert", text: "Die verhale wil nie nou oopmaak nie. Probeer asseblief weer." }));
}
