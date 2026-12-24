// Gedeelde hulpfunksies: veilige berging, elemente bou en data laai.
const VOORVOEGSEL = "verhale-ontdek:";
const net_vir_nou = new Map();

export function lees(sleutel) {
  try {
    const w = localStorage.getItem(VOORVOEGSEL + sleutel);
    if (w !== null) return w;
  } catch { /* berging is geblokkeer */ }
  return net_vir_nou.get(sleutel) ?? null;
}

/** Gee true as die waarde regtig gestoor is, false as dit net vir hierdie besoek geld. */
export function stoor(sleutel, waarde) {
  net_vir_nou.set(sleutel, waarde);
  try {
    localStorage.setItem(VOORVOEGSEL + sleutel, waarde);
    return localStorage.getItem(VOORVOEGSEL + sleutel) === waarde;
  } catch {
    return false;
  }
}

// Prente met loading="lazy" kry hul adres eers as hul raam omtrent een skerm ver is. Die blaaier se eie
// lui laai begin baie vroeër, veral op stadige internet, en mors dan data as ’n kind halfpad ophou.
const wagtend = new Map();
const gesien = new Set();
const uitkyk = new IntersectionObserver((r) => {
  for (const { isIntersecting, target } of r) {
    if (!isIntersecting) continue;
    uitkyk.unobserve(target);
    for (const begin of wagtend.get(target) ?? []) begin();
    wagtend.delete(target);
  }
}, { rootMargin: "100% 0px" });

function laaiNaby(img, bron) {
  const sleutel = bron.srcset ?? bron.src;
  const begin = () => {
    gesien.add(sleutel);
    for (const [k, v] of Object.entries(bron)) img.setAttribute(k, v);
  };
  if (gesien.has(sleutel)) return begin();
  queueMicrotask(() => { // teen hierdie tyd is die prent in die blad
    const teiken = img.closest(".raam") ?? img;
    if (!wagtend.has(teiken)) wagtend.set(teiken, []);
    wagtend.get(teiken).push(begin);
    uitkyk.observe(teiken);
  });
}

export function el(naam, eienskappe = {}, ...kinders) {
  const e = document.createElement(naam);
  if (naam === "img" && eienskappe.loading === "lazy") {
    const { loading, src, srcset, ...res } = eienskappe;
    laaiNaby(e, srcset ? { srcset, src } : { src });
    eienskappe = res;
  }
  for (const [k, v] of Object.entries(eienskappe)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kinders.filter((k) => k !== null && k !== undefined));
  return e;
}

export const wortel = document.body.dataset.wortel;

export async function laai(pad) {
  const r = await fetch(wortel + pad);
  if (!r.ok) throw new Error(`${pad}: ${r.status}`);
  // vaste spasies: “’n” bly by sy woord, en “…” begin nooit ’n reël nie
  return JSON.parse((await r.text()).replace(/’n /g, "’n\u00a0").replace(/ …/g, "\u00a0…"));
}

/** Maak van "/verhale/x/" ’n relatiewe adres, sodat die werf ook in ’n subgids werk. */
export const adres = (roete) => wortel + roete.replace(/^\//, "");

export const STER = "M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z";
export const REG = "M5 12.500l4.500 4.500L19 7.500";
export function ikoon(klas, d) {
  const NS = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("class", klas);
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d);
  s.append(p);
  return s;
}
