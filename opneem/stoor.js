// Opnames lê in IndexedDB op die foon self. Niks word vanself êrens heen gestuur nie.
// opnames: sleutel “storie/toneel#vinger” → { teks, goed, nuut, opsy? }; teks is presies wat gelees is (sien blokke.js).
//          Inskrywings bly staan as die storie se teks verander. Die eerste weergawe se sleutels het geen # nie.
//            (’n poging: { id, data of mp3, tipe, sekondes, gestuur?, onklaar? })
// stukke:  [sessie, nommer] → elke sekonde se klank terwyl daar opgeneem word, vir as die foon skielik afgaan
let db;

const belofte = (v) => new Promise((ja, nee) => {
  v.onsuccess = () => ja(v.result);
  v.onerror = () => nee(v.error);
});

export async function maakOop() {
  const v = indexedDB.open("verhale-opneem", 1);
  v.onupgradeneeded = () => {
    v.result.createObjectStore("opnames");
    v.result.createObjectStore("stukke");
  };
  db = await belofte(v);
  navigator.storage?.persist?.().catch(() => {});
}

/** Doen iets in een transaksie en wag tot dit regtig op die foon geskryf is. */
function doen(stoor, werk) {
  return new Promise((ja, nee) => {
    const t = db.transaction(stoor, "readwrite", { durability: "strict" });
    let uit;
    t.oncomplete = () => ja(uit);
    t.onerror = t.onabort = () => nee(t.error);
    werk(t.objectStore(stoor), (v) => { uit = v; });
  });
}

export const kry = async (sleutel) => (await belofte(db.transaction("opnames").objectStore("opnames").get(sleutel))) ?? {};

/** Lees, verander en skryf een toneel se inskrywing sonder dat iets tussenin kan kom. */
export const verander = (sleutel, fn) => doen("opnames", (s, gee) => {
  s.get(sleutel).onsuccess = (e) => {
    const nuut = fn(e.target.result ?? {});
    s.put(nuut, sleutel);
    gee(nuut);
  };
});

/** ’n Kort oorsig van alles, sonder om die klank self in die geheue te hou. */
export function oorsig() {
  return new Promise((ja, nee) => {
    const uit = new Map();
    const v = db.transaction("opnames").objectStore("opnames").openCursor();
    v.onerror = () => nee(v.error);
    v.onsuccess = () => {
      const c = v.result;
      if (!c) return ja(uit);
      const { teks, goed, nuut, opsy } = c.value;
      if (goed || nuut) uit.set(c.key, { sleutel: c.key, teks, opsy, klaar: Boolean(goed), gestuur: Boolean(goed?.gestuur) });
      c.continue();
    };
  });
}

export const stukIn = (sessie, n, stuk) => doen("stukke", (s) => s.put(stuk, [sessie, n]));
export const stukkeUit = (sessie) => doen("stukke", (s) => s.delete(IDBKeyRange.bound([sessie], [sessie, Infinity])));

/** Wat oorgebly het van ’n opname wat nooit klaar geword het nie. */
export async function verlore() {
  const s = db.transaction("stukke").objectStore("stukke");
  const [sleutels, stukke] = await Promise.all([belofte(s.getAllKeys()), belofte(s.getAll())]);
  const groepe = new Map();
  sleutels.forEach(([sessie], i) => groepe.set(sessie, [...(groepe.get(sessie) ?? []), stukke[i]]));
  return groepe;
}
