// Watter woorde in ’n storie se JSON kan ’n mens proeflees, en hoe lyk ’n verandering? Geen skerm hier nie.
import { woorde } from "../opneem/blokke.js";

// Velde wat nie op die webwerf staan nie, of nie woorde is nie.
const TEGNIES = new Set(["id", "asset_id", "behind_id", "kind", "effect", "tone", "interaction", "fact_ids", "sound", "sounds", "audio_file", "original",
  "arrive", "living", "view", "figure", "people", "cows", "calf", "wall", "cover", "without", "cloak", "paper", "pairs", "also", "card"]);
const WENK = {
  hint: "Wenk by die prent", optional_text: "As ’n kind die prent raak", alt: "Beskrywing van die prent, vir iemand wat nie kan sien nie",
  label: "Op ’n knoppie of by ’n prent", reply: "Antwoord", ask: "Vraag", safety: "Onder die speletjie",
};
const isId = (v) => /^[a-z0-9_./-]*$/.test(v); // “koei-bont”, “klop”, leë teks

/** Elke string onder `o` wat ’n leser kan sien, met sy pad: [{ plek, was, wenk }]. */
export function strings(o, plek, uit = []) {
  for (const [k, v] of Object.entries(o)) {
    if (TEGNIES.has(k)) continue;
    const p = `${plek}/${k}`;
    if (typeof v === "string") { if (!isId(v)) uit.push({ plek: p, was: v, wenk: WENK[k] }); }
    else if (v && typeof v === "object") strings(v, p, uit);
  }
  return uit;
}

/** Verdeel ’n storie in dele om te lees. Tonele word by hul id genoem, sodat ’n nuwe toneel niks laat skuif nie. */
export function dele(d) {
  const prente = new Map(d.assets.map((a) => [a.id, a.files?.[0]?.file]));
  const kies = (o, plek, veld) => (o[veld] ? [{ plek: `${plek}/${veld}`, was: o[veld] }] : []);
  const uit = d.scenes.map((t) => {
    const plek = `/scenes/${t.id}`;
    const { title, screen_text, narration, ...res } = t;
    return {
      id: t.id, titel: title, prent: `../beelde/${d.story_id}/${prente.get(t.asset_id)}`, opgeneem: !!t.audio_file,
      opskrif: kies(t, plek, "title"), kort: kies(t, plek, "screen_text"),
      storie: narration.split(/\n\s*\n/).map((was) => ({ plek: `${plek}/narration`, was, storie: true })),
      klein: strings(res, plek),
    };
  });
  const een = (k) => (d[k] ? strings({ [k]: d[k] }, "") : []);
  uit.push({
    id: "grootmense", titel: "Titel en grootmense se deel", prent: null, opgeneem: false,
    opskrif: kies(d, "", "title"), kort: kies(d, "", "subtitle"), storie: [...een("caregiver_note"), ...een("caregiver_info")],
    klein: [...een("badge_alt"), ...een("order_game"), ...een("wonder")],
  });
  return uit;
}
export const stukke = (deel) => [...deel.opskrif, ...deel.kort, ...deel.storie, ...deel.klein];

/** ’n Foon tik ' en ". Maak dit soos die res van die stories: ’n, “ en ”. */
export function netjies(teks) {
  return teks.normalize("NFC").replace(/\r/g, "")
    .replace(/(^|[.!?…]”? |\n|“)(?:['‘’]?N|n) (\p{L})/gu, (_, voor, l) => `${voor}’n ${l.toUpperCase()}`) // die foon maak self “N storm” aan die begin van ’n sin
    .replace(/(^|[^\p{L}\p{N}])['‘](?=n(?![\p{L}\p{N}]))/gu, "$1’")
    .replace(/(^|[\s(“‘—–*])n(?= \p{L})/gu, "$1’n") // “kom n storm”
    .replace(/(^|[\s(“—–])'/g, "$1‘").replace(/'/g, "’")
    .replace(/(^|[\s(‘—–*])"/g, "$1“").replace(/"/g, "”")
    .replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n\n").trim();
}

/** Woord vir woord: [["", gelyk], ["-", uit], ["+", in], …] */
export function verskil(was, nou) {
  const a = was.match(/\S+\s*|\s+/g) ?? [], b = nou.match(/\S+\s*|\s+/g) ?? [];
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const uit = [];
  const sit = (s, t) => { if (uit.at(-1)?.[0] === s) uit.at(-1)[1] += t; else uit.push([s, t]); };
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { sit("", a[i++]); j++; }
    else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) sit("-", a[i++]);
    else sit("+", b[j++]);
  }
  return uit;
}

/** Moet hierdie stukkie weer opgeneem word? Leestekens en sterretjies tel nie. */
export const woordeVerander = (r) => r.nou !== undefined && woorde(r.was) !== woorde(r.nou);

/** Die lêer wat gestuur word: bo vir mense, onder vir gereedskap/teks_in.py. `lys` is [{ deel, r }]. */
export function briefie(s, lys, gelees) {
  const uit = [`${s.titel}: proefgelees`, `Gelees: ${gelees} van ${s.dele.length} dele. Veranderinge en notas: ${lys.length}.`, ""];
  lys.forEach(({ deel, r }, n) => {
    uit.push(`${n + 1}. ${deel}`, `Dit was: ${r.was}`);
    if (r.nou !== undefined) uit.push(`Nou: ${r.nou || "(uitgehaal)"}`);
    if (r.nota) uit.push(`Nota: ${r.nota}`);
    uit.push("");
  });
  const veranderinge = lys.map(({ r }) => ({ plek: r.plek, was: r.was, nou: r.nou, nota: r.nota || undefined }));
  return `\ufeff${uit.join("\n")}\n----- Moenie hieronder iets verander nie -----\n${JSON.stringify({ weergawe: 1, storie: s.id, gelees, dele: s.dele.length, veranderinge })}\n`;
}
