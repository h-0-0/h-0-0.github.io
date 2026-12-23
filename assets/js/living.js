// The moving blue, with film grain, drawn on the graphics chip. Three looks, set by
// `look` in _config.yml: "contours" (drifting contour lines), "cells" (Conway's Game
// of Life with cells that grow old and die, drawn as pebbles that merge) and "pixels"
// (the contours hidden behind blocks that split to reveal them and merge to hide them).
// One WebGL context draws every surface on the page. It runs at 24 frames a
// second, only for what is on screen, and holds still when asked to
// (prefers-reduced-motion, the footer button) or when the device is too slow.
(() => {
const surfaces = [...document.querySelectorAll('canvas[data-field]')];
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { alpha: true, antialias: false, depth: false });
if (!gl || !surfaces.length) return;

const frag = `precision highp float;
uniform vec2 size, origin, pointer; uniform float scale, time, frame, lift, relief, cut, paper, look, phase; uniform vec2 grid; uniform sampler2D type, life;
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 stir(vec2 p, float t){ for (int i = 1; i <= 4; i++){ float k = float(i); p += (.6 / k) * sin(k * 1.35 * p.yx + t * (.55 + .2 * k) + k * 1.7); } return p; }
float height(vec2 at, vec2 local, float t){
  vec2 q = stir(at / 210., t), d = (local - pointer) / 150.;
  return .5 + .25 * (sin(q.x * 1.25) + sin(q.y * 1.05 + .7)) + lift * exp(-dot(d, d));
}
// The colony at a point: how far inside a cell (x), which way is out (yz), and
// how much has lived here lately (w).
vec4 colony(vec2 at, vec2 local, float t, float size){
  vec2 q = stir(at / 260., t), g = (local + 9. * vec2(sin(q.y * 1.3), cos(q.x * 1.3))) / size, home = floor(g);
  float body = 0., trail = 0., weight = 0.; vec2 slope = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = home + vec2(float(x), float(y));
    vec2 d = g - c - .5 - .5 * (vec2(hash(c + 3.), hash(c + 71.)) - .5);
    vec4 s = texture2D(life, (c + 1.5) / grid);
    float reach = exp(-dot(d, d) * (2.7 + 1.6 * hash(c + 37.))) * mix(s.r, s.g, phase), near = exp(-dot(d, d) * 1.2);
    body += reach; slope += reach * d; trail += s.b * near; weight += near;
  }
  return vec4(body, slope, trail / weight);
}
// The contours, pixelated. Returns the height shown here (x), the block size (y) and
// how far it is opened up (z). A slow tide decides which blocks split, each block
// carries a little noise of its own, and the pointer opens up what it is near.
float tide(vec2 p, vec2 local, float t){
  vec2 d = (local - pointer) / 170.;
  return .5 + .25 * sin(p.x / 170. + t * 2.6 + 1.4 * sin(p.y / 130. - t * 1.3)) + .25 * sin(p.y / 140. - t * 2.1 + 1.3 * sin(p.x / 190. + t)) + lift * 2.4 * exp(-dot(d, d));
}
float block(vec2 c, float t, float noise){
  float k = time * .4 + hash(c) * 9., a = hash(c + floor(k)), b = hash(c + floor(k) + 1.);
  return height(c + origin, vec2(1e5), t) + noise * (mix(a, b, smoothstep(.6, 1., fract(k))) - .5);
}
vec3 pixels(vec2 local, float t, float size){
  vec2 c = (floor(local / size) + .5) * size;
  float shown = block(c, t, .3), open = 1., opened = 0.;
  for (int i = 0; i < 4; i++) {
    float gate = .3 + .1 * float(i);
    open *= smoothstep(gate, gate + .06, tide(c + origin, c, t) + .14 * (hash(c + 5.) - .5));
    if (open <= 0.) break;
    if (open > .5) { size *= .5; opened += 1.; }
    float next = open > .5 ? size : size * .5;
    c = (floor(local / next) + .5) * next;
    shown = mix(shown, block(c, t, .2 - .045 * float(i)), open);
    if (open <= .5) break;
  }
  return vec3(shown, size, opened);
}
vec3 ramp(float x, vec3 a, vec3 b, vec3 c, vec3 d){ x *= 3.; return x < 1. ? mix(a, b, x) : x < 2. ? mix(b, c, x - 1.) : mix(c, d, min(x - 2., 1.)); }
void main(){
  vec2 local = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale, at = local + origin;
  float t = time * .07;
  if (relief > .5) {
    vec2 cell = floor(at * 1.5);
    vec2 fray = vec2(hash(cell + frame * vec2(17.13, 31.71)), hash(cell * 1.37 + frame * vec2(5.3, 11.9) + 7.)) - .5;
    vec2 q = stir(at / 230., time * .12), drift = vec2(sin(q.y * 1.3 + .4), cos(q.x * 1.3 - .9));
    float shore = size.y - 13. + 6. * sin(at.x / 83. + t * 3.) + 4. * sin(at.x / 31. - t * 4.) + fray.y * 5.;
    if (local.y > shore) { gl_FragColor = vec4(0.); return; }
    float band; vec3 c, k = vec3(9.);
    if (look == 1.) {
      vec4 n = colony(at + fray * 2., local + fray * 2., t, 14.);
      band = floor(clamp(n.w * 1.25 + .06 * sin(q.x * .8 - q.y * .6 + time * .3), 0., .99) * 7.) / 6.;
      c = ramp(band * .8, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .16, .59), vec3(.03, .23, .74));
      float inside = step(.4, n.x) + step(.72, n.x) + step(1.15, n.x);
      if (inside > 0.) { c = mix(vec3(.05, .27, .84), vec3(.2, .44, 1.), (inside - 1.) / 2.); band = .55 + inside * .15; }
    } else if (look == 2.) {
      // Blocks, or where fully opened up, the contours they were hiding.
      k = pixels(local + fray * 1.4, t, size.x < 600. ? 72. : 96.);
      float h = height(at + fray * 3., vec2(1e5), t), clear = step(.66, tide(at, local, t) + fray.x * .03);
      band = clear > .5 ? clamp(floor(h * 18.), 0., 17.) / 17. : clamp(floor(k.x * 10.), 0., 9.) / 9.;
      c = ramp(band, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .184, .655), vec3(.13, .36, .93));
      if (clear > .5) k.z = 9.;
    } else {
      float h = height(at + fray * 4., local, t) + .02 * sin(q.x * .8 - q.y * .6 + time * .45);
      band = clamp(floor(h * 13. + (hash(cell * .71 + frame * 3.1) - .5) * .12), 0., 12.) / 12.;
      c = ramp(band, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .184, .655), vec3(.13, .36, .93));
    }
    if (cut > 0.) {
      vec2 spot = local + (drift * 1.6 + fray * 2.2) * cut;
      float letter = texture2D(type, spot / size).a;
      if (k.z < 2.) { // under the bigger blocks the letters are pixelated too
        float dot = (k.z < 1. ? 20. : 13.) * cut; spot = (floor((local + fray * 1.4) / dot) + .5) * dot;
        letter = 0.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) letter += texture2D(type, (spot + dot * .33 * vec2(float(x), float(y))) / size).a / 9.;
        letter = step(.5, letter);
      }
      c = mix(c, ramp(1. - band, vec3(.62, .77, 1.), vec3(.76, .87, 1.), vec3(.9, .95, 1.), vec3(1.)), smoothstep(.35, .65, letter));
    }
    c += (hash(cell * 2.13 + frame * vec2(13.7, 2.9) + 29.) - .5) * .085;
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    return;
  }
  float line; vec2 along;
  if (look == 1.) {
    vec4 k = colony(at, local, t, 22.);
    float edge = abs(k.x - .45) / max(length(k.yz) * .34, .02);
    line = (1. - smoothstep(.4, 2., edge)) * .85;
    along = normalize(vec2(-k.z, k.y) + 1e-5);
  } else if (look == 2.) {
    vec3 k = pixels(local, t, 128.);
    line = .2 * step(.55, k.x) + .2 * step(.72, k.x); along = vec2(1., 0.);
  } else {
  float h = height(at, local, t);
  vec2 slope = vec2(height(at + vec2(1., 0.), local + vec2(1., 0.), t) - h, height(at + vec2(0., 1.), local + vec2(0., 1.), t) - h);
  float steep = max(length(slope), 1e-4), level = h * 6.;
  line = 1. - smoothstep(.4, 2.6, abs(fract(level + .5) - .5) / (steep * 6.));
  line *= mod(floor(level + .5), 3.) == 0. ? 1. : .62;
  along = vec2(-slope.y, slope.x) / steep;
  }
  vec2 cell = floor(vec2(dot(at, along), dot(at, vec2(-along.y, along.x))) * vec2(.55, 1.5));
  float speck = step(.87 - .55 * line, hash(cell + frame * vec2(17.13, 31.71)));
  float w = hash(cell * .73 + frame * vec2(23.1, 3.7) + 19.);
  float a = speck * (.05 + .15 * w * w) * (.8 + 1.3 * line);
  vec3 ink = paper > .5 ? vec3(0., .184, .655) : hash(cell * 1.37 + frame * 5.3 + 7.) < .62 ? vec3(.7, .83, 1.) : vec3(0., .02, .15);
  a *= paper > .5 ? .8 : 1.15;
  gl_FragColor = vec4(ink * a, a);
}`;
const program = gl.createProgram();
for (const [kind, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, frag]]) {
  const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
}
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
gl.useProgram(program);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
const u = {}; for (const n of 'size origin pointer scale time frame lift relief cut paper look phase grid life'.split(' ')) u[n] = gl.getUniformLocation(program, n);

