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

export function el(naam, eienskappe = {}, ...kinders) {
  const e = document.createElement(naam);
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
  return r.json();
}

/** Maak van "/verhale/x/" ’n relatiewe adres, sodat die werf ook in ’n subgids werk. */
export const adres = (roete) => wortel + roete.replace(/^\//, "");
