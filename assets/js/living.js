// The moving blue: contour fields with film grain, drawn on the graphics chip.
// One WebGL context draws every surface on the page. It runs at 24 frames a
// second, only for what is on screen, and holds still when asked to
// (prefers-reduced-motion, the footer button) or when the device is too slow.
(() => {
const surfaces = [...document.querySelectorAll('canvas[data-field]')];
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { alpha: true, antialias: false, depth: false });
if (!gl || !surfaces.length) return;

const frag = `precision highp float;
uniform vec2 size, origin, pointer; uniform float scale, time, frame, lift, relief, cut, paper; uniform sampler2D type;
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 stir(vec2 p, float t){ for (int i = 1; i <= 4; i++){ float k = float(i); p += (.6 / k) * sin(k * 1.35 * p.yx + t * (.55 + .2 * k) + k * 1.7); } return p; }
float height(vec2 at, vec2 local, float t){
  vec2 q = stir(at / 210., t), d = (local - pointer) / 150.;
  return .5 + .25 * (sin(q.x * 1.25) + sin(q.y * 1.05 + .7)) + lift * exp(-dot(d, d));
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
    float h = height(at + fray * 4., local, t) + .02 * sin(q.x * .8 - q.y * .6 + time * .45);
    float band = clamp(floor(h * 13. + (hash(cell * .71 + frame * 3.1) - .5) * .12), 0., 12.) / 12.;
    vec3 c = ramp(band, vec3(.012, .035, .2), vec3(0., .09, .4), vec3(0., .184, .655), vec3(.13, .36, .93));
    if (cut > 0.) {
      float letter = texture2D(type, (local + (drift * 1.6 + fray * 2.2) * cut) / size).a;
      c = mix(c, ramp(1. - band, vec3(.62, .77, 1.), vec3(.76, .87, 1.), vec3(.9, .95, 1.), vec3(1.)), smoothstep(.35, .65, letter));
    }
    c += (hash(cell * 2.13 + frame * vec2(13.7, 2.9) + 29.) - .5) * .085;
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    return;
  }
  float h = height(at, local, t);
  vec2 slope = vec2(height(at + vec2(1., 0.), local + vec2(1., 0.), t) - h, height(at + vec2(0., 1.), local + vec2(0., 1.), t) - h);
  float steep = max(length(slope), 1e-4), level = h * 6.;
  float line = 1. - smoothstep(.4, 2.6, abs(fract(level + .5) - .5) / (steep * 6.));
  line *= mod(floor(level + .5), 3.) == 0. ? 1. : .62;
  vec2 along = vec2(-slope.y, slope.x) / steep;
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
const u = {}; for (const n of 'size origin pointer scale time frame lift relief cut paper'.split(' ')) u[n] = gl.getUniformLocation(program, n);

const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const button = document.getElementById('still');
let quality = 1, slow = false, held = false, costs = [], last = 0, waiting = 0, lift = 0, aim = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
try { held = localStorage.getItem('still') === '1'; } catch {}

const all = surfaces.map((canvas) => ({ canvas, ctx: canvas.getContext('2d'), relief: canvas.dataset.field === 'relief',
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
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (!aim) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.tx = e.clientX; mouse.ty = e.clientY; aim = .3; }, { passive: true });
root.addEventListener('mouseleave', () => { aim = 0; });
const watch = new IntersectionObserver((list) => { for (const e of list) all.find((s) => s.canvas === e.target).seen = e.isIntersecting; go(); });
all.forEach((s) => watch.observe(s.canvas));
let settle; new ResizeObserver(() => { clearTimeout(settle); settle = setTimeout(measure, 60); }).observe(document.body);
label(); measure(); go(); root.classList.add('alive');
document.fonts?.ready.then(measure);
})();