gl.uniform1i(u.life, 1);

const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const button = document.getElementById('still');
let quality = 1, slow = false, held = false, costs = [], last = 0, waiting = 0, lift = 0, aim = 0;
const look = Math.max(0, ['contours', 'cells', 'pixels'].indexOf(root.dataset.look)), GENERATION = 420;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
try { held = localStorage.getItem('still') === '1'; } catch {}

const all = surfaces.map((canvas) => ({ canvas, ctx: canvas.getContext('2d'), relief: canvas.dataset.field === 'relief',
  seed: +canvas.dataset.seed || 0, words: canvas.parentElement.querySelector('[data-cut]'), seen: true, w: 0, h: 0 }));

// A colony: Conway's rules (born with 3 neighbours, survives with 2 or 3), except
// that a cell dies of old age, so nothing ever settles into a still pattern. Dead
// cells leave a fading trail, and a few sparks of new life land each generation.
class Colony {
  constructor(w, h, sparks, old) {
    this.w = w; this.h = h; this.sparks = sparks; const n = w * h;
    this.now = new Uint8Array(n); this.next = new Uint8Array(n); this.age = new Uint8Array(n); this.trail = new Float32Array(n); this.pixels = new Uint8Array(n * 4);
    if (old) {
      for (let y = 0; y < Math.min(h, old.h); y++) for (let x = 0; x < Math.min(w, old.w); x++) for (const k of ['now', 'age', 'trail']) this[k][y * w + x] = old[k][y * old.w + x];
    } else {
      for (let i = 0; i < n; i++) this.now[i] = Math.random() < .22;
      for (let i = 0; i < 90; i++) this.step();
    }
    this.born = 0; this.step();
  }
  spark(cx, cy, size = 5) {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (Math.random() < .42) {
      const a = Math.floor(cx) + x - (size >> 1), b = Math.floor(cy) + y - (size >> 1);
      if (a >= 0 && b >= 0 && a < this.w && b < this.h) { this.now[b * this.w + a] = 1; this.age[b * this.w + a] = 0; }
    }
  }
  step() {
    const { w, h, now, next, age, trail, pixels } = this;
    for (let i = 0; i < this.sparks; i++) if (Math.random() < w * h / 9000) this.spark(Math.random() * w, Math.random() * h);
    for (let y = 0; y < h; y++) {
      const up = (y ? y - 1 : h - 1) * w, on = y * w, down = (y < h - 1 ? y + 1 : 0) * w;
      for (let x = 0; x < w; x++) {
        const l = x ? x - 1 : w - 1, r = x < w - 1 ? x + 1 : 0, i = on + x;
        const n = now[up + l] + now[up + x] + now[up + r] + now[on + l] + now[on + r] + now[down + l] + now[down + x] + now[down + r];
        let alive = n === 3 || (n === 2 && now[i]) ? 1 : 0;
        if (alive && now[i]) { if (++age[i] > 45) { alive = 0; age[i] = 0; } } else age[i] = 0;
        next[i] = alive; trail[i] = alive ? trail[i] + (1 - trail[i]) * .3 : trail[i] * .955;
        pixels[i * 4] = now[i] * 255; pixels[i * 4 + 1] = alive * 255; pixels[i * 4 + 2] = trail[i] * 255; pixels[i * 4 + 3] = 255;
      }
    }
    this.now = next; this.next = now; this.fresh = true;
  }
}
function breed(s, now) {
  const size = s.relief ? 14 : 22, w = Math.ceil(s.w / size) + 4, h = Math.ceil(s.h / size) + 4;
  if (!s.colony || s.colony.w !== w || s.colony.h !== h) { s.colony = new Colony(w, h, s.relief ? 2 : 1, s.colony); s.colony.born = now; }
  const c = s.colony, box = s.canvas.getBoundingClientRect();
  if (now - c.born > GENERATION) {
    // New life under the pointer, wherever it is moving.
    if (mouse.stirred && s.relief) { c.spark((mouse.tx - box.left) / size + 1, (mouse.ty - box.top) / size + 1, 4); mouse.stirred = false; }
    c.step(); c.born = now;
  }
  gl.activeTexture(gl.TEXTURE1);
  s.life = s.life || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.life);
  if (c.fresh) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, c.pixels); c.fresh = false;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  gl.activeTexture(gl.TEXTURE0);
  const p = Math.min(1, (now - c.born) / GENERATION);
  gl.uniform2f(u.grid, w, h); gl.uniform1f(u.phase, p * p * (3 - 2 * p));
}

