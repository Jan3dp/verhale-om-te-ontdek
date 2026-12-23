// Laat ’n stil prent leef: golwe rol, wolke dryf, ’n skip wieg, ’n perd draai sy ore.
// Die prent self bly onveranderd; sonder WebGL, of met Beweging af, wys net die gewone prent.
const html = document.documentElement;
const N = 5;

const PUNT = `attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const KLEUR = `precision highp float;
varying vec2 u;
uniform sampler2D prent, masker;
uniform float tw, ts, tv, krag, horison, skip, vorm;
uniform vec2 vloei, spil;
uniform vec4 pa[${N}], pb[${N}];
vec2 draai(vec2 v, float h) { return vec2(v.x * cos(h) - v.y * sin(h), v.x * sin(h) + v.y * cos(h)); }
vec3 stroom(vec2 q, vec2 f, float t) {
  float a = fract(t), b = fract(t + 0.5);
  return mix(texture2D(prent, q - f * (a - 0.5)).rgb, texture2D(prent, q - f * (b - 0.5)).rgb, abs(1.0 - 2.0 * a));
}
void main() {
  vec3 m = texture2D(masker, u).rgb;
  vec2 q = u;
  for (int i = 0; i < ${N}; i++) {
    if (pa[i].z <= 0.0) continue;
    float w = 1.0 - smoothstep(0.55, 1.0, length((u - pa[i].xy) / pa[i].zw));
    vec2 v = u - pb[i].xy;
    w *= mix(1.0, m.b, vorm);
    // buig: naby die wortel amper niks, by die punt die meeste
    q += w * (draai(v, -pb[i].z * min(1.0, length(v) / pa[i].w)) - v);
    q.y += w * pb[i].w * sin(u.x * 70.0 + tv * 5.0) * smoothstep(0.0, 0.05, abs(v.x));
  }
  vec2 s = u - spil;
  q += m.b * (draai(s, -skip * 0.011) - s + vec2(0.0, 0.0035 * skip));
  float d = clamp((u.y - horison) / (1.0 - horison), 0.0, 1.0);
  float g = m.r * (0.0012 + 0.0062 * d) * (1.0 + 0.9 * krag);
  q.y += g * sin(u.x * 26.0 + tw * 1.25 + 1.7 * sin(u.y * 34.0 + tw * 0.4));
  q.x += g * 0.8 * sin(u.y * 60.0 / (0.35 + d) + tw * 1.05 + u.x * 7.0);
  vec2 f = m.r * vloei * (0.35 + d) + m.g * vec2(0.045, 0.0);
  float fase = m.r > m.g ? tw * 0.16 : ts * 0.07;
  gl_FragColor = vec4(stroom(q, f, fase), 1.0);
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

// ’n Kort dubbele rukkie en dan weer stil, soos ’n perd se oor.
function ruk(t) {
  const f = t - Math.floor(t);
  return f < 0.24 ? Math.sin((f / 0.24) * Math.PI * 2) ** 2 : 0;
}

// Begin ’n lewende prent bo-oor img. Gee ’n funksie terug wat dit weer netjies stop.
function begin(img, masker, w, toestand) {
  const c = document.createElement("canvas");
  c.className = "lewend";
  c.setAttribute("aria-hidden", "true");
  c.width = c.height = Math.min(1024, Math.round(img.clientWidth * Math.min(devicePixelRatio || 1, 2)));
  const gl = c.getContext("webgl", { alpha: false, antialias: false, depth: false });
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
  gl.uniform1f(u("horison"), w.horizon);
  gl.uniform2fv(u("vloei"), w.flow);
  gl.uniform1f(u("vorm"), w.shaped ? 1 : 0);
  gl.uniform2fv(u("spil"), w.pivot ?? [0.5, 0.5]);
  const poppe = w.puppets ?? [];
  const pa = new Float32Array(N * 4), pb = new Float32Array(N * 4);
  poppe.forEach((q, i) => pa.set([...q.c, ...q.r], i * 4));
  gl.uniform4fv(u("pa"), pa);
  const L = Object.fromEntries(["tw", "ts", "tv", "krag", "skip", "pb"].map((n) => [n, u(n)]));

  let laas = 0, raf = 0;
  const pas = w.pace ?? 1;
  const teken = (nou) => {
    raf = requestAnimationFrame(teken);
    if (nou - laas < 30) return; // omtrent 30 beelde per sekonde is genoeg
    const dt = laas ? Math.min(0.1, (nou - laas) / 1000) : 0;
    laas = nou;
    const s = toestand;
    s.krag += ((s.stoot > nou ? 1 : 0) - s.krag) * Math.min(1, dt * 2.2);
    s.tv += dt;
    s.tw += dt * pas * (1 + 0.7 * s.krag);
    s.ts += dt * pas * (1 + 5 * s.krag);
    gl.uniform1f(L.tw, s.tw);
    gl.uniform1f(L.ts, s.ts);
    gl.uniform1f(L.tv, s.tv);
    gl.uniform1f(L.krag, s.krag);
    gl.uniform1f(L.skip, w.shaped ? 0 : Math.sin(s.tw * 0.85) * (1 + 0.8 * s.krag));
    poppe.forEach((q, i) => {
      const sterkte = (q.idle ?? 0) + (q.touch ?? 0) * s.krag;
      const ritme = q.flick ? ruk((s.tv + (q.phase ?? 0)) / q.flick) : Math.sin(s.tv * q.speed + (q.phase ?? 0));
      const hoek = sterkte * ritme;
      pb.set([...(q.pivot ?? q.c), hoek, (q.wave ?? 0) * (1 + s.krag)], i * 4);
    });
    gl.uniform4fv(L.pb, pb);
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

// Koppel lewende beweging aan ’n raam. Net prente op die skerm loop, en die Beweging-knoppie stop alles.
export function leef(raam, img, w, maskeradres) {
  const toestand = { tw: Math.random() * 20, ts: Math.random() * 20, tv: 0, krag: 0, stoot: 0 };
  let sigbaar = false, stop = null, besig = false, stukkend = false, masker = null;
  const wil = () => sigbaar && html.dataset.beweging === "aan" && !stukkend;
  const opdateer = async () => {
    if (!wil()) { stop?.(); stop = null; return; }
    if (stop || besig) return;
    besig = true;
    try {
      if (!masker) { masker = new Image(); masker.src = maskeradres; }
      await Promise.all([img.decode(), masker.decode()]);
      if (wil()) stop = begin(img, masker, w, toestand);
    } catch (fout) {
      stukkend = true;
      console.warn("Hierdie prent bly stil:", fout.message);
    }
    besig = false;
  };
  new IntersectionObserver((r) => { sigbaar = r.at(-1).isIntersecting; opdateer(); }, { rootMargin: "80px" }).observe(raam);
  new MutationObserver(opdateer).observe(html, { attributes: true, attributeFilter: ["data-beweging"] });
  // ’n Windvlaag of ’n aanraking: alles beweeg ’n rukkie sterker.
  return () => { toestand.stoot = performance.now() + 2600; };
}
