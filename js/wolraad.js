// Wolraad: ’n lantern vir die stil strand. Geen speletjie nie: een lantern, geen telling en geen einde nie.
const beweeg = () => document.documentElement.dataset.beweging !== "af";
const klem = (v, laag, hoog) => Math.min(hoog, Math.max(laag, v));
// Net op die droë sand: hoe verder regs, hoe laer lê die waterlyn in die prent. Alles in persentasie.
const opSand = (x, y) => {
  const kx = klem(x, 8, 73);
  return { x: kx, y: klem(y, 52 + 0.26 * kx, 80) };
};

export function lantern({ lantern: d }, adres) {
  const e = document.createElement("div");
  e.className = "effek lanternlig";
  e.setAttribute("aria-hidden", "true");
  const b = document.createElement("img");
  b.src = adres(d.asset_id);
  b.alt = "";
  b.draggable = false;
  const [skemer, grond, gloed] = ["skemer", "grond", "gloed"].map((k) => Object.assign(document.createElement("div"), { className: k }));
  const houer = document.createElement("div");
  houer.className = "lantern";
  houer.append(grond, b, gloed);
  e.append(skemer, houer);
  let wag = 0;
  const sit = ({ x, y }) => {
    e.style.setProperty("--x", `${x}%`);
    e.style.setProperty("--y", `${y}%`);
    houer.style.width = `${5.5 + ((y - 54) / 26) * 5}%`; // verder weg lyk kleiner
    e.classList.add("aan");
  };
  e.raakEffek = (ev) => {
    const r = e.getBoundingClientRect();
    const plek = !ev || ev.detail === 0 ? opSand(...d.place) // sleutelbord
      : opSand(((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
    clearTimeout(wag);
    if (!e.classList.contains("aan") || !beweeg()) sit(plek);
    else { // tel dieselfde lantern op en sit dit sag op die nuwe plek neer
      e.classList.remove("aan");
      wag = setTimeout(sit, 700, plek);
    }
    return d.text;
  };
  return e;
}
