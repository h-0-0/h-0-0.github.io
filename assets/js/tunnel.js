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
uniform float beat, soft;
void main(){
  vec2 uv = gl_FragCoord.xy / size, wide = vec2(size.x / size.y, 1.), from = uv, c = (uv - .5) * wide;
  float n = noise(vec2(uv.x * wide.x * 16., time * .1)), m = noise(vec2(uv.x * wide.x * 47. + 9., time * .06));
  from.y += beat * melt * (.0012 + .03 * n * n * m * m); from.x += beat * melt * .0011 * sin(uv.y * 17. + time * 1.1 + n * 6.);
  from = mix(from, .5 + turn(.006 * beat) * c * (1. - .022 * beat) / wide, hole);
  vec4 old = max(texture2D(trail, from) * (1. - mix(mix(.05, .012, melt), .05, hole) * beat) - mix(.004, .0022, melt), 0.);
  old.rgb = mix(old.rgb, old.a * dye(.12 + time * .03 + length(c) * .5 + n * .2), .05 * beat);
  vec4 now = texture2D(page, uv);
  // Fast words smear and melting ones ooze, which also stops a crowd of them flickering.
  float quick = mix(mix(1., .16, soft), 1., hole * hole);
  gl_FragColor = mix(old, now + old * (1. - now.a), 1. - pow(1. - quick, beat));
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
// The elves. Everything soft is one skin: a head, a body that trails off into a tail,
// three pairs of arms and two of feelers, melted together, mirrored, and never still.
// Returns how far a point is outside the skin (negative inside).
float skin(vec2 q, float t, float id){
  q += .045 * sin(q.yx * 3.3 + t * vec2(.8, 1.)) + .016 * sin(q.yx * 8.5 - t * vec2(1.5, 1.2) + id);
  float x = sqrt(q.x * q.x + .0006), y = q.y, turnover = .5 + .5 * sin(t * .27), d, k, w;
  vec2 h = vec2(x * (1.32 - (.75 + .3 * turnover) * (y - .3)), (y - .3) * .86); d = length(h) - .265 - .02 * sin(t * .9); // wide above, narrow below
  d = join(d, length(vec2(x - .13, (y - .44) * 1.2)) - .085 - .03 * turnover, .16); // brows
  float down = clamp(-y - .02, 0., 1.25), sway = (.02 + .16 * down) * sin(down * 4.2 - t * 1.1) * smoothstep(.2, 1., down); // the tail is the one thing that isn't mirrored
  d = join(d, max(abs(q.x - sway) - .055 - .13 * exp(-pow((down - .28) * 4.2, 2.)) - .05 * exp(-pow((down - .72) * 6., 2.)), max(y - .1, -1.2 - y)) + .05 * smoothstep(.75, 1.25, down), .12);
  for (int i = 0; i < 3; i++) {
    float n = float(i); w = clamp(x / (1.12 - .14 * n), 0., 1.);
    k = -.16 - .15 * n + x * (.52 - .62 * n) + (.03 + .17 * w) * sin(x * (6.4 - n) - t * (1.25 + .22 * n) + n * 1.9);
    d = join(d, max(abs(y - k) * .72 - .052 * (1. - w) - .004 - .02 * smoothstep(.12, 0., abs(w - .93)), x - 1.12 + .14 * n), .085);
    if (i < 2) { w = clamp((y - .55) / (.57 - .16 * n), 0., 1.); k = .06 + .12 * n + w * (.12 + .3 * n) + .11 * w * sin(y * 7. - t * 1.5 + n * 2.2); d = join(d, max(abs(x - k) * .8 - .024 * (1. - w) - .005 - .022 * smoothstep(.13, 0., abs(w - .9)), max(.52 - y, y - 1.12 + .16 * n)), .045); }
  }
  return d;
}
vec4 being(vec2 q, float id, float open, float talks){
  float t = time + id * 7.3, shut = (1. - open) * .42; vec4 o = vec4(0.);
  // Behind the head, a crown of petals that opens and folds, an eye in each.
  vec2 c = vec2(abs(q.x), q.y - .3); float a = atan(c.x, c.y), r = length(c) / max(open, .05), glow = 0.;
  for (int i = 0; i < 2; i++) {
    float n = float(i), many = 7. + 4. * n + sin(t * .19 + n), u = a * many / 3.1416 + .12 * sin(r * 7. - t * .8), leaf = abs(fract(u) - .5) * 2., far = .84 - .22 * n + .06 * sin(t * .7 + n * 2.) + .03 * sin(floor(u) * 2.4 + t);
    float edge = r / far - 1. + .34 * leaf * leaf + .1 * leaf, in_ = smoothstep(.02, -.03, edge) * smoothstep(3.1, 2.2, a);
    if (in_ <= 0.) continue;
    float spot = length(vec2(leaf * .8 * r, (r - far * .76) * 1.5)), vein = .5 + .5 * sin(r * 46. - leaf * 9. - t * .9);
    vec3 p = dye(r * .8 - time * .035 + id * .17 + n * .3 + leaf * .13) * (.62 + .4 * vein * (1. - leaf)) + vec3(.4, .55, .9) * .5 * smoothstep(.07, 0., abs(edge + .05));
    p = mix(p, dye(spot * 6. - time * .06 + id * .3 + .4), smoothstep(.13, .115, spot)); p = mix(p, vec3(.01, .015, .12), smoothstep(.055, .045, spot));
    float solid = in_ * (.62 + .25 * n); o = vec4(mix(o.rgb, p, solid), o.a + solid * (1. - o.a));
  }
  o.rgb *= o.a > 0. ? 1. : 0.; vec3 under = o.rgb; float cover = o.a;
  float d = skin(q, t, id) + shut, e = .012; if (d > .2) return vec4(under * cover, cover) * open;
  if (d < .02) {
    // Light it as if it were round: the slope of the distance is the slope of the skin.
    vec2 g = vec2(skin(q + vec2(e, 0.), t, id), skin(q + vec2(0., e), t, id)) + shut - d; g /= max(length(g), .0001);
    float high = clamp(-d / .115, 0., 1.), round_ = sqrt(high * (2. - high)); vec3 n = normalize(vec3(g * (1. - round_), .22 + round_));
    vec2 s = vec2(abs(q.x), q.y); float flow_ = noise(s * 5. + vec2(0., t * .25)) + .5 * noise(s * 11. - t * .2), line = abs(fract(flow_ * 3.4 - d * 5. - t * .07) - .5) * 2.;
    vec3 k = dye(n.x * .16 + n.y * .3 + flow_ * .24 + high * .22 - time * .03 + id * .19) * (.42 + .95 * max(0., dot(n, vec3(-.35, .62, .7))));
    k = max(mix(vec3(dot(k, vec3(.33))), k, 1.3), 0.);
    k *= .62 + .38 * smoothstep(.0, .3, line); k += vec3(.5, .7, 1.) * .5 * pow(1. - n.z, 2.) + vec3(.95, .97, 1.) * .75 * pow(max(0., dot(n, normalize(vec3(-.3, .55, .8)))), 26.);
    // Eyes: two long ones, tilted, and one standing up between the brows. They look at the pointer and close now and then.
    float lid = smoothstep(.035, 0., abs(fract(t * .13) - .5));
    for (int i = 0; i < 2; i++) {
      bool third = i == 1; vec2 m = third ? vec2(q.x, q.y - .5).yx : turn(-.42) * (s - vec2(.128, .315)); float big = third ? .62 : 1., offset = mix(.1, .158, third ? .35 + .35 * sin(t * .4) : lid) * big, R = .16 * big;
      float almond = max(length(m - vec2(0., offset)), length(m + vec2(0., offset))) - R; if (almond > .025) continue;
      vec2 look = third ? vec2(eye.y, eye.x) * .012 : vec2(eye.x * sign(q.x), eye.y) * .03; float iris = length(m - look) / big, slit = length((m - look) * (third ? vec2(.6, 2.) : vec2(2.1, .75))) / big;
      vec3 ball = mix(dye(iris * 8. - time * .07 + id * .23 + .35) * 1.15 + .12 * sin(atan(m.y - look.y, m.x - look.x) * 22.) * smoothstep(.02, .06, iris), vec3(.02, .02, .13), smoothstep(.052, .072, iris) * .75);
      ball = mix(ball, vec3(0., .005, .06), smoothstep(.034, .024, slit)); ball += vec3(.9, .95, 1.) * smoothstep(.02, .008, length(m - look - vec2(-.022, .024) * big));
      k = mix(k, vec3(.01, .015, .13), smoothstep(.025, .008, almond)); k = mix(k, ball, smoothstep(.003, -.004, almond));
    }
    // A mouth that is only a line until it sings.
    float sing = talks * (.5 + .5 * sin(time * 9.)) * .035, lip = abs(q.y - .115 - s.x * s.x * 1.6) - .006 - sing * smoothstep(.1, 0., s.x);
    if (s.x < .1) k = mix(k, mix(vec3(.01, .01, .1), vec3(1., .8, .9), step(.004, sing) * smoothstep(-.004, -.02, lip)), smoothstep(.006, 0., lip) * smoothstep(.1, .07, s.x));
    float solid = smoothstep(.008, -.008, d) * mix(.8, .97, high); under = mix(under * cover, k, solid); cover = solid + cover * (1. - solid);
  } else under *= cover;
  // What it is holding out: a small thing that keeps turning into another.
  vec2 j = vec2(q.x, q.y + .3 + .03 * sin(t * 1.3)); float ja = atan(j.y, j.x) + t * .3, jr = length(j), gem = jr - .1 - .028 * sin(ja * 3. + t) * sin(ja * 5. - t * 1.4);
  vec3 jewel = dye(jr * 7. + .1 * sin(ja * 6.) - time * .09 + id * .3) * 1.15 + .4 * pow(max(0., 1. - jr / .1), 3.); float held = smoothstep(.006, -.006, gem) * step(.6, open);
  under = mix(under, jewel, held); cover = max(cover, held);
  glow = exp(-max(d, 0.) * 11.) * .34 * (1. - cover) + exp(-max(gem, 0.) * 16.) * .3 * open;
  return vec4(under + dye(id * .19 + time * .03 + .15) * glow, cover) * open;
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
  for (int k = 0; k < 6; k++) { // the big one last, in front
    if (awake[5 - k] <= 0.) continue;
    vec2 q = turn(-elf[5 - k].w) * (p - elf[5 - k].xy) / elf[5 - k].z; if (abs(q.x) > 1.25 || abs(q.y) > 1.32) continue;
    float near = smoothstep(1.25, 1.1, abs(q.x)) * smoothstep(1.32, 1.2, abs(q.y)), who = float(5 - k);
    vec4 b = being(q, who, smoothstep(0., 1., awake[5 - k]), step(abs(speaker - who), .1)) * near; c = b.rgb + c * (1. - b.a);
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
  draw({ gap, soft, melt, hole, time, flow, elves, eye, speaker }) {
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
      if (i) { gl.uniform1f(u('flow'), flow); gl.uniform1f(u('speaker'), speaker); gl.uniform1f(u('crowd'), elves[0].awake); gl.uniform2f(u('eye'), eye[0], eye[1]); gl.uniform4fv(u('elf'), elves.flatMap((e) => [e.x, e.y, e.size, e.lean])); gl.uniform1fv(u('awake'), elves.map((e) => e.awake)); } else { gl.uniform1f(u('beat'), beat); gl.uniform1f(u('soft'), soft); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, i ? null : trails[1].f); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    trails.reverse();
  },
  end() { canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
};
};
