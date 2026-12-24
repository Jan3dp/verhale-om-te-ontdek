// Voorlees: eers ’n eie opname, anders net ’n Afrikaanse stem wat op die toestel self is.
// Is geeneen beskikbaar nie, verskyn daar geen Luister-knoppie nie.
let huidige = null;

/** Lees iets nou voor? klank.js speel dan sagter. */
export const besig = () => Boolean(huidige);

export function stop() {
  huidige?.();
  huidige = null;
}

function afrikaanseStem() {
  const stemme = window.speechSynthesis?.getVoices() ?? [];
  return stemme.find((s) => /^af([-_]|$)/i.test(s.lang) && s.localService) ?? null;
}

/** Roep terug sodra ’n plaaslike Afrikaanse stem bestaan. */
export function wagVirStem(terug) {
  if (!window.speechSynthesis) return;
  let klaar = false;
  const kyk = () => {
    if (!klaar && afrikaanseStem()) {
      klaar = true;
      terug();
    }
  };
  kyk();
  speechSynthesis.addEventListener?.("voiceschanged", kyk);
}

export function begin({ teks, klank }, klaar) {
  stop();
  dispatchEvent(new Event("voorleesbegin")); // maak ander klanke stil
  let gestop = false;
  const einde = () => {
    if (gestop) return;
    gestop = true;
    huidige = null;
    klaar();
  };
  if (klank) {
    const a = new Audio(klank);
    a.addEventListener("ended", einde);
    a.addEventListener("error", einde);
    a.play().catch(einde);
    huidige = () => { a.pause(); einde(); };
    return;
  }
  const u = new SpeechSynthesisUtterance(teks);
  u.voice = afrikaanseStem();
  u.lang = u.voice?.lang ?? "af-ZA";
  u.rate = 0.85;
  u.addEventListener("end", einde);
  u.addEventListener("error", einde);
  huidige = () => { speechSynthesis.cancel(); einde(); };
  speechSynthesis.speak(u);
}

addEventListener("pagehide", stop);
