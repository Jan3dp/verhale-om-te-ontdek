// Klein, vaste effekte bo-oor die prente. Die groot beweging self is in lewend.js.
const EFFEKTE = {
  lig: () => {
    const d = document.createElement("div");
    d.className = "effek warmlig";
    return d;
  },
};

export const effek = (naam) => (EFFEKTE[naam] ? EFFEKTE[naam]() : null);
