import { el, laai, adres, lees, wortel } from "./gedeel.js";

const lys = document.getElementById("kentekens");
try {
  const { stories } = await laai("inhoud/verhale.json");
  for (const s of stories) {
    const klaar = lees(`ontdek:${s.id}`) === "ja";
    lys.append(
      el("li", {},
        el("a", { class: klaar ? "kenteken ontdek" : "kenteken", href: adres(s.route) },
          el("img", { src: wortel + s.badge, alt: s.badge_alt, width: 440, height: 440 }),
          el("span", { class: "naam", text: s.title }),
          el("span", { class: "onder", text: s.subtitle }),
          klaar ? el("span", { class: "status", text: "Ontdek" }) : null)));
  }
} catch (fout) {
  console.error(fout);
  lys.replaceWith(el("p", { class: "nota", role: "alert", text: "Die verhale wil nie nou oopmaak nie. Probeer asseblief weer." }));
}
