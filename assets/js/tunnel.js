// The far end of chaos mode (chaos.js): the page melts, a tunnel opens in the middle of
// it, and somebody lives at the other end. Three amounts, each 0 to 1, say how far each
// part has got. chaos.js draws the loose words on a canvas and passes it in; here they
// leave trails, on top of whatever is going on behind them. Colours move slowly on
// purpose: measured against the WCAG limit of three flashes a second, so measure again
// after changing any speeds or brightness.
window.tunnel = (words, back) => {
const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
if (!gl) return null;

const shared = `precision highp float;
uniform vec2 size; uniform float time, melt, hole; uniform sampler2D page, trail;
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
mat2 turn(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// Round and round: the site's blues, then teal, lilac, pink and crimson, and back.
vec3 dye(float x){
  x = fract(x) * 7.; vec3 c = mix(vec3(.02, .08, .46), vec3(.02, .26, .95), smoothstep(0., 1., x));
  c = mix(c, vec3(.1, .68, .86), smoothstep(1., 2., x)); c = mix(c, vec3(.62, .66, 1.), smoothstep(2., 3., x)); c = mix(c, vec3(1., .46, .74), smoothstep(3., 4., x));
  c = mix(c, vec3(.84, .1, .3), smoothstep(4., 5., x)); c = mix(c, vec3(.38, .08, .72), smoothstep(5., 6., x)); return mix(c, vec3(.02, .08, .46), smoothstep(6., 7., x));
}`;

// Where the words have been. Each frame starts from the last one, moved a little:
// downwards in uneven drips while melting, outwards once there is a tunnel.
const follow = shared + `
uniform float beat;
void main(){
  vec2 uv = gl_FragCoord.xy / size, wide = vec2(size.x / size.y, 1.), from = uv, c = (uv - .5) * wide;
  float n = noise(vec2(uv.x * wide.x * 16., time * .1)), m = noise(vec2(uv.x * wide.x * 47. + 9., time * .06));
  from.y += beat * melt * (.0012 + .03 * n * n * m * m); from.x += beat * melt * .0011 * sin(uv.y * 17. + time * 1.1 + n * 6.);
  from = mix(from, .5 + turn(.006 * beat) * c * (1. - .022 * beat) / wide, hole);
  vec4 old = max(texture2D(trail, from) * (1. - mix(mix(.05, .012, melt), .05, hole) * beat) - mix(.004, .0022, melt), 0.);
  old.rgb = mix(old.rgb, old.a * dye(.12 + time * .03 + length(c) * .5 + n * .2), .05 * beat);
  vec4 now = texture2D(page, uv);
  gl_FragColor = now + old * (1. - now.a);
}`;

const show = shared + `
uniform vec4 elf[6]; uniform vec2 eye; uniform float flow, speaker, crowd; uniform float awake[6];
float cloud(vec2 p){ return .5 * noise(p) + .3 * noise(p * 2.1 + 7.) + .2 * noise(p * 4.3 + 3.); }
vec3 molten(vec2 uv, vec2 p){
  float n = noise(vec2(p.x * 8., time * .06)), m = noise(vec2(p.x * 23. + 3., time * .05)), sag = n * n * .7 + m * m * .3;
  vec2 q = p * 2.4 + vec2(0., time * .07), w = uv; float a = cloud(q + 1.7 * cloud(q + time * .05)), b = cloud(q * 1.4 + 11. - a);
  w.y += melt * melt * sag * (.12 + .5 * (1. - uv.y)); w += melt * .16 * (vec2(b, a) - .5);
  vec3 c = texture2D(page, clamp(w, .002, .998)).rgb;
  c = mix(c, dye(a * 1.5 + b * .5 + time * .018), smoothstep(.25, 1., melt) * (.35 + .4 * b));
  float ridge = abs(fract((a + b) * 4.) - .5) * 2.; // light catching the folds
  return c * (1. - .35 * melt * (1. - smoothstep(0., .35, ridge))) + melt * vec3(.5, .62, .8) * pow(ridge, 14.) * .7;
}
vec3 walls(vec2 p){
  p += .05 * vec2(sin(time * .37), cos(time * .29));
  float r = length(p) + .0001, a = atan(p.y, p.x) / 6.2832, z = log(r) * .7 - flow * .105;
  a += .045 * sin(z * 1.3 + time * .2) + time * .012;
  float ring = floor(z), n = 6. + 2. * mod(ring, 3.); // rings of 6, 8 and 10 tiles
  vec2 g = vec2(abs(fract(a * n + .5 * mod(ring, 2.)) - .5), abs(fract(z) - .5)) * 2.; float d = 9., tint = 0., s = 1., frame = 1. - g.y, eyeR = length(g * vec2(1., .9));
  for (int i = 0; i < 3; i++) { // fold each tile over itself
    float k = float(i); g = abs(g * 1.55 - .7); g = turn(.785 + .3 * sin(time * .17 + k * 1.9 + ring)) * g; s *= 1.55;
    float e = abs(min(g.x, g.y)) / s; if (e < d) { d = e; tint = k; }
  }
  vec3 c = dye(ring * .21 + tint * .15 + length(g) * .22 + time * .02);
  c = mix(vec3(.02, .04, .24), c, .2 + .8 * smoothstep(0., .04, d));
  c += vec3(.55, .7, 1.) * .45 * smoothstep(.016, 0., abs(d - .05));
  // An eye in every tile, and a bright rim between the rings.
  if (eyeR < .36) { c = mix(dye(ring * .21 + .5 + eyeR * 1.4 - time * .04), vec3(.01, .02, .14), smoothstep(.13, .1, eyeR)); c = mix(c, vec3(.9, .94, 1.), smoothstep(.02, .0, abs(eyeR - .335)) * .8); }
  c = mix(dye(ring * .21 + .35) * 1.15, c, smoothstep(.05, .08, frame)); c = mix(vec3(.02, .03, .2), c, smoothstep(.0, .025, abs(frame - .1)));
  float grey = dot(c, vec3(.3, .55, .15)); c = max(mix(vec3(grey), c, 1.2), 0.) * mix(1., .42 / max(grey, .14), .6); // keep the colours, even out the brightness: this is what stops it flashing
  return c * (.3 + .6 * smoothstep(0., .75, r)) * (1. - .15 * crowd) + vec3(.5, .62, .95) * exp(-r * r * 46.);
}
float join(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// Hat, ears, robe, hands, and a face that never settles on a shape. Mirrored.
vec4 being(vec2 q, float id, float open, float talks){
  float t = time + id * 7.3, a, d; vec2 s = vec2(abs(q.x), q.y - .05 * sin(t * 1.9)), h, e;
  a = atan(s.y, s.x);
  d = length(s * vec2(1.06, 1.)) - .41 - .035 * sin(6. * a + t * 1.3) - .022 * sin(11. * a - t * 1.7);
  h = s - vec2(0., .27); h.x += .07 * sin(t * .9) * max(h.y, 0.);
  d = join(d, max(h.x * .9 + h.y * .43 - .33, -h.y), .08);
  d = join(d, length(s - vec2(0., 1.05)) - .085 - .02 * sin(t * 2.6), .05);
  e = turn(-.55 - .12 * sin(t * 2.2)) * (s - vec2(.38, .02)); d = join(d, max(abs(e.y) + e.x * .36 - .16, -e.x), .05);
  float hem = -1.02 + .1 * abs(fract(s.x * 3.6 + .5) - .5) * 2.;
  d = join(d, max(s.x - .16 + (s.y + .34) * .62, max(s.y + .3, hem - s.y)), .06);
  vec2 hand = vec2(.76, -.42 + .13 * sin(t * 2.1)), arm = s - vec2(.2, -.52), along = hand - vec2(.2, -.52);
  d = join(d, length(arm - along * clamp(dot(arm, along) / dot(along, along), 0., 1.)) - .045, .05); d = join(d, length(s - hand) - .085, .05);
  vec2 j = s - hand - vec2(.02, .27 + .05 * sin(t * 1.4)); float gem = length(j) - .13 - .03 * cos(5. * atan(j.y, j.x) + t * .8);
  vec3 c = dye(d * 1.5 - time * .05 + id * .19 + .07 * sin(8. * a + t * .7) + .12 * step(s.y, -.3));
  c *= .6 + .4 * smoothstep(.1, .45, abs(fract(d * 10. - time * .16) - .5) * 2.);
  if (gem < d) { d = gem; c = dye(gem * 4. - time * .07 + id * .3 + .5) * 1.1 + .25 * smoothstep(-.1, -.14, gem); }
  // Face
  float shut = 1. + 9. * smoothstep(.03, .0, abs(fract(t * .17) - .5));
  vec2 i = s - vec2(.165, .05), l = i - vec2(sign(q.x) * eye.x, eye.y) * .035; float white = length(i * vec2(1., .82 * shut)), iris = length(l);
  if (white < .125) { c = mix(vec3(.93, .95, 1.), dye(iris * 7. - time * .08 + id * .2), step(iris, .085)); c = mix(c, vec3(.01, .02, .12), step(iris, .044)); c = mix(c, vec3(1.), step(length(l - vec2(-.02, .025)), .014)); }
  else if (white < .15) c = vec3(.01, .02, .15);
  if (length(s - vec2(0., .27)) < .055) c = mix(vec3(1., .85, .5), vec3(1., .5, .55), .5 + .5 * sin(t));
  vec2 u = s - vec2(0., -.17); float gape = .3 + talks * (.55 + .45 * sin(time * 11.)), grin = max(length(u * vec2(1., 1.)) - .17, u.y); grin = max(grin, -u.y - .15 * gape - .02);
  if (grin < 0.) c = mix(vec3(.02, .02, .14), vec3(.95, .97, 1.), step(-.055, u.y) * step(.1, abs(fract(s.x * 13. + .5) - .5)));
  else if (grin < .02) c = vec3(.01, .02, .15);
  float in_ = smoothstep(.012, -.008, d);
  return vec4(c * in_ + dye(id * .19 + time * .03) * .4 * exp(-max(d, 0.) * 8.) * (1. - in_), in_) * open;
}
void main(){
  vec2 uv = gl_FragCoord.xy / size, p = (gl_FragCoord.xy - .5 * size) / min(size.x, size.y);
  vec3 c = vec3(0.); float r = length(p), rim = hole * 1.5 * (1. + .14 * sin(atan(p.y, p.x) * 5. + time * .7) + .06 * sin(atan(p.y, p.x) * 11. - time)), in_ = hole > 0. ? smoothstep(rim, rim - .06 - .1 * hole, r) : 0.;
  if (in_ < 1.) c = molten(uv, p);
  if (in_ > 0.) c = mix(c, walls(p), in_);
  c += vec3(.5, .65, 1.) * .5 * exp(-abs(r - rim) * 16.) * step(.001, hole) * (1. - hole);
  float soft = melt * melt * (1. - hole), sag = noise(vec2(p.x * 11., time * .16)) * .6 + noise(vec2(p.x * 29., 7. + time * .11)) * .4; // the words sag in columns
  vec4 w = texture2D(trail, uv + soft * vec2(.03 * (noise(p * 6. + vec2(0., time * .35)) - .5), .13 * sag * sag - .01));
  c = w.rgb + c * (1. - w.a);
  for (int i = 0; i < 6; i++) {
    if (awake[i] <= 0.) continue;
    vec2 q = turn(-elf[i].w) * (p - elf[i].xy) / elf[i].z; if (dot(q, q) > 2.6) continue;
    vec4 b = being(q, float(i), min(1., awake[i] * 2.), step(abs(speaker - float(i)), .1)); c = b.rgb + c * (1. - b.a);
  }
  c += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .06;
  gl_FragColor = vec4(c, 1.);
}`;

const build = (source) => {
  const p = gl.createProgram();
  for (const [kind, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, source]]) { const o = gl.createShader(kind); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p;
};
const programs = [build(follow), build(show)], at = new Map(); // compiled in the background while the page is still behaving
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const wordsT = texture(), backT = texture(); let trails = [], w = 0, h = 0, scale = 1, lost = false;
canvas.addEventListener('webglcontextlost', () => { lost = true; });
const fit = () => {
  w = canvas.width = Math.max(2, Math.round(innerWidth * scale)); h = canvas.height = Math.max(2, Math.round(innerHeight * scale));
  for (const t of trails) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); }
  trails = [0, 1].map(() => { const t = texture(), f = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; });
};
const start = () => Math.min(1, Math.sqrt(8e5 / (innerWidth * innerHeight)));
let paces = [], good;
return {
  canvas,
  get ok() { return !lost && (good ??= programs.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))); },
  fit() { scale = Math.min(scale, start()); fit(); },
  draw({ gap, melt, hole, time, flow, elves, eye, speaker }) {
    if (!w) { scale = start(); fit(); }
    paces.push(gap); // too slow for this device: draw fewer pixels
    if (paces.length === 45) { if (paces.sort((a, b) => a - b)[22] > .024 && scale > .3) { scale *= .75; fit(); } paces = []; }
    const beat = Math.min(3, gap * 60);
    gl.bindTexture(gl.TEXTURE_2D, wordsT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
    if (hole < 1 && back?.width) { gl.bindTexture(gl.TEXTURE_2D, backT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, back); }
    gl.viewport(0, 0, w, h);
    programs.forEach((p, i) => {
      gl.useProgram(p);
      const u = (name) => { const k = i + name; if (!at.has(k)) at.set(k, gl.getUniformLocation(p, name)); return at.get(k); };
      gl.uniform2f(u('size'), w, h); gl.uniform1f(u('time'), time); gl.uniform1f(u('melt'), melt); gl.uniform1f(u('hole'), hole); gl.uniform1i(u('page'), 0); gl.uniform1i(u('trail'), 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trails[i].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, i ? backT : wordsT);
      if (i) { gl.uniform1f(u('flow'), flow); gl.uniform1f(u('speaker'), speaker); gl.uniform1f(u('crowd'), elves[0].awake); gl.uniform2f(u('eye'), eye[0], eye[1]); gl.uniform4fv(u('elf'), elves.flatMap((e) => [e.x, e.y, e.size, e.lean])); gl.uniform1fv(u('awake'), elves.map((e) => e.awake)); } else gl.uniform1f(u('beat'), beat);
      gl.bindFramebuffer(gl.FRAMEBUFFER, i ? null : trails[1].f); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    trails.reverse();
  },
  end() { canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
};
};
