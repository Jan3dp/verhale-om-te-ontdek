// Werker: maak MP3 uit die opname, sodat dit op elke foon en op die webwerf speel.
importScripts("lame.js");

onmessage = ({ data: { nr, golf, tempo } }) => {
  try {
    let piek = 0;
    for (const v of golf) piek = Math.max(piek, Math.abs(v));
    const maal = piek > 0.001 ? Math.min(0.89 / piek, 8) : 1;
    const heel = new Int16Array(golf.length);
    for (let i = 0; i < golf.length; i++) heel[i] = Math.max(-1, Math.min(1, golf[i] * maal)) * 32767;
    const k = new lamejs.Mp3Encoder(1, tempo, 96);
    const dele = [];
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
