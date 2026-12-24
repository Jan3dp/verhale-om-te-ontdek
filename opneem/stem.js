// Een MP3 vir ’n hele storie. Chrome op Android deel nie ’n ZIP nie, maar wel ’n MP3.
// Die stukkies se MP3’s staan net so agter mekaar. Voor hulle staan ’n gewone ID3v2.3-merk met die titel en ’n
// TXXX-raam “stem”: JSON wat vir elke stukkie sê watter woorde gelees is, hoeveel grepe dit is en wat sy CRC is.
// gereedskap/stem_in.py sny dit weer presies uitmekaar.

const TABEL = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function crc(grepe) {
  let c = ~0;
  for (const g of grepe) c = TABEL[(c ^ g) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}

/** Een teksraam in UTF-16 met BOM. */
function raam(id, ...tekste) {
  const kode = tekste.map((t) => `\ufeff${t}`).join("\0");
  const uit = new Uint8Array(11 + kode.length * 2);
  const d = new DataView(uit.buffer);
  for (let i = 0; i < 4; i++) uit[i] = id.charCodeAt(i);
  d.setUint32(4, 1 + kode.length * 2);
  uit[10] = 1;
  for (let i = 0; i < kode.length; i++) d.setUint16(11 + i * 2, kode.charCodeAt(i), true);
  return uit;
}

/** stukke: [{ storie, toneel, tyd, teks, data: Uint8Array }] → Blob */
export function stem(titel, stukke) {
  const opnames = stukke.map(({ data, storie, toneel, tyd, teks }) => ({ storie, toneel, tyd, teks, grepe: data.length, crc: crc(data) }));
  const rame = [raam("TIT2", titel), raam("TXXX", "stem", JSON.stringify({ weergawe: 1, opnames }))];
  const n = rame.reduce((s, r) => s + r.length, 0);
  const kop = new Uint8Array([73, 68, 51, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127]);
  return new Blob([kop, ...rame, ...stukke.map((x) => x.data)], { type: "audio/mpeg" });
}
