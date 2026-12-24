// Die reëls van “Groter as joune!”, sonder enige skerm. ’n Bord is ’n ry vakkies: 0 = leeg, 1..6 = wolk, -1 = bergpiek.
// Die kind is die wind: een vee waai al die wolke in een rigting. Twee eenderse wolke teen mekaar word een groter wolk.
export const VLAKKE = {
  maklik: { n: 4, berge: [] },
  medium: { n: 4, berge: [5] },
  moeilik: { n: 3, berge: [] },
};
export const DOEL = 6; // honderd olifante
export const RIGTINGS = { links: [0, -1], regs: [0, 1], op: [-1, 0], af: [1, 0] };

/** Waai een keer. Gee die nuwe bord en wat met elke wolk gebeur het, of null as niks kan skuif nie. */
export function waai(bord, n, rigting) {
  const [dr, dk] = RIGTINGS[rigting], nuut = bord.map((w) => (w < 0 ? w : 0)), pas = new Set(), skuiwe = [];
  const orde = [...bord.keys()].sort((a, b) => (dr + dk > 0 ? b - a : a - b)); // die voorste wolk skuif eerste
  for (const van of orde) {
    const w = bord[van];
    if (w <= 0) continue;
    let r = Math.floor(van / n), k = van % n, saam = false;
    for (;;) {
      const r2 = r + dr, k2 = k + dk, na = r2 * n + k2;
      if (r2 < 0 || r2 >= n || k2 < 0 || k2 >= n) break;
      if (nuut[na] === 0) { r = r2; k = k2; continue; }
      if (nuut[na] === w && w < DOEL && !pas.has(na)) { r = r2; k = k2; saam = true; }
      break;
    }
    const na = r * n + k;
    nuut[na] = saam ? w + 1 : w;
    if (saam) pas.add(na);
    skuiwe.push({ van, na, saam });
  }
  return skuiwe.some((s) => s.van !== s.na) ? { bord: nuut, skuiwe, nuwes: [...pas] } : null;
}
export const kan = (bord, n) => Object.keys(RIGTINGS).some((r) => waai(bord, n, r));
export const leë = (bord) => [...bord.keys()].filter((i) => bord[i] === 0);
/** Die lug is vol: Van Hunks hoes en die kleinste wolke waai weg. Die drie grootstes bly altyd. */
export function hoes(bord) {
  const wolke = [...bord.keys()].filter((i) => bord[i] > 0).sort((a, b) => bord[b] - bord[a]);
  return wolke.slice(3);
}
