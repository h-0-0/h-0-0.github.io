// The moving blue, with film grain, drawn on the graphics chip. Drifting contours are
// the private data, hidden behind blocks that split to reveal them and merge to hide
// them again. Below the header a few faint blocks come and go in the margins, never
// behind the text. One WebGL context draws it all at 24 frames a second, only for what
// is on screen, and holds still when asked to (prefers-reduced-motion, the footer
// button) or when the device is too slow.
(() => {
const surfaces = [...document.querySelectorAll('canvas[data-field]')];
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { alpha: true, antialias: false, depth: false });
if (!gl || !surfaces.length) return;

const frag = `precision highp float;
uniform vec2 size, origin, pointer; uniform vec4 ink; uniform float scale, time, frame, lift, relief, cut, wild, flood; uniform sampler2D type;
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 stir(vec2 p, float t){ for (int i = 1; i <= 4; i++){ float k = float(i); p += (.6 / k) * sin(k * 1.35 * p.yx + t * (.55 + .2 * k) + k * 1.7); } return p; }
// The hidden picture: 0 to 1, slowly flowing.
float height(vec2 at, float t){ vec2 q = stir(at / 210., t); return .5 + .25 * (sin(q.x * 1.25) + sin(q.y * 1.05 + .7)); }
// The contours, pixelated. Returns the height shown here (x), the block size (y) and
// how far it is opened up (z). A slow tide decides which blocks split, each block
// carries a little noise of its own, and the pointer opens up what it is near.
float tide(vec2 p, vec2 local, float t){
  vec2 d = (local - pointer) / 170.;
  return .5 + .25 * sin(p.x / 170. + t * 2.6 + 1.4 * sin(p.y / 130. - t * 1.3)) + .25 * sin(p.y / 140. - t * 2.1 + 1.3 * sin(p.x / 190. + t)) + lift * 2.4 * exp(-dot(d, d));
}
// A number for each block that keeps wandering to a new value, at its own pace.
float wander(vec2 c, float pace){ float k = time * pace + hash(c) * 9.; return mix(hash(c + floor(k)), hash(c + floor(k) + 1.), smoothstep(.6, 1., fract(k))); }
float block(vec2 c, float t, float noise){ return height(c + origin, t) + noise * (wander(c, .4) - .5); }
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
    // In chaos mode (chaos.js) the pattern spreads over the whole page, a block at a time.
    if (flood > 0. ? hash(floor(local / 48.) + 5.) > flood * 1.02 : local.y > shore) { gl_FragColor = vec4(0.); return; }
    // Blocks, or where fully opened up, the contours they were hiding.
    vec3 k = pixels(local + fray * 1.4, t, size.x < 600. ? 72. : 96.);
    float h = height(at + fray * 3., t), clear = step(.66, tide(at, local, t) + fray.x * .03);
    float band = clear > .5 ? clamp(floor(h * 18.), 0., 17.) / 17. : clamp(floor(k.x * 10.), 0., 9.) / 9.;
    vec3 c = ramp(band, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .184, .655), vec3(.13, .36, .93));
    if (clear > .5) k.z = 9.;
    else if (wild > 0.) c = mix(c, vec3(.72, .1, .2) * (.45 + .75 * band), step(20., k.y) * step(1. - .22 * wild, wander(floor((local + fray * 1.4) / k.y) + 70., .3)));
    if (cut > 0.) {
      vec2 spot = local + (drift * 1.6 + fray * 2.2) * min(cut, 1.);
      float letter = texture2D(type, spot / size).a;
      if (k.z < 2.) { // under the bigger blocks the letters are pixelated too
        float dot = (k.z < 1. ? 20. : 13.) * clamp(cut * .45, .25, 1.); spot = (floor((local + fray * 1.4) / dot) + .5) * dot;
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
  // The page's margins.
  float side = abs((floor(local.x / 48.) + .5) * 48. - size.x / 2.) - 575.;
  vec2 c = floor(local / 48.); if (hash(c + 11.) > .5) c = floor(local / 24.) + 400.;
  float there = smoothstep(0., .16, smoothstep(-70., 300., side) * .7 * (.45 + tide(at, local, t)) - wander(c, .16));
  float a = ink.a * there * (.45 + .55 * hash(c + 3.)) * step(0., side);
  gl_FragColor = vec4(ink.rgb * a, a);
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
const u = {}; for (const n of 'size origin pointer ink scale time frame lift relief cut wild flood'.split(' ')) u[n] = gl.getUniformLocation(program, n);

const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const button = document.getElementById('still');
let quality = 1, slow = false, held = false, costs = [], last = 0, waiting = 0, lift = 0, aim = 0, wild = 0, flood = 0, extra = 0, before = 0, rest = false;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
try { held = localStorage.getItem('still') === '1'; } catch {}

const all = surfaces.map((canvas) => ({ canvas, ctx: canvas.getContext('2d'), relief: canvas.dataset.field === 'relief',
  seed: +canvas.dataset.seed || 0, words: canvas.dataset.field === 'relief' ? canvas.parentElement.querySelector('[data-cut]') : null, seen: true, w: 0, h: 0 }));

// The page title, as a picture the shader can cut out of the contours.
function letters(s) {
  s.cut = 0;
  if (!s.words || !('letterSpacing' in CanvasRenderingContext2D.prototype)) return;
  const m = document.createElement('canvas'), c = m.getContext('2d'), box = s.canvas.getBoundingClientRect(), css = getComputedStyle(s.words);
  m.width = Math.round(s.w * s.scale); m.height = Math.round(s.h * s.scale);
  c.scale(s.scale, s.scale); c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; c.letterSpacing = css.letterSpacing;
  for (const line of s.words.querySelectorAll('span')) {
    const r = line.getBoundingClientRect(), y = r.top - box.top + c.measureText('H').fontBoundingBoxAscent, text = line.firstChild;
    if (!s.gone?.length) { c.fillText(line.textContent, r.left - box.left, y); continue; }
    const at = document.createRange(); // chaos mode: some letters have come loose, so draw the others one by one
    for (let i = 0; i < text.length; i++) if (!s.gone.some((g) => g.startContainer === text && g.startOffset === i)) { at.setStart(text, i); at.setEnd(text, i + 1); c.fillText(text.data[i], at.getBoundingClientRect().left - box.left, y); }
  }
  s.texture = s.texture || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, s.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  s.cut = parseFloat(css.fontSize) / 120; // small titles fray less, and get smaller blocks
  s.words.classList.add('cut');
}
function measure() {
  for (const s of all) {
    s.w = s.canvas.clientWidth; s.h = s.canvas.clientHeight;
    s.scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / Math.max(1, s.w * s.h))) * quality;
    s.canvas.width = Math.round(s.w * s.scale); s.canvas.height = Math.round(s.h * s.scale);
    s.ink = [0, 0, 0, 1].map((v, i) => { const n = getComputedStyle(s.canvas).color.match(/[\d.]+/g)[i]; return n === undefined ? v : i < 3 ? n / 255 : +n; });
    s.drawn = false; s.flood = !s.relief && wild > 0; s.empty = !s.relief && !s.flood && s.w < 1200; // no margins to draw in
    letters(s);
  }
  glc.width = Math.max(1, ...all.map((s) => s.canvas.width)); glc.height = Math.max(1, ...all.map((s) => s.canvas.height));
  draw();
}
function draw(only) {
  const now = (Date.now() / 1000) % 86400, started = performance.now();
  extra += Math.min(.2, Math.max(0, now - before)) * wild * 4; before = now;
  mouse.x += (mouse.tx - mouse.x) * .12; mouse.y += (mouse.ty - mouse.y) * .12; lift += (aim - lift) * .06;
  for (const s of all) {
    if (!s.seen || s.empty || !s.canvas.width || (only && s !== only)) continue;
    s.drawn = true;
    const { width: w, height: h } = s.canvas, box = s.canvas.getBoundingClientRect();
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, s.w, s.h); gl.uniform2f(u.origin, s.seed * 417, s.seed * 263); gl.uniform1f(u.scale, s.scale);
    gl.uniform2f(u.pointer, mouse.x - box.left, mouse.y - box.top); gl.uniform1f(u.lift, lift);
    gl.uniform1f(u.time, now + extra); gl.uniform1f(u.frame, Math.floor(now * 12) % 1024);
    gl.uniform1f(u.relief, +(s.relief || s.flood)); gl.uniform1f(u.wild, wild); gl.uniform1f(u.flood, s.flood ? flood : 0); gl.uniform1f(u.cut, s.cut); gl.uniform4fv(u.ink, s.ink);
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
const moving = () => all.some((s) => s.seen && !s.empty) && (!held || wild) && !rest && !slow && !calm.matches && !document.hidden;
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
new MutationObserver(measure).observe(root, { attributeFilter: ['data-mode'] });
document.addEventListener('visibilitychange', go);
document.addEventListener('wild', (e) => { const turned = !wild !== !e.detail.wild; ({ wild, flood, rest = false } = e.detail); if (!wild) for (const s of all) s.gone = null; if (turned) measure(); else if (!moving()) draw(); go(); });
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
document.addEventListener('letter', ({ detail }) => { const s = all.find((o) => o.words); if (s) { (s.gone ||= []).push(detail); letters(s); if (!moving()) draw(); } });
let settle; new ResizeObserver(() => { clearTimeout(settle); settle = setTimeout(measure, 60); }).observe(document.body);
label(); measure(); go(); root.classList.add('alive');
document.fonts?.ready.then(measure);
})();
