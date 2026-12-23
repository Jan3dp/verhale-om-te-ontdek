// QR-konfigurasieplekhouer: wys die presiese adres wat die QR-kode moet dra.
import { el, laai, adres } from "./gedeel.js";

const plek = document.getElementById("qr");
const { domain, stories } = await laai("inhoud/verhale.json");
for (const s of stories) {
  plek.append(
    el("h2", { text: s.title }),
    el("p", { class: "nota" },
      el("strong", { text: "Nog nie drukgereed nie. " }),
      domain
        ? `Die QR-kode moet hierdie adres dra: ${domain.replace(/\/$/, "")}${s.route}`
        : `Die domein ontbreek nog. Die QR-kode moet die volledige domein plus hierdie roete dra: ${s.route}`),
    el("p", {}, el("a", { class: "groot lig", href: adres(s.route), text: "Toets die roete" })));
}
