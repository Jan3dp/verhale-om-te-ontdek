// Klein klanke wat die blaaier self maak; geen klanklêers nie. Hulle speel net ná ’n aanraking en altyd sag.
import { lees, stoor } from "./gedeel.js";

let ac = null;
export const klankAan = () => lees("klank") !== "af";
export function stelKlank(aan) {
  stoor("klank", aan ? "aan" : "af");
  if (!aan) { ac?.close(); ac = null; } // maak ook klanke stil wat nog wag
  dispatchEvent(new Event("klankverander"));
}
function begin() {
  if (!klankAan()) return null;
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  } catch { return null; }
}
function toon(f, wag, duur, sterk, tipe = "sine", na = f) {
  const a = begin();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + wag;
  o.type = tipe;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(na, t + duur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(sterk, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + duur + 0.05);
}
function ruis(wag, duur, sterk, frekwensie) {
  const a = begin();
  if (!a) return;
  const l = Math.floor(a.sampleRate * duur), b = a.createBuffer(1, l, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < l; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / l);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b;
  f.type = "lowpass";
  f.frequency.value = frekwensie;
  g.gain.value = sterk;
  s.connect(f).connect(g).connect(a.destination);
  s.start(a.currentTime + wag);
}
export const klank = {
  klik: () => toon(320, 0, 0.07, 0.07, "triangle", 210),
  gloep: () => toon(170, 0, 0.22, 0.12, "sine", 330),
  helder: () => [392, 494, 587].forEach((f, i) => toon(f, i * 0.13, 0.5, 0.07, "triangle")),
  skrop: () => ruis(0, 0.16, 0.2, 2600),
  woesj: (wag = 0) => ruis(wag, 0.8, 0.22, 520),
  doef: (sterk = 1, wag = 0) => { toon(130, wag, 0.16, 0.3 * sterk, "sine", 62); toon(150, wag + 0.24, 0.13, 0.22 * sterk, "sine", 75); },
  zap: () => toon(160, 0, 0.35, 0.05, "sawtooth", 60),
  krr: (wag = 0) => ruis(wag, 0.3, 0.1, 1800),
};
