// QR-kodes vir grootmense om te druk. gereedskap/maak_qr.py teken die prente uit verhale.json.
import { el, laai, adres, wortel } from "./gedeel.js";

const plek = document.getElementById("qr");
const { app_title, domain, stories } = await laai("inhoud/verhale.json");
const werf = domain.replace(/\/$/, "");
for (const s of [{ id: "tuisblad", title: app_title, route: "/" }, ...stories]) {
  plek.append(el("section", { class: "qrkaart" },
    el("h2", { text: s.title }),
    el("img", { src: `${wortel}qr/${s.id}.svg`, alt: `QR-kode vir ${s.title}`, width: 260, height: 260 }),
    el("p", { class: "qradres", text: werf + s.route }),
    el("a", { class: "groot lig", href: s.route === "/" ? `${wortel}index.html` : adres(s.route), text: "Maak oop" })));
}
