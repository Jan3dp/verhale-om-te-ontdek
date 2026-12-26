// Ikoonknoppies vir al die speletjies: ’n ronde knoppie met ’n prentjie en geen woorde nie.
// Die woord uit die JSON word die knoppie se naam vir ’n skermleser, en wys as ’n muis daaroor hou.
import { el } from "./gedeel.js";

const VORMS = { // in ’n raam van 24 by 24, met lyne
  oor: "M19.500 12a7.500 7.500 0 1 1-2.300-5.400M20 3.500v4.700h-4.700",
  terug: "M9 5L4 10l5 5M4 10h10a6 5 0 0 1 0 10h-3",
  help: "M9 17.500h6M10 21h4M8.500 14.500a6.300 6.300 0 1 1 7 0c-.6.5-.8 1.200-.8 3h-5.400c0-1.800-.2-2.500-.8-3z",
  vlak: "M4 20v-5M4 20h16M10 20V11M15 20V7M20 20V3",
  wag: "M8.500 5v14M15.500 5v14",
  gaan: "M8 5l11 7-11 7z",
  nuut: "M2.500 19.500L9 8l4 6.500 2.500-4 6 9zM18.500 2.500v5M16 5h5",
  volgende: "M4 12h15M13 5l7 7-7 7",
  links: "M20 12H5M11 5l-7 7 7 7",
  regs: "M4 12h15M13 5l7 7-7 7",
  wiel: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M12 3v7M12 14v7M3 12h7M14 12h7",
  klaar: "M4.500 12.500l5 5L20 7",
  // langs die kruisie: wat word getel
  hart: "M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 6.500a4.700 4.700 0 0 1 9 2.200c0 3.300-2 6.800-9 11.800z",
  krag: "M13 2.500L5 13.500h6l-1 8 8-11h-6z",
  storm: "M7 15a4 4 0 0 1 .3-8A5.500 5.500 0 0 1 17.700 8 3.600 3.600 0 0 1 17.500 15M13 11.500l-3 4.500h4l-3 5",
  wolk: "M7 18a4.500 4.500 0 0 1 .3-9A5.500 5.500 0 0 1 17.700 10 4 4 0 0 1 17.500 18z",
  skuif: "M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4",
};
const STER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700L12 17.600l-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/></svg>';
const SLAK = '<svg class="slak" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 20.500h20c3.500 0 4.500-2.500 4.500-5.500V9M27.500 9l-2.500-4M27.500 9l2.500-4M21 20a8 8 0 1 0-13.500 0M14.500 20a4 4 0 1 1 3.800-4.500"/></svg>';

export const teken = (naam) => `<svg class="ikoon i-${naam}" viewBox="0 0 24 24" aria-hidden="true"><path d="${VORMS[naam]}"/></svg>`;

/** Hoe moeilik: een, twee of drie sterre. 0 is ’n slak: eie tyd. */
export function sterre(n) {
  const e = el("span", { class: "sterre", "aria-hidden": "true" });
  e.innerHTML = n ? STER.repeat(n) : SLAK;
  return e;
}

/** Gee ’n knoppie wat reeds bestaan ’n ikoon (of net sterre) en ’n naam. */
export function stelIkoon(b, naam, woord, n = 0) {
  b.innerHTML = naam ? teken(naam) : "";
  if (n) b.append(sterre(n));
  b.setAttribute("aria-label", woord);
  b.title = woord;
  return b;
}

/** ’n Nuwe ikoonknoppie. klas "groot" is die een groot knoppie wat ná ’n speletjie wys. n: sterre agter die ikoon. */
export function ikoonknop(naam, woord, doen, klas = "", n = 0) {
  const b = stelIkoon(el("button", { class: `ikoonknop ${klas}`.trim(), type: "button" }), naam, woord, n);
  if (doen) b.addEventListener("click", doen);
  return b;
}
