// Verdeel ’n toneel in kort stukkies, en pas opnames daarby volgens die woorde wat gelees is.
// ’n Opname hoort by sy woorde, nie by ’n nommer nie. Verander een sin, bly al die ander stukkies se opnames geldig.
const MIN = 12; // korter paragrawe word by die volgende een gevoeg, sodat dit natuurlik lees

/** Net die gesproke woorde: sterretjies, leestekens, hoofletters en leë reëls tel nie as ’n verandering nie. */
export const woorde = (teks) => (teks.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");
const tel = (teks) => woorde(teks).split(" ").length;

/** FNV-1a oor 64 bis: ’n kort naam vir hierdie woorde. */
export function vinger(teks) {
  let h = 0xcbf29ce484222325n;
  for (const g of new TextEncoder().encode(woorde(teks))) h = BigInt.asUintN(64, (h ^ BigInt(g)) * 0x100000001b3n);
  return h.toString(16).padStart(16, "0");
}

export function groepeer(paragrawe) {
  const uit = [];
  let nou = [];
  for (const p of paragrawe) {
    nou.push(p);
    if (tel(nou.join(" ")) >= MIN) { uit.push(nou); nou = []; }
  }
  if (nou.length) uit.length ? uit.at(-1).push(...nou) : uit.push(nou);
  return uit.map((g) => g.join("\n\n"));
}

/**
 * Die stukkies van een toneel. `opnames` is wat reeds vir die toneel gelees is: [{ sleutel, teks }].
 * Wat al gelees is, bly presies so ’n stukkie; net die res word nuut verdeel.
 */
export function verdeel(narration, opnames) {
  const p = narration.split(/\n\s*\n/).filter((x) => woorde(x));
  const gelees = new Map(opnames.map((o) => [woorde(o.teks), o]));
  const uit = [];
  let los = [];
  const maakLos = () => { for (const teks of groepeer(los)) uit.push({ teks }); los = []; };
  for (let i = 0; i < p.length;) {
    let j = p.length;
    while (j > i && !gelees.has(woorde(p.slice(i, j).join(" ")))) j--;
    if (j > i) {
      maakLos();
      const teks = p.slice(i, j).join("\n\n");
      uit.push({ teks, opname: gelees.get(woorde(teks)) });
      i = j;
    } else los.push(p[i++]);
  }
  maakLos();
  return uit;
}