// The page title, as a picture the shader can cut out of the contours.
function letters(s) {
  s.cut = 0;
  if (!s.words || !('letterSpacing' in CanvasRenderingContext2D.prototype)) return;
  const m = document.createElement('canvas'), c = m.getContext('2d'), box = s.canvas.getBoundingClientRect(), css = getComputedStyle(s.words);
  m.width = Math.round(s.w * s.scale); m.height = Math.round(s.h * s.scale);
  c.scale(s.scale, s.scale); c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; c.letterSpacing = css.letterSpacing;
  for (const line of s.words.querySelectorAll('span')) {
    const r = line.getBoundingClientRect();
    c.fillText(line.textContent, r.left - box.left, r.top - box.top + c.measureText('H').fontBoundingBoxAscent);
  }
  s.texture = s.texture || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, s.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  s.cut = Math.min(1, parseFloat(css.fontSize) / 120); // small titles fray less
   s.words.classList.add('cut');
}
function measure() {
  for (const s of all) {
    s.w = s.canvas.clientWidth; s.h = s.canvas.clientHeight;
    s.scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / Math.max(1, s.w * s.h))) * quality;
    s.canvas.width = Math.round(s.w * s.scale); s.canvas.height = Math.round(s.h * s.scale);
    letters(s);
  }
  glc.width = Math.max(1, ...all.map((s) => s.canvas.width)); glc.height = Math.max(1, ...all.map((s) => s.canvas.height));
  draw();
}
function draw() {
  const now = (Date.now() / 1000) % 86400, started = performance.now();
  mouse.x += (mouse.tx - mouse.x) * .12; mouse.y += (mouse.ty - mouse.y) * .12; lift += (aim - lift) * .06;
  for (const s of all) {
    if (!s.seen || !s.canvas.width) continue;
    const { width: w, height: h } = s.canvas, box = s.canvas.getBoundingClientRect();
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, s.w, s.h); gl.uniform2f(u.origin, s.seed * 417, s.seed * 263); gl.uniform1f(u.scale, s.scale);
    gl.uniform2f(u.pointer, mouse.x - box.left, mouse.y - box.top); gl.uniform1f(u.lift, lift);
    gl.uniform1f(u.time, now); gl.uniform1f(u.frame, Math.floor(now * 12) % 1024);
    gl.uniform1f(u.relief, +s.relief); gl.uniform1f(u.cut, s.cut); gl.uniform1f(u.paper, +(document.body.classList.contains('paper') && !dark.matches));
    gl.uniform1f(u.look, look); if (look === 1) breed(s, performance.now());
    if (s.cut) gl.bindTexture(gl.TEXTURE_2D, s.texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    s.ctx.globalCompositeOperation = 'copy';
    s.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
  }
  // Time the first few frames. Too slow: fewer pixels, then a still picture.
  if (costs.length < 8 && moving()) {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    costs.push(performance.now() - started);
    if (costs.length === 8 && costs.sort((a, b) => a - b)[4] > 12) {
      if (quality === 1) { quality = .6; costs = []; measure(); } else { slow = true; label(); }
    }
  }
}
const moving = () => !held && !slow && !calm.matches && !document.hidden;
function tick(now) {
  waiting = 0;
  if (!moving()) return;
  if (now - last > 40) { last = now; draw(); }
  waiting = requestAnimationFrame(tick);
}
const go = () => { if (!waiting && moving()) waiting = requestAnimationFrame(tick); };
function label() {
  if (!button) return;
  button.hidden = slow || calm.matches;
  button.textContent = held ? 'Let the page move' : 'Hold the page still';
}
button?.addEventListener('click', () => { held = !held; try { localStorage.setItem('still', held ? '1' : '0'); } catch {} label(); go(); });
calm.addEventListener('change', () => { label(); go(); });
dark.addEventListener('change', draw);
document.addEventListener('visibilitychange', go);
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (!aim) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.stirred = true; aim = .3; }, { passive: true });
let lifted;
addEventListener('pointerdown', (e) => {
  mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.stirred = true;
  if (e.pointerType === 'mouse') return;
  mouse.x = e.clientX; mouse.y = e.clientY; aim = .3; clearTimeout(lifted); lifted = setTimeout(() => { aim = 0; }, 1800);
}, { passive: true });
root.addEventListener('mouseleave', () => { aim = 0; });
const watch = new IntersectionObserver((list) => { for (const e of list) all.find((s) => s.canvas === e.target).seen = e.isIntersecting; go(); });
all.forEach((s) => watch.observe(s.canvas));
let settle; new ResizeObserver(() => { clearTimeout(settle); settle = setTimeout(measure, 60); }).observe(document.body);
label(); measure(); go(); root.classList.add('alive');
document.fonts?.ready.then(measure);
})();
