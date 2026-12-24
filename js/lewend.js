// Laat ’n stil prent leef met lig alleen: vonke op die see, ligbane oor gras en wolke, vuur wat flikker, wind wat waai.
// Die prent self word nooit geskuif, gebuig of gerek nie. Hierdie doek lê bo-oor en maak plekke net ligter of donkerder.
// Sonder WebGL, of met Beweging af, wys net die gewone prent.
const html = document.documentElement;
const SOORTE = { see: 0, gras: 1, vuur: 2, niks: 3 };

const PUNT = `attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const KLEUR = `precision highp float;
varying vec2 u;
uniform sampler2D prent, masker;
uniform float tw, ts, tv, krag, horison, soort, wind;
float dop(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ruis(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dop(i), dop(i + vec2(1, 0)), f.x), mix(dop(i + vec2(0, 1)), dop(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 m = texture2D(masker, u).rg;
  vec3 k = texture2D(prent, u).rgb;
  float lum = dot(k, vec3(0.3, 0.59, 0.11));
  float meer = 0.0;     // hoeveel ligter (+) of donkerder (-) die verf hier word
  vec3 by = vec3(0.0);  // lig wat bykom
  // Lug: sagte lig en skaduwee dryf verby, en waar “wind” aan is, waai daar met ’n vlaag dun windstrepe.
  float wolk = 0.65 * ruis(vec2(u.x * 2.6 - ts * 0.06, u.y * 5.0)) + 0.35 * ruis(vec2(u.x * 5.6 - ts * 0.1, u.y * 11.0 + 7.0)) - 0.5;
  meer += m.g * wolk * (0.24 + 0.14 * krag);
  float ry0 = u.y + 0.014 * sin(u.x * 8.0 - tv * 1.6) + 0.006 * sin(u.x * 19.0 + tv);
  float streep = ruis(vec2(u.x * 3.4 - tv * 2.6, ry0 * 60.0)) * ruis(vec2(u.x * 2.3 - tv * 1.7, ry0 * 13.0 + 9.0));
  by += vec3(0.86, 0.9, 0.95) * m.g * wind * min(krag, 1.0) * smoothstep(0.3, 0.85, streep) * 0.24;
  if (soort < 0.5) { // see: vonke, klein by die horison en groter naby
    float d = max(0.0, (u.y - horison) / (1.0 - horison));
    float ry = log(d + 0.07) * 19.0, kol = u.x * 24.0 / (d + 0.3);
    float g = ruis(vec2(kol + tw * 0.55, ry * 2.6 - tw * 0.5)) * ruis(vec2(kol * 0.7 - tw * 0.4 + 40.0, ry * 3.1 + tw * 0.45));
    by += vec3(0.92, 0.97, 1.0) * m.r * smoothstep(0.4, 0.8, g) * (0.1 + 0.42 * lum) * (1.0 + 0.8 * krag);
    meer += m.r * (ruis(vec2(u.x * 3.0 + tw * 0.1, ry * 1.1 - tw * 0.3)) - 0.5) * (0.2 + 0.12 * krag);
  } else if (soort < 1.5) { // gras: ’n breë baan lig loop saam met die wind
    float baan = ruis(vec2(u.x * 3.2 - u.y * 1.5 - ts * 0.4, u.y * 6.0 + ts * 0.05));
    meer += m.r * (smoothstep(0.35, 0.85, baan) - 0.35) * (0.3 + 0.35 * krag);
  } else if (soort < 2.5) { // vuur: flikker
    meer += m.r * ((ruis(vec2(u.x * 16.0, u.y * 12.0 + tv * 4.0)) - 0.45) * 0.6 + (ruis(vec2(tv * 5.0, 3.0)) - 0.5) * 0.25);
  }
  gl_FragColor = vec4(by + k * max(meer, 0.0), clamp(-meer, 0.0, 1.0));
}`;

function program(gl) {
  const p = gl.createProgram();
  for (const [soort, bron] of [[gl.VERTEX_SHADER, PUNT], [gl.FRAGMENT_SHADER, KLEUR]]) {
    const s = gl.createShader(soort);
    gl.shaderSource(s, bron);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "p");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("WebGL-program het nie gelaai nie");
  gl.useProgram(p);
  return p;
}

function tekstuur(gl, eenheid, beeld) {
  gl.activeTexture(gl.TEXTURE0 + eenheid);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, beeld);
}

// Begin die lig bo-oor img. Gee ’n funksie terug wat dit weer netjies stop.
function begin(img, masker, w, toestand) {
  const c = document.createElement("canvas");
  c.className = "lewend";
  c.setAttribute("aria-hidden", "true");
  c.width = c.height = Math.min(1024, Math.round(img.clientWidth * Math.min(devicePixelRatio || 1, 2)));
  const gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) throw new Error("geen WebGL nie");
  const p = program(gl);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  tekstuur(gl, 0, img);
  tekstuur(gl, 1, masker);
  gl.viewport(0, 0, c.width, c.height);
  const u = (n) => gl.getUniformLocation(p, n);
  gl.uniform1i(u("prent"), 0);
  gl.uniform1i(u("masker"), 1);
  gl.uniform1f(u("horison"), w.horizon ?? 0.5);
  gl.uniform1f(u("soort"), SOORTE[w.ground ?? "see"]);
  gl.uniform1f(u("wind"), w.wind ? 1 : 0);
  const L = Object.fromEntries(["tw", "ts", "tv", "krag"].map((n) => [n, u(n)]));

  let laas = 0, raf = 0;
  const pas = w.pace ?? 1;
  const teken = (nou) => {
    raf = requestAnimationFrame(teken);
    if (nou - laas < 30) return; // omtrent 30 beelde per sekonde is genoeg
    const dt = laas ? Math.min(0.1, (nou - laas) / 1000) : 0;
    laas = nou;
    const s = toestand;
    s.krag += (Math.max(s.stoot > nou ? 1 : 0, s.basis) - s.krag) * Math.min(1, dt * 2.2);
    s.tv += dt;
    s.tw += dt * pas * (1 + 0.7 * s.krag);
    s.ts += dt * pas * (1 + 4 * s.krag);
    for (const n of ["tw", "ts", "tv", "krag"]) gl.uniform1f(L[n], s[n]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.classList.add("wys");
  };
  img.after(c);
  raf = requestAnimationFrame(teken);
  return () => {
    cancelAnimationFrame(raf);
    c.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

// Wag tot ’n prent regtig gelaai is. Tonele se prente kry hul adres eers as hulle naby kom.
const gelaai = (b) => (b.naturalWidth ? b.decode().catch(() => {}) : new Promise((ja, nee) => {
  b.addEventListener("load", () => ja(b.decode().catch(() => {})), { once: true });
  b.addEventListener("error", () => nee(new Error("prent het nie gelaai nie")), { once: true });
}));

// Koppel lewende lig aan ’n raam. Net prente op die skerm loop, en die Beweging-knoppie stop alles.
export function leef(raam, img, w, maskeradres) {
  const toestand = { tw: Math.random() * 20, ts: Math.random() * 20, tv: 0, krag: 0, stoot: 0, basis: 0 };
  let sigbaar = false, stop = null, besig = false, stukkend = false, masker = null;
  const wil = () => sigbaar && html.dataset.beweging === "aan" && !stukkend;
  const opdateer = async () => {
    if (!wil()) { stop?.(); stop = null; return; }
    if (stop || besig) return;
    besig = true;
    try {
      if (!masker) { masker = new Image(); masker.src = maskeradres; }
      await Promise.all([gelaai(img), gelaai(masker)]);
      if (wil()) stop = begin(img, masker, w, toestand);
    } catch (fout) {
      stukkend = true;
      console.warn("Hierdie prent bly stil:", fout.message);
    }
    besig = false;
  };
  new IntersectionObserver((r) => { sigbaar = r.at(-1).isIntersecting; opdateer(); }, { rootMargin: "80px" }).observe(raam);
  new MutationObserver(opdateer).observe(html, { attributes: true, attributeFilter: ["data-beweging"] });
  // ’n Windvlaag of ’n aanraking: die lig en wind is ’n rukkie sterker.
  const vlaag = () => { toestand.stoot = performance.now() + 2600; };
  vlaag.basis = (krag) => { toestand.basis = krag; }; // hoe wild die see aanhoudend is
  return vlaag;
}
