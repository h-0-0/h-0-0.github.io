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
uniform vec4 elf[6]; uniform vec2 eye; uniform float flow, speaker, crowd, seen, form; uniform float awake[6]; uniform sampler2D mirror;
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
  return c * (.3 + .6 * smoothstep(0., .75, r)) * (1. - .42 * crowd) + vec3(.5, .62, .95) * exp(-r * r * 46.);
}
// The angels: one great eye, wheels inside wheels with eyes all round them, six wings
// with an eye in every feather, and a ring of writing that keeps changing. Wheels and
// ball are worked out exactly where each line of sight meets them, so they are solid and
// turn in depth, without the cost of real 3D.
const vec3 GOLD = vec3(1., .8, .5), PEARL = vec3(.9, .94, 1.);
vec4 over(vec4 a, vec4 b){ return a + b * (1. - a.a); }
// One eye, flat: a unit from the middle to a corner. fine is how wide a pixel is there.
vec4 lidded(vec2 m, float open, vec2 look, float hue, float fine){
  if (abs(m.x) > 1.15 || abs(m.y) > .8) return vec4(0.);
  float e = abs(m.y) - .62 * max(0., 1. - m.x * m.x) * open, in_ = smoothstep(fine, -fine, e) * step(abs(m.x), 1.);
  vec2 i = m - look * .2; float r = length(i), a = atan(i.y, i.x);
  vec3 c = PEARL * (1. - .5 * smoothstep(-.3, 0., e)), iris = dye(hue + r * .8) * (.5 + .8 * (.5 + .5 * sin(a * 19. + 3. * sin(a * 4. + hue * 9.))) * smoothstep(.15, .4, r)) + GOLD * .5 * smoothstep(.09, 0., abs(r - .25));
  c = mix(c, iris, smoothstep(.45 + fine, .45 - fine, r)); c *= 1. - .75 * smoothstep(.07 + fine, 0., abs(r - .46)); c = mix(c, vec3(0., .01, .07), smoothstep(.2 + fine, .2 - fine, r));
  c += .9 * smoothstep(.1 + fine, .03, length(i - vec2(-.13, .15)));
  float rim = smoothstep(.1 + fine, 0., abs(e)) * step(abs(m.x), 1.08);
  return over(vec4(mix(GOLD, PEARL, .4), 1.) * rim * .9, vec4(c, 1.) * in_);
}
vec4 wing(vec2 s, float i, float t, float open, float id, float px){
  float beat_ = sin(t * .62 - i * .9), far = (1.3 - .1 * i) * open, wide = (i < .5 ? .47 : .4) * (.25 + .75 * open); vec4 o = vec4(0.);
  vec2 p = s - vec2(.08, .1 - .1 * i); p.x *= 1.1 + .13 * beat_; p = turn(-(i < .5 ? 1.06 : i < 1.5 ? .1 : -.92) - .09 * beat_) * p;
  float r = length(p), f = atan(p.y, p.x) - (i < 1.5 ? .34 : -.26) * r * r + .06 + .05 * r * sin(r * 5. - t * 1.2);
  if (r > far * 1.12 || abs(f) > wide * 1.1) return o;
  for (int k = 0; k < 3; k++) { // long feathers behind, short ones in front
    float n = float(k), many = 17. - 3. * n, u = (f / wide * .5 + .5) * many + .5 * mod(n, 2.), row = floor(u), side = (fract(u) - .5) * 2.; if (row < 0. || row >= many) continue;
    float v = (row + .5) / many * 2. - 1., len = far * (1. - .25 * n) * (1. - .36 * v * v + .1 * v + .02 * sin(row * 2.7 + t * .9)), half_ = r * wide / many;
    float edge = r - len * (1. - .1 * side * side * side * side - .05 * side * side), in_ = smoothstep(px * 1.5, -px * 1.5, edge) * smoothstep(.12, .26, r); if (in_ <= 0.) continue;
    float shaft = smoothstep(.12 + px / half_, 0., abs(side)), barb = .5 + .5 * sin((r + abs(side) * half_ * .9) * 210.) * clamp(.006 / px - .3, 0., 1.), glow = smoothstep(-.3, 0., edge);
    vec3 c = dye(id * .19 + r * .5 + v * .1 - time * .02 + n * .12 + .24) * (.5 + .5 * barb) * (.4 + .6 * smoothstep(1., .55, abs(side))); c = mix(c, PEARL, .22 * shaft + .07 * n); c += GOLD * .45 * glow * glow * (1. - abs(side)) + mix(GOLD, PEARL, .5) * .5 * smoothstep(px * 2.5 + .006, 0., abs(edge));
    float a = in_ * (.5 + .17 * n) * (1. - .35 * smoothstep(.4, 1., r)); c *= in_ * (.72 + .1 * n); vec2 m = vec2((r - len * .88) / .07, side * half_ / .07);
    if (n < 1. && mod(row, 2.) < .5) { vec4 y = lidded(m, clamp(.55 + .75 * sin(t * .5 + row * 1.7 + i * 2.), 0., 1.), vec2(.3 * sin(t * .4 + row), .2), id * .23 + v * .3 + .35, px / .07) * in_; c = y.rgb + c * (1. - y.a); a = y.a + a * (1. - y.a); }
    else c += mix(GOLD, dye(id * .23 + v * .3 + .45), .5) * in_ * (smoothstep(.75, .1, length(m * vec2(.8, 1.3))) * .55 + .5 * smoothstep(.16, .0, abs(length(m * vec2(.8, 1.3)) - .62)));
    o = over(vec4(c, a), o);
  }
  return o;
}
// A wheel: a band standing on its edge, tumbling. Far side or near side.
vec4 wheel(vec3 ro, vec3 rd, float i, float t, float open, float id, float px, float nearer){
  float R = (.47 + .17 * i) * open, w = .05 + .008 * i; float x = t * (.23 - .05 * i) + i * 2.1 + id, y = t * (.17 + .04 * i) + i * 1.3;
  mat2 A = turn(x), B = turn(y); vec3 o = ro, d = rd; o.yz = A * o.yz; d.yz = A * d.yz; o.xz = B * o.xz; d.xz = B * d.xz;
  float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), h = b * b - a * (dot(o.xy, o.xy) - R * R); if (h <= 0.) return vec4(0.);
  float k = (-b + (nearer > .5 ? -1. : 1.) * sqrt(h)) / a; vec3 q = o + d * k; if ((ro + rd * k).z * (nearer - .5) < 0.) { k = (-b + (nearer > .5 ? 1. : -1.) * sqrt(h)) / a; q = o + d * k; if ((ro + rd * k).z * (nearer - .5) < 0. || abs(q.z) > w * 1.1) return vec4(0.); }
  float facing = abs(dot(normalize(vec3(q.xy, 0.)), d)), soft = px / max(facing, .12), v = q.z / w, in_ = smoothstep(1. + soft / w, 1. - soft / w, abs(v)); if (in_ <= 0.) return vec4(0.);
  float many = 14. + 4. * i, u = (atan(q.y, q.x) / 6.2832 + .5) * many + t * .12 * (mod(i, 2.) * 2. - 1.), cell = floor(mod(u, many)), half_ = 3.1416 * R / many; vec2 m = vec2((fract(u) - .5) * 2. / .84, q.z / (half_ * .84));
  float line = smoothstep(.12 + soft / w, 0., abs(abs(v) - .9)) + .6 * smoothstep(.1 + soft / w, 0., abs(abs(v) - .7)), pearl = smoothstep(.2, .1, length(vec2((abs(m.x) - 1.16) * half_ * .84, q.z) / w) - .1);
  vec3 c = dye(id * .19 + i * .21 + v * .1 + .1 * sin(u * .7) - time * .02) * .45 * (.35 + .65 * facing) + GOLD * line * (.45 + .55 * facing) + PEARL * pearl * .8;
  vec4 ball = lidded(m, clamp(.62 + .7 * sin(cell * 1.31 - t * .8), 0., 1.), vec2(.7 * eye.x, .5 * eye.y), id * .23 + i * .27 + .3, soft / half_);
  c = ball.rgb * (.45 + .55 * facing) + c * (1. - ball.a); return vec4(c * (nearer > .5 ? 1. : .55), 1.) * in_ * mix(.6, .86 - .62 * smoothstep(.24, .12, length((ro + rd * k).xy)), nearer);
}
// A calm face, modelled from soft mounds and drawn in lines of light, with a third eye.
float lump(vec2 p, vec2 at, vec2 wide){ p = (p - at) / wide; return exp(-dot(p, p)); }
float relief(vec2 p, float say){
  float x = abs(p.x), jaw = .72 - .27 * smoothstep(.1, -1., p.y) - .05 * smoothstep(.3, 1., p.y); vec2 s = vec2(x, p.y);
  float h = .8 * sqrt(max(0., 1. - pow(x / jaw, 2.2) - pow(abs(p.y), 2.4)));
  h -= .15 * lump(s, vec2(.29, .1), vec2(.17, .1)); h += .1 * lump(s, vec2(.29, .08), vec2(.13, .075)); // sockets, and the eyes in them
  h += .045 * exp(-pow((p.y - .3 + .9 * (x - .3) * (x - .3)) / .055, 2.)) * smoothstep(.62, .3, x) * smoothstep(.02, .14, x); // brow
  h += .13 * exp(-pow(x / (.055 + .045 * smoothstep(.1, -.2, p.y)), 2.)) * smoothstep(-.3, -.2, p.y) * smoothstep(.36, -.1, p.y) + .05 * lump(s, vec2(.085, -.21), vec2(.05, .045)); // nose
  h += .05 * lump(s, vec2(.4, -.16), vec2(.2, .16)) - .04 * lump(s, vec2(.24, -.4), vec2(.1, .16)); // cheeks
  float smile = -.49 + .16 * x * x, wide = smoothstep(.25, .1, x); h += wide * (.085 * exp(-pow((p.y - smile - .05 - .02 * say) / .045, 2.)) + .11 * exp(-pow((p.y - smile + .065 + .05 * say) / .06, 2.)) - (.07 + .16 * say) * exp(-pow((p.y - smile + .015 * say) / (.014 + .04 * say), 2.)));
  return h + .06 * lump(s, vec2(0., -.79), vec2(.14, .1)) + .03 * lump(s, vec2(0., .55), vec2(.09, .12));
}
vec4 visage(vec2 p, float id, float say, float open, vec2 look, float px){
  if (abs(p.x) > .82 || abs(p.y) > 1.06) return vec4(0.);
  float x = abs(p.x), jaw = .72 - .27 * smoothstep(.1, -1., p.y) - .05 * smoothstep(.3, 1., p.y), out_ = 1. - pow(x / jaw, 2.2) - pow(abs(p.y), 2.4), in_ = smoothstep(0., px * 3. + .03, out_); if (in_ <= 0.) return vec4(0.);
  const float e = .012; float h = relief(p, say); vec3 n = normalize(vec3(h - relief(p + vec2(e, 0.), say), h - relief(p + vec2(0., e), say), e * .9));
  float lit = max(0., dot(n, normalize(vec3(-.45, .6, .65)))), back = max(0., dot(n, normalize(vec3(.8, -.3, .3)))), rim = pow(1. - n.z, 2.);
  vec3 c = dye(id * .17 + h * .35 + n.x * .12 - time * .02) * (.12 + .75 * lit) + dye(id * .17 + .45) * back * .35 + mix(GOLD, PEARL, .3) * (.55 * pow(lit, 14.) + .4 * rim);
  // Lines that follow the shape of it, and finer ones across them.
  float fine = clamp(.02 / px - .2, 0., 1.), lines = abs(fract(h * 11. - time * .12) - .5) * 2., across = abs(fract(atan(p.x, p.y + .1) * 9.55 + .3 * sin(h * 16. - time * .5)) - .5) * 2.;
  c += mix(GOLD, PEARL, .5 + .5 * n.y) * fine * (.5 * smoothstep(.24, .0, lines) + .28 * smoothstep(.16, 0., across) * smoothstep(1., .3, abs(p.y))) * (.35 + .65 * lit);
  vec2 s = vec2(x - .29, p.y - .085 - .16 * (x - .29)) / .195; vec2 way = vec2(look.x * sign(p.x), look.y); vec4 y = lidded(s, open, way, id * .23 + .3, px / .195); c = y.rgb * 1.15 + c * (1. - y.a);
  y = lidded((p - vec2(0., .56)).yx / .15, .85 * smoothstep(.1, .8, open + .2 * sin(time * .6 + id)), look.yx * .6, id * .23 + .7, px / .15); c = y.rgb * 1.2 + c * (1. - y.a); // a third, upright
  return vec4(c, 1.) * in_;
}
vec4 angel(vec2 q, float id, float open, float talks, float px, bool person){
  float t = time + id * 7.3, r = length(q), a = atan(q.x, q.y), R = .27 * (.25 + .75 * open) * (1. + .02 * sin(t * 1.1) + .3 * seen), pulse = talks * (.5 + .5 * sin(time * 8.)); vec2 s = vec2(abs(q.x), q.y);
  // Light streaming out behind.
  vec2 dir = q / max(r, .001); float streak = noise(dir * 6. + t * .09) * noise(dir * 15. - t * .06); vec3 light = mix(GOLD, dye(id * .19 + a * .16 + time * .02), .55) * (exp(-r * 3.) * .8 + 2.2 * streak * exp(-r * 1.7) * smoothstep(1.35, .4, r)) * open; vec4 o = vec4(0.);
  if (r > R) { o = over(wing(s, 1., t, open, id, px), o); o = over(wing(s, 2., t, open, id, px), o); o = over(wing(s, 0., t, open, id, px), o); }
  o.rgb *= .45 + .55 * smoothstep(.2, .62, r); // the wheels stand in front of them
  // Writing.
  float w = (r - .375 * open - .012 * pulse) / .042, spin = (a / 6.2832 + t * .012) * 44.; if (abs(w) < 1. && open > .5) { vec2 g = vec2(fract(spin) * 4., (w * .5 + .5) * 4.), z = floor(g); float ink_ = step(z.x, 2.5) * step(.5, z.y) * step(.48, hash(z + vec2(floor(spin), floor(t * .5 + hash(vec2(floor(spin), id)) * 9.)) * 7.)); o = over(vec4(mix(GOLD, PEARL, .5 + .5 * pulse), 1.) * ink_ * .85, o); }
  vec3 ro = vec3(0., 0., 4.), rd = normalize(vec3(q, -4.)); mat2 yaw = turn(.22 * eye.x + .1 * sin(t * .3)), nod = turn(.16 * eye.y + .08 * sin(t * .23)); ro.xz = yaw * ro.xz; rd.xz = yaw * rd.xz; ro.yz = nod * ro.yz; rd.yz = nod * rd.yz;
  o = over(wheel(ro, rd, 2., t, open, id, px, 0.), o); o = over(wheel(ro, rd, 1., t, open, id, px, 0.), o); o = over(wheel(ro, rd, 0., t, open, id, px, 0.), o);
  if (!person && r < R * 1.5) {
    float lash = smoothstep(.75, 1., abs(sin(a * 17. + .6 * sin(a * 3. + t * .4)))) * smoothstep(R * (1.42 + .06 * sin(a * 5. + t)), R * .98, r); o = over(vec4(mix(GOLD, PEARL, .4), 1.) * lash * .7, o);
  }
  if (!person && r < R + px) {
    vec3 n = vec3(q / R, 0.); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy))); vec3 b = n; b.xz = turn(-.5 * eye.x - .06 * sin(t * .9)) * b.xz; b.yz = turn(-.42 * eye.y - .05 * sin(t * .7 + 1.)) * b.yz;
    float d = length(b.xy), ang = atan(b.y, b.x); vec2 way = b.xy / max(d, .001); float fibre = noise(way * 13. + d * 1.5) * .6 + noise(way * 31. - d * 3.) * .4, inner = .2 + .26 * seen + .02 * sin(t * .8) + .03 * pulse;
    float vein = smoothstep(.05, 0., abs(noise(b.xy * 7. + 3.) - .5)) * smoothstep(.55, .9, d); vec3 c = mix(PEARL, vec3(.85, .2, .4), .45 * vein + .15 * smoothstep(.6, 1., d));
    vec3 iris = mix(dye(id * .17 + d * 1.3 + fibre * .28 - time * .025 + .12), GOLD, .55 * smoothstep(.12, 0., d - inner - .05 * fibre)) * (.35 + 1.25 * fibre * smoothstep(inner - .05, .5, d) + .25); iris += PEARL * .3 * pow(fibre, 4.) * 2.;
    c = mix(c, iris, smoothstep(.6, .57, d)); c *= 1. - .8 * smoothstep(.07, 0., abs(d - .59));
    // What it sees: the visitor, if they have let it, or else a small night sky.
    vec2 back = b.xy / inner; float bulge = dot(back, back); vec3 sky = vec3(0., .008, .05) + PEARL * step(.985, hash(floor(back * 14.) + 3.)) * .6; if (seen > 0.) sky = mix(sky, texture2D(mirror, .5 + vec2(-back.x, back.y) * (.36 + .12 * bulge)).rgb * (1. - .45 * bulge), seen);
    c = mix(c, sky, smoothstep(inner + .012, inner - .012, d)); c *= mix(.35 + .75 * max(0., dot(n, normalize(vec3(-.25, .55, .75)))), 1.1, seen * smoothstep(inner + .012, inner - .012, d)); c += .85 * smoothstep(.13, .07, length(n.xy - vec2(-.2, .3))) + .25 * smoothstep(.07, .03, length(n.xy - vec2(.22, -.26)));
    // Lids, engraved, closing slowly now and then.
    float blink = open * (1. - .97 * smoothstep(.028, .006, abs(fract(t * .085 + .3) - .5))), gap = abs(n.y + .05 * n.x * n.x) - .8 * blink * (1. - .5 * n.x * n.x), lid = smoothstep(-px / R, px / R, gap); c *= 1. - .5 * smoothstep(-.22, 0., gap);
    float engraved = abs(fract(gap * 7. - t * .05 + .12 * sin(n.x * 14. + t * .3)) - .5) * 2.; vec3 skin = dye(id * .17 + .5 + gap * .5 + n.x * .1 - time * .02) * (.35 + .6 * max(0., dot(n, normalize(vec3(-.3, .6, .7))))) + GOLD * (.7 * smoothstep(.25, 0., engraved) + smoothstep(.05, .0, gap)) * (.4 + .6 * n.z);
    c = mix(c, skin, lid); c += mix(GOLD, PEARL, .5) * .5 * pow(1. - n.z, 3.); o = over(vec4(c, 1.) * smoothstep(R + px, R - px, r), o);
  }
  o = over(wheel(ro, rd, 0., t, open, id, px, 1.), o); o = over(wheel(ro, rd, 1., t, open, id, px, 1.), o); o = over(wheel(ro, rd, 2., t, open, id, px, 1.), o);
  if (person) { // flames for hair, and the face in front of everything
    vec2 k = q / vec2(.33, .42) - vec2(0., .06); float d = length(k); vec2 curl = turn(d * .7 * (noise(q * 5. - dir * t * .5) - .5) * 2.4) * dir; float lick = .6 * noise(curl * 5. + d * 1.6 - t * .5) + .4 * noise(curl * 13. - d + t * .3), flame = smoothstep(.3, .9, lick + .8 - abs(d - 1.) * 2.1) * open;
    o = over(vec4(mix(dye(id * .19 + lick * .4 + d * .2 - time * .03), GOLD, .4) * (.3 + .9 * lick), 1.) * flame * .8, o);
    vec4 v = visage(turn(.05 * sin(t * .5)) * q / (.42 * (.2 + .8 * open)), id, talks * (.35 + .35 * sin(time * 9.) * sin(time * 5.3)), open * (1. - .95 * smoothstep(.02, .004, abs(fract(t * .11) - .5))), eye * .9, px / .42); o = over(v, o);
  }
  return vec4(o.rgb + light * (1. - .72 * o.a) * (person ? 1. : smoothstep(R * .9, R * 1.15, r)), o.a) * smoothstep(0., .25, open);
}
// One face, and behind it the same face again and again, coming outwards for ever.
vec4 faces(vec2 q, float id, float open, float talks, float px){
  float t = time + id * 5.1, r = length(q), a = atan(q.x, q.y); vec4 o = vec4(0.); vec3 light = mix(GOLD, dye(id * .17 + a * .16 + time * .02), .5) * (.7 * exp(-r * 2.6) + 1.6 * noise(q / max(r, .001) * 6. + t * .09) * noise(q / max(r, .001) * 14. - t * .06) * exp(-r * 1.4)) * open;
  // Rings of faces, each ring larger than the last and all growing: the same picture for ever.
  const float N = 9., STEP = .62; float z = log(max(r, .001) / .62) / STEP - t * .06, ring = floor(z), f = (fract(z) - .5) * STEP, turn_ = (a / 6.2832 + .5 * mod(ring, 2.) / N + t * .006 * (mod(ring, 2.) * 2. - 1.)) * N, u = (fract(turn_) - .5) * 6.2832 / N; float who = hash(vec2(floor(mod(turn_, N)), mod(ring, 64.)));
  vec2 m = vec2(sin(u), cos(u) * 1.) * exp(f); m.y -= 1.03; m /= .3; float reach = smoothstep(.42, .6, r) * smoothstep(1.35 * open, .8 * open, r);
  if (reach > 0.) { vec4 v = visage(m, id + who * 3. + ring * .3, 0., clamp(.5 + .9 * sin(t * .4 + who * 40.), 0., 1.), vec2(0.), px / (r * .3)); o = v * reach * mix(1., .75, smoothstep(.6, 1.2, r));
    float petal = abs(length(m * vec2(1.02, .84)) - 1.05), edge = smoothstep(.5, .36, abs(fract(z) - .5)), lace = (smoothstep(.07, 0., petal) + .5 * smoothstep(.05, 0., abs(petal - .14))) * edge; o.rgb += mix(GOLD, dye(who + time * .03), .5) * lace * reach * .6 * (1. - v.a); o.a = max(o.a, .55 * reach * edge * smoothstep(1.3, 1., length(m * vec2(1.02, .84)))); }
  // A halo of flame between them and the face.
  vec2 dir = q / max(r, .001), curl = turn(r * 1.4 * (noise(q * 4.5 - dir * t * .5) - .5) * 2.4) * dir; float lick = .6 * noise(curl * 5. + r * 3. - t * .5) + .4 * noise(curl * 13. - r * 2. + t * .3), flame = smoothstep(.3, .85, lick + .55 - abs(r - .5) * 4.2) * open; o = over(vec4(mix(dye(id * .17 + lick * .4 + r - time * .03), GOLD, .5) * (.35 + .9 * lick), 1.) * flame * .8, o);
  float sway = .05 * sin(t * .5); vec4 v = visage(turn(sway) * q / (.5 * (.2 + .8 * open)) / (1. + .015 * sin(t * 1.1)), id, talks * (.35 + .35 * sin(time * 9.) * sin(time * 5.3)), open * (1. - .95 * smoothstep(.02, .004, abs(fract(t * .11) - .5))), eye * .9, px / .5); o = over(v, o);
  return vec4(o.rgb + light * (1. - .8 * o.a), o.a) * smoothstep(0., .25, open);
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
    vec2 q = turn(-elf[5 - k].w) * (p - elf[5 - k].xy) / elf[5 - k].z; float far = dot(q, q); if (far > 2.2) continue;
    float near = smoothstep(2.2, 1.5, far), who = float(5 - k);
    float open = smoothstep(0., 1., awake[5 - k]), talks = step(abs(speaker - who), .1), px = 1. / (min(size.x, size.y) * elf[5 - k].z); vec4 b = (form < 1.5 ? angel(q, who, open, talks, px, form > .5) : faces(q, who, open, talks, px)) * near; c = b.rgb + c * (1. - b.a);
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
const wordsT = texture(), backT = texture(), mirrorT = texture(), face = document.createElement('canvas'), brush = face.getContext('2d'); face.width = face.height = 256; let seen = 0; let trails = [], w = 0, h = 0, scale = 1, lost = false;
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
  draw({ gap, soft, melt, hole, time, flow, angels, eye, speaker, mirror, form = 0 }) {
    if (!w) { scale = start(); fit(); }
    paces.push(gap); // too slow for this device: draw fewer pixels
    if (paces.length === 45) { if (paces.sort((a, b) => a - b)[22] > .024 && scale > .3) { scale *= .75; fit(); } paces = []; }
    const beat = Math.min(3, gap * 60);
    gl.bindTexture(gl.TEXTURE_2D, wordsT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
    if (hole < 1 && back?.width) { gl.bindTexture(gl.TEXTURE_2D, backT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, back); }
    // The visitor's own camera, if they have said yes to it. It goes from the camera to the screen and nowhere else.
    if (mirror?.videoWidth) { const { videoWidth: vw, videoHeight: vh } = mirror, m = Math.min(vw, vh); brush.drawImage(mirror, (vw - m) / 2, (vh - m) / 2, m, m, 0, 0, 256, 256); gl.bindTexture(gl.TEXTURE_2D, mirrorT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face); seen = Math.min(1, seen + gap * .5); } else seen = Math.max(0, seen - gap);
    gl.viewport(0, 0, w, h);
    programs.forEach((p, i) => {
      gl.useProgram(p);
      const u = (name) => { const k = i + name; if (!at.has(k)) at.set(k, gl.getUniformLocation(p, name)); return at.get(k); };
      gl.uniform2f(u('size'), w, h); gl.uniform1f(u('time'), time); gl.uniform1f(u('melt'), melt); gl.uniform1f(u('hole'), hole); gl.uniform1i(u('page'), 0); gl.uniform1i(u('trail'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mirrorT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trails[i].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, i ? backT : wordsT);
      if (i) { gl.uniform1f(u('flow'), flow); gl.uniform1f(u('speaker'), speaker); gl.uniform1f(u('crowd'), angels[0].awake); gl.uniform1i(u('mirror'), 2); gl.uniform1f(u('seen'), seen); gl.uniform1f(u('form'), form); gl.uniform2f(u('eye'), eye[0], eye[1]); gl.uniform4fv(u('elf'), angels.flatMap((e) => [e.x, e.y, e.size, e.lean])); gl.uniform1fv(u('awake'), angels.map((e) => e.awake)); } else { gl.uniform1f(u('beat'), beat); gl.uniform1f(u('soft'), soft); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, i ? null : trails[1].f); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    trails.reverse();
  },
  end() { canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
};
};
