import { el, laai, adres, lees, wortel } from "./gedeel.js";
import * as aflaai from "./aflaai.js";
import { isApp, wysInstalleer } from "./installeer.js";

const lys = document.getElementById("kentekens");
wysInstalleer(document.getElementById("installeer"));
const NS = "http://www.w3.org/2000/svg";
function ikoon(klas, d) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("class", klas);
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d);
  s.append(p);
  return s;
}
const STER = "M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z";
const PYL = "M12 4v11M7 10.500l5 5 5-5M5 20h14";
const REG = "M5 12.500l4.500 4.500L19 7.500";

/** Die aflaai-ry onder ’n kenteken. Dit staan apart van die ster, wat sê die verhaal is klaar gedoen. */
async function aflaaiRy(s, li) {
  const ry = el("div", { class: "aflaai" });
  const sê = el("p", { class: "aflaaisê", role: "status" });
  li.append(ry, sê);
  const plan = (await aflaai.kryPlan()).stories[s.id];
  const wys = async () => {
    const t = await aflaai.toestand(s.id);
    if (t === "ja") {
      ry.replaceChildren(el("p", { class: "afgelaai" }, ikoon("lyn", REG), "Afgelaai: werk sonder internet"));
      return;
    }
    const grootte = aflaai.mb(aflaai.stel(plan).grepe);
    const knop = el("button", { class: "laaiaf", type: "button", "aria-label": `Laai ${s.title} af, ${grootte}` },
      ikoon("lyn", PYL), `${t === "oud" ? "Laai nuwe prente af" : "Laai af"} (${grootte})`);
    knop.addEventListener("click", async () => {
      const balk = el("progress", { max: 1, value: 0, "aria-label": `Laai ${s.title} af` });
      ry.replaceChildren(balk);
      sê.textContent = "Besig om af te laai …";
      try {
        await aflaai.laaiAf(s.id, (v) => { balk.value = v; });
        sê.textContent = "";
      } catch (fout) {
        console.warn(fout);
        sê.textContent = fout.name === "QuotaExceededError"
          ? "Daar is nie genoeg plek op hierdie toestel nie."
          : "Die aflaai het gestop. Druk weer, dan gaan dit aan waar dit was.";
      }
      await wys();
      opruim?.();
    });
    ry.replaceChildren(knop);
  };
  await wys();
  return wys;
}

let opruim = null;
/** ’n Lysie vir grootmense om afgelaaide verhale weer uit te vee. */
function maakOpruim(stories, wysers) {
  const houer = el("details", { class: "grootmense", hidden: true });
  document.querySelector("main").append(houer);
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
  if (aflaai.kan) {
    // Aflaai is ’n ekstra: as dit nie wil werk nie, werk die verhale steeds.
    try {
      const wysers = new Map();
      for (const s of stories) wysers.set(s.id, await aflaaiRy(s, items.get(s.id)));
      opruim = maakOpruim(stories, wysers);
      await opruim();
      await aflaai.houBy(isApp);
      if (isApp) await navigator.storage?.persist?.(); // vra die foon om aflaaie nie self uit te vee nie
    } catch (fout) {
      console.warn("Aflaai werk nie nou nie:", fout);
    }
  }
} catch (fout) {
  console.error(fout);
  lys.replaceWith(el("p", { class: "nota", role: "alert", text: "Die verhale wil nie nou oopmaak nie. Probeer asseblief weer." }));
}
