// Laai ’n verhaal af sodat dit sonder internet werk. Die kas self is die waarheid: as die foon dit
// uitgevee het, verdwyn die merkie ook. sw.js lees uit dieselfde kasse.
import { laai, wortel } from "./gedeel.js";

const VOOR = "verhale-ontdek:";
const SKIL = `${VOOR}skil:`;
const kasnaam = (id, weergawe) => `${VOOR}storie:${id}:${weergawe}`;
const vol = (pad) => new URL(wortel + pad, location.href).href;
const KLAAR = "klaar.json"; // word laaste geskryf, eers as alles daar is

export const kan = "serviceWorker" in navigator && "caches" in window;
let plan;
export const kryPlan = async () => (plan ??= await laai("inhoud/aflaai.json"));

/** Die stel wat by hierdie skerm pas: klein skerms kry kleiner prente en gebruik minder data. */
export const stel = (storie) => (Math.min(innerWidth, innerHeight, 612) * devicePixelRatio > 900 ? storie.groot : storie.klein);
export const mb = (grepe) => `${(Math.max(grepe, 1e5) / 1e6).toFixed(1).replace(".", ",")} MB`;

const registreer = () => navigator.serviceWorker.register(vol("sw.js"));

async function haal(kas, pad) {
  // Die kop sê vir sw.js om nie sy ou kopie te gee nie; no-cache hergebruik wat die blaaier reeds het.
  const r = await fetch(vol(pad), { cache: "no-cache", headers: { "X-Laai": "1" } });
  if (!r.ok) throw new Error(`${pad}: ${r.status}`);
  await kas.put(vol(pad), r);
}

/** Lêers uit ’n vorige aflaai wat nog presies dieselfde is: pad -> antwoord. So kos ’n nuwe weergawe min data. */
async function onveranderd(id, paaie) {
  const { stories, merke } = await kryPlan();
  const uit = new Map(), nou = kasnaam(id, stories[id].weergawe);
  for (const n of await caches.keys()) {
    if (!n.startsWith(kasnaam(id, "")) || n === nou) continue;
    const kas = await caches.open(n);
    for (const p of paaie) {
      if (uit.has(p) || !merke?.[p]) continue;
      const r = await kas.match(vol(p));
      if (!r) continue;
      const h = new Uint8Array(await crypto.subtle.digest("SHA-256", await r.clone().arrayBuffer()));
      if ([...h.slice(0, 5)].map((x) => x.toString(16).padStart(2, "0")).join("") === merke[p][0]) uit.set(p, r);
    }
  }
  return uit;
}
/** Hoeveel grepe nog moet kom om ’n ou aflaai by te bring. */
export async function kort(id) {
  const { stories, merke } = await kryPlan();
  const { prente } = stel(stories[id]), het = await onveranderd(id, prente);
  return prente.reduce((n, p) => n + (het.has(p) ? 0 : merke?.[p]?.[1] ?? 0), 0);
}

async function heel(naam) {
  if (!(await caches.has(naam))) return false;
  const kas = await caches.open(naam);
  const merk = await kas.match(vol(KLAAR));
  if (!merk) return false;
  const daar = new Set((await kas.keys()).map((q) => q.url));
  return (await merk.json()).every((p) => daar.has(vol(p)));
}

/** "ja" = alles is hier; "oud" = ’n vorige weergawe is hier; "nee" = nog nie afgelaai nie. */
export async function toestand(id) {
  const { stories } = await kryPlan();
  if (await heel(kasnaam(id, stories[id].weergawe))) return "ja";
  for (const n of await caches.keys()) if (n.startsWith(kasnaam(id, "")) && (await heel(n))) return "oud";
  return "nee";
}

async function skryfSkil() {
  const { skil } = await kryPlan();
  const naam = SKIL + skil.weergawe;
  if (await heel(naam)) return;
  const kas = await caches.open(naam);
  await Promise.all(skil.lêers.map((p) => haal(kas, p)));
  await kas.put(vol(KLAAR), new Response(JSON.stringify(skil.lêers)));
  for (const n of await caches.keys()) if (n.startsWith(SKIL) && n !== naam) await caches.delete(n);
}

/** Laai een verhaal af. ’n Onderbroke aflaai gaan later aan waar dit opgehou het. */
export async function laaiAf(id, vordering) {
  const { stories } = await kryPlan();
  const s = stories[id];
  await registreer();
  await skryfSkil();
  const naam = kasnaam(id, s.weergawe);
  const kas = await caches.open(naam);
  const alles = [...s.teks, ...stel(s).prente];
  const daar = new Set((await kas.keys()).map((q) => q.url));
  const kort = alles.filter((p) => !daar.has(vol(p)) || s.teks.includes(p));
  const het = await onveranderd(id, kort.filter((p) => !s.teks.includes(p)));
  let gedoen = alles.length - kort.length;
  vordering(gedoen / alles.length);
  const werk = async () => {
    for (let p = kort.shift(); p; p = kort.shift()) {
      if (het.has(p)) await kas.put(vol(p), het.get(p)); else await haal(kas, p);
      vordering(++gedoen / alles.length);
    }
  };
  await Promise.all([werk(), werk(), werk()]);
  await navigator.serviceWorker.ready;
  await kas.put(vol(KLAAR), new Response(JSON.stringify(alles)));
  for (const n of await caches.keys()) if (n.startsWith(kasnaam(id, "")) && n !== naam) await caches.delete(n);
}

export async function veeUit(id) {
  for (const n of await caches.keys()) if (n.startsWith(kasnaam(id, ""))) await caches.delete(n);
}

/** Hou die blaaie en teks van afgelaaide verhale by. Prente en klanke: sien vulAan().
    `app`: oopgemaak vanaf die tuisskerm. Dan moet die tuisblad ook sonder afgelaaide verhale vanlyn oopmaak. */
export async function houBy(app = false) {
  const { skil, stories } = await kryPlan();
  if (!app && !(await caches.keys()).some((n) => n.startsWith(`${VOOR}storie:`))) return;
  await registreer();
  if (await heel(SKIL + skil.weergawe)) return;
  for (const [id, s] of Object.entries(stories)) {
    const naam = kasnaam(id, s.weergawe);
    if (await heel(naam)) {
      const kas = await caches.open(naam);
      await Promise.all(s.teks.map((p) => haal(kas, p)));
    }
  }
  await skryfSkil();
}

const VANSELF = 3e6; // meer as dit vra eers, want dit kan iemand se data kos
/** Bring ou aflaaie vanself by as dit min data kos. Gee die verhale terug wat bygewerk is. */
export async function vulAan() {
  const klaar = [];
  if (!navigator.onLine || navigator.connection?.saveData) return klaar;
  for (const id of Object.keys((await kryPlan()).stories)) {
    if ((await toestand(id)) !== "oud" || (await kort(id)) > VANSELF) continue;
    try { await laaiAf(id, () => {}); klaar.push(id); } catch (fout) { console.warn("Kon nie bywerk nie:", id, fout); }
  }
  return klaar;
}
