// Werker: maak MP3 uit die opname, sodat dit op elke foon en op die webwerf speel.
importScripts("lame.js");

const grepe = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255);
/** Een ID3v2.3-teksraam (UTF-16). Die merk gaan saam in die lêer, al verander WhatsApp die lêernaam. */
function raam(id, ...tekste) {
  const lyf = [1];
  tekste.forEach((t, i) => {
    if (i) lyf.push(0, 0);
    lyf.push(255, 254);
    for (let k = 0; k < t.length; k++) lyf.push(t.charCodeAt(k) & 255, t.charCodeAt(k) >> 8);
  });
  return [...id].map((c) => c.charCodeAt(0)).concat(grepe(lyf.length), 0, 0, lyf);
}
function id3({ titel, sleutel }) {
  const rame = [...raam("TIT2", titel), ...raam("TXXX", "toneel", sleutel)];
  const n = rame.length;
  return new Uint8Array([73, 68, 51, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127, ...rame]);
}

onmessage = ({ data: { nr, golf, tempo, merk } }) => {
  try {
    let piek = 0;
    for (const v of golf) piek = Math.max(piek, Math.abs(v));
    const maal = piek > 0.001 ? Math.min(0.89 / piek, 8) : 1;
    const heel = new Int16Array(golf.length);
    for (let i = 0; i < golf.length; i++) heel[i] = Math.max(-1, Math.min(1, golf[i] * maal)) * 32767;
    const k = new lamejs.Mp3Encoder(1, tempo, 96);
    const dele = [id3(merk)];
    for (let i = 0; i < heel.length; i += 1152) {
      const d = k.encodeBuffer(heel.subarray(i, i + 1152));
      if (d.length) dele.push(new Uint8Array(d));
    }
    const einde = k.flush();
    if (einde.length) dele.push(new Uint8Array(einde));
    const uit = new Uint8Array(dele.reduce((s, d) => s + d.length, 0));
    let op = 0;
    for (const d of dele) { uit.set(d, op); op += d.length; }
    postMessage({ nr, mp3: uit.buffer }, [uit.buffer]);
  } catch (fout) {
    postMessage({ nr, fout: String(fout) });
  }
};
