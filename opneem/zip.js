// ’n Klein ZIP-skrywer. MP3 is reeds saamgepers, so alles word net so ingesit (metode 0).
const TABEL = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc(grepe) {
  let c = ~0;
  for (const g of grepe) c = TABEL[(c ^ g) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
function kop(teken, velde) {
  const uit = new DataView(new ArrayBuffer(4 + velde.reduce((s, [n]) => s + n, 0)));
  uit.setUint32(0, teken, true);
  let op = 4;
  for (const [n, v] of velde) {
    if (n === 2) uit.setUint16(op, v, true);
    else uit.setUint32(op, v, true);
    op += n;
  }
  return new Uint8Array(uit.buffer);
}

/** lêers: [{ naam, data: Uint8Array }] → Blob */
export function zip(lêers, nou = new Date()) {
  const tyd = (nou.getHours() << 11) | (nou.getMinutes() << 5) | (nou.getSeconds() >> 1);
  const dag = ((nou.getFullYear() - 1980) << 9) | ((nou.getMonth() + 1) << 5) | nou.getDate();
  const dele = [], register = [];
  let op = 0;
  for (const { naam, data } of lêers) {
    const n = new TextEncoder().encode(naam);
    const gemeen = [[2, 20], [2, 0x0800], [2, 0], [2, tyd], [2, dag], [4, crc(data)], [4, data.length], [4, data.length], [2, n.length], [2, 0]];
    const plaaslik = kop(0x04034b50, gemeen);
    register.push(kop(0x02014b50, [[2, 20], ...gemeen, [2, 0], [2, 0], [2, 0], [4, 0], [4, op]]), n);
    dele.push(plaaslik, n, data);
    op += plaaslik.length + n.length + data.length;
  }
  const grootte = register.reduce((s, r) => s + r.length, 0);
  const einde = kop(0x06054b50, [[2, 0], [2, 0], [2, lêers.length], [2, lêers.length], [4, grootte], [4, op], [2, 0]]);
  return new Blob([...dele, ...register, einde], { type: "application/zip" });
}
