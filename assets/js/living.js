// The moving blue, drawn on the graphics chip. Drifting contours are the private data;
// something always hides part of them, opens up to reveal it, and closes again. `look`
// in _config.yml picks what hides them:
//   mosaic   - blocks that split into smaller ones and merge back
//   static   - small tiles of noise that settle into the picture
//   redacted - sliding bars, like lines blacked out of a document
//   print    - a coarse dither that sharpens into a fine one
// The header falls apart into the page and the footer builds up out of it, and a few faint blocks come and go in
// the margins, never behind the text. One WebGL context draws it all at 24 frames a
// second, only for what is on screen, and holds still when asked to
// (prefers-reduced-motion, the footer button) or when the device is too slow.
(() => {
const surfaces = [...document.querySelectorAll('canvas[data-field]')];
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { alpha: true, antialias: false, depth: false });
if (!gl || !surfaces.length) return;

const frag = `precision highp float;
uniform vec2 size, origin, pointer; uniform vec4 ink; uniform float scale, time, frame, lift, relief, cut, look, flip; uniform sampler2D type;
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 stir(vec2 p, float t){ for (int i = 1; i <= 4; i++){ float k = float(i); p += (.6 / k) * sin(k * 1.35 * p.yx + t * (.55 + .2 * k) + k * 1.7); } return p; }
vec3 ramp(float x, vec3 a, vec3 b, vec3 c, vec3 d){ x *= 3.; return x < 1. ? mix(a, b, x) : x < 2. ? mix(b, c, x - 1.) : mix(c, d, min(x - 2., 1.)); }
vec3 blue(float x){ return ramp(x, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .184, .655), vec3(.13, .36, .93)); }

// The hidden picture: 0 to 1, slowly flowing.
float height(vec2 local, float t){ vec2 q = stir((local + origin) / 210., t); return .5 + .25 * (sin(q.x * 1.25) + sin(q.y * 1.05 + .7)); }
// How open each place is: a slow tide, and wide open near the pointer.
float tide(vec2 local, float t){
  vec2 p = local + origin, d = (local - pointer) / 170.;
  return .5 + .25 * sin(p.x / 170. + t * 2.6 + 1.4 * sin(p.y / 130. - t * 1.3)) + .25 * sin(p.y / 140. - t * 2.1 + 1.3 * sin(p.x / 190. + t)) + lift * 2.4 * exp(-dot(d, d));
}
// A number for each block that keeps wandering to a new value, at its own pace.
float wander(vec2 c, float pace){ float k = time * pace + hash(c) * 9.; return mix(hash(c + floor(k)), hash(c + floor(k) + 1.), smoothstep(.6, 1., fract(k))); }
float block(vec2 c, float t, float noise){ return height(c, t) + noise * (wander(c, .4) - .5); }

float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer(vec2 a){ return bayer2(a * .25) / 16. + bayer2(a * .5) / 4. + bayer2(a); }

// Letters seen through a tile, by how much of the tile they fill.
float covered(vec2 c, vec2 tile){
  float sum = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture2D(type, (c + tile * .33 * vec2(float(x), float(y))) / size).a / 9.;
  return step(.5, sum);
}
void main(){
  vec2 local = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  float t = time * .07;

  if (relief < .5) { // the page's margins
    float out_ = abs((floor(local.x / 48.) + .5) * 48. - size.x / 2.) - 575.;
    vec2 c = floor(local / 48.); if (hash(c + 11.) > .5) c = floor(local / 24.) + 400.;
    float there = smoothstep(.0, .16, smoothstep(-70., 300., out_) * .7 * (.45 + tide(local, t)) - wander(c, .16));
    float a = ink.a * there * (.45 + .55 * hash(c + 3.)) * step(0., out_);
    gl_FragColor = vec4(ink.rgb * a, a);
    return;
  }

  vec2 cell = floor(local * 1.5);
  vec2 fray = vec2(hash(cell + frame * vec2(17.13, 31.71)), hash(cell * 1.37 + frame * vec2(5.3, 11.9) + 7.)) - .5;
  vec2 rough = local + fray * 1.4;
  float fine = min(cut, 1.), big = clamp(cut * .45, .25, 1.); // smaller titles fray less and break into smaller tiles
  float open = tide(local, t), clear = step(.66, open + fray.x * .03), band = 0., letter = -1.;
  vec2 tile = vec2(24.); // what the bottom edge breaks into

  if (look < .5) { // mosaic
    float side = size.x < 600. ? 72. : 96., split = 0., through = 1.;
    vec2 c = (floor(rough / side) + .5) * side;
    float shown = block(c, t, .3);
    for (int i = 0; i < 4; i++) {
      float gate = .3 + .1 * float(i);
      through *= smoothstep(gate, gate + .06, tide(c, t) + .14 * (hash(c + 5.) - .5));
      if (through <= 0.) break;
      float next = side * .5; c = (floor(rough / next) + .5) * next;
      shown = mix(shown, block(c, t, .2 - .045 * float(i)), through);
      if (through <= .5) break;
      side = next; split += 1.;
    }
    band = floor(clamp(shown, 0., .99) * 10.) / 9.;
    if (cut > 0. && clear < .5 && split < 2.) { vec2 d = vec2(split < 1. ? 20. : 13.) * big; letter = covered((floor(rough / d) + .5) * d, d); }
  } else if (look < 1.5) { // static
    tile = vec2(12.);
    vec2 c = (floor(rough / 12.) + .5) * 12.;
    float noise = 1. - smoothstep(.34, .68, tide(c, t)); // quieter behind small text
    noise *= cut > 0. ? .4 + .6 * smoothstep(50., 160., local.y) : .45;
    band = floor(clamp(mix(height(c, t), wander(c, .55), noise * .9), 0., .99) * 9.) / 8.;
    if (cut > 0. && clear < .5) { vec2 d = vec2(12. * big), e = (floor(rough / d) + .5) * d; letter = covered(e, d) * step(noise * .2, wander(e + 50., .4)); }
  } else if (look < 2.5) { // redacted
    // Lines of text, each sliding at its own pace, blacked out a phrase at a time.
    float line = size.x < 600. ? 24. : 38., run = line * 8.7, row = floor(rough.y / line), pace = hash(vec2(row, 4.)) - .5;
    float x = rough.x + hash(vec2(row, 8.)) * 900. + time * pace * 16. + 50. * sin(t * 4. + row);
    float phrase = floor(x / run), from = run * (.02 + .3 * hash(vec2(phrase, row))), to = run * (.55 + .43 * hash(vec2(phrase, row + 40.)));
    float within = x - phrase * run, mid = rough.x - within + (from + to) * .5;
    vec2 c = vec2(mid, (row + .5) * line);
    float bar = step(abs(fract(rough.y / line) - .5), .3) * step(from, within) * step(within, to) * step(tide(c, t) + .3 * (hash(vec2(phrase, row + 30.)) - .5), .62);
    tile = vec2(line * 2., line);
    clear = 1. - bar;
    band = hash(vec2(phrase, row + 60.)) > .8 ? .22 : .0;
    if (cut > 0. && bar > .5) letter = step(.5, texture2D(type, vec2(rough.x + 14. * fine * pace, c.y) / size).a);
  } else { // print
    float dot_ = open < .36 ? 12. : open < .56 ? 6. : 3.;
    vec2 c = (floor(local / dot_) + .5) * dot_;
    float v = clamp(height(c, t) * 1.25 - .1, 0., .999) * 3.;
    band = (floor(v) + step(bayer(c / dot_ - .5), fract(v))) / 3.;
    clear = 0.; tile = vec2(6.);
    if (cut > 0.) { vec2 d = vec2(min(dot_, big > .8 ? 12. : big > .5 ? 6. : 3.)); letter = covered((floor(local / d) + .5) * d, d); }
  }
  if (clear > .5) band = clamp(floor(height(local + fray * 3., t) * 18.), 0., 17.) / 17.;

  // The edge next to the page falls apart into it.
  float deep = size.x < 600. ? min(size.y * .22, 108.) : clamp(size.y * .22, 84., 180.);
  vec2 piece = floor(rough / tile);
  float gone = flip > .5 ? (deep - piece.y * tile.y) / deep : ((piece.y + 1.) * tile.y - size.y + deep) / deep;
  float hold = look > 2.5 ? bayer(piece) * .96 + .02 : hash(piece + 21.) * .8 + .2 * wander(piece + 90., .3);
  if (gone > 0. && gone * gone * .75 + gone * .3 > hold) { gl_FragColor = vec4(0.); return; }

  vec3 c = blue(band) * (1. - .22 * flip);
  if (cut > 0.) {
    vec2 q = stir((local + origin) / 230., time * .12), drift = vec2(sin(q.y * 1.3 + .4), cos(q.x * 1.3 - .9));
    if (letter < 0.) letter = smoothstep(.35, .65, texture2D(type, (local + (drift * 1.6 + fray * 2.2) * fine) / size).a);
    c = mix(c, ramp(1. - band, vec3(.62, .77, 1.), vec3(.76, .87, 1.), vec3(.9, .95, 1.), vec3(1.)), letter);
  }
  c += (hash(cell * 2.13 + frame * vec2(13.7, 2.9) + 29.) - .5) * .075;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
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
const u = {}; for (const n of 'size origin pointer ink scale time frame lift relief cut look flip'.split(' ')) u[n] = gl.getUniformLocation(program, n);

const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const button = document.getElementById('still');
let quality = 1, slow = false, held = false, costs = [], last = 0, waiting = 0, lift = 0, aim = 0;
const look = Math.max(0, ['mosaic', 'static', 'redacted', 'print'].indexOf(root.dataset.look));
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
try { held = localStorage.getItem('still') === '1'; } catch {}

const all = surfaces.map((canvas) => ({ canvas, ctx: canvas.getContext('2d'), relief: canvas.dataset.field === 'relief', flip: +('flip' in canvas.dataset),
  seed: +canvas.dataset.seed || 0, words: canvas.parentElement.querySelector('[data-cut]'), seen: true, w: 0, h: 0 }));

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
  s.cut = parseFloat(css.fontSize) / 120;
  s.words.classList.add('cut');
}
function measure() {
  for (const s of all) {
    s.w = s.canvas.clientWidth; s.h = s.canvas.clientHeight;
    s.scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / Math.max(1, s.w * s.h))) * quality;
    s.canvas.width = Math.round(s.w * s.scale); s.canvas.height = Math.round(s.h * s.scale);
    s.ink = [0, 0, 0, 1].map((v, i) => { const n = getComputedStyle(s.canvas).color.match(/[\d.]+/g)[i]; return n === undefined ? v : i < 3 ? n / 255 : +n; });
    s.drawn = false; s.empty = !s.relief && s.w < 1200; // no margins to draw in
    letters(s);
  }
  glc.width = Math.max(1, ...all.map((s) => s.canvas.width)); glc.height = Math.max(1, ...all.map((s) => s.canvas.height));
  draw();
}
function draw(only) {
  const now = (Date.now() / 1000) % 86400, started = performance.now();
  mouse.x += (mouse.tx - mouse.x) * .12; mouse.y += (mouse.ty - mouse.y) * .12; lift += (aim - lift) * .06;
  for (const s of all) {
    if (!s.seen || s.empty || !s.canvas.width || (only && s !== only)) continue;
    s.drawn = true;
    const { width: w, height: h } = s.canvas, box = s.canvas.getBoundingClientRect();
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, s.w, s.h); gl.uniform2f(u.origin, s.seed * 417, s.seed * 263); gl.uniform1f(u.scale, s.scale);
    gl.uniform2f(u.pointer, mouse.x - box.left, mouse.y - box.top); gl.uniform1f(u.lift, lift);
    gl.uniform1f(u.time, now); gl.uniform1f(u.frame, Math.floor(now * 12) % 1024);
    gl.uniform1f(u.relief, +s.relief); gl.uniform1f(u.cut, s.cut); gl.uniform1f(u.look, look); gl.uniform1f(u.flip, s.flip); gl.uniform4fv(u.ink, s.ink);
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
const moving = () => all.some((s) => s.seen && !s.empty) && !held && !slow && !calm.matches && !document.hidden;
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
dark.addEventListener('change', measure);
document.addEventListener('visibilitychange', go);
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (!aim) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.tx = e.clientX; mouse.ty = e.clientY; aim = .3; }, { passive: true });
let lifted;
addEventListener('pointerdown', (e) => {
  mouse.tx = e.clientX; mouse.ty = e.clientY;
  if (e.pointerType === 'mouse') return;
  mouse.x = e.clientX; mouse.y = e.clientY; aim = .3; clearTimeout(lifted); lifted = setTimeout(() => { aim = 0; }, 1800);
}, { passive: true });
root.addEventListener('mouseleave', () => { aim = 0; });
const watch = new IntersectionObserver((list) => {
  for (const e of list) all.find((s) => s.canvas === e.target).seen = e.isIntersecting;
  if (moving()) go(); else for (const s of all) if (s.seen && !s.drawn) draw(s); // held still: paint each part once
}, { rootMargin: '100px' });
all.forEach((s) => watch.observe(s.canvas));
let settle; new ResizeObserver(() => { clearTimeout(settle); settle = setTimeout(measure, 60); }).observe(document.body);
label(); measure(); go(); root.classList.add('alive');
document.fonts?.ready.then(measure);
})();
