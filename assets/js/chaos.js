// Just for fun: what happens when the privacy budget runs out. Epsilon climbs slowly,
// and the page gets worse with it: letters flicker, words slip, come loose, bump into
// each other and leak letters, gravity arrives and then stops making sense, words break
// up, and once the budget is gone it keeps building. Clicking costs budget too.
// The page itself is never changed: this moves copies of the words on a layer on top,
// hides the originals with a highlight, and takes it all away again afterwards.
// Fetched only when someone asks for it.
(() => {
const HEX = '0123456789ABCDEF', RED = '#ff6b7d', DECADE = 18; // seconds for epsilon to grow tenfold
const root = document.documentElement, pick = (list) => list[Math.floor(Math.random() * list.length)], spread = (n) => (Math.random() - .5) * 2 * n;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let running = false;

const css = `
.chaos.lit{--bg:#04103f;--ink:#fff;--soft:#dbe6ff;--head:#fff;--link:#fff;--line:#ffffff59}
.chaos a,.chaos button{text-decoration:none!important}
::highlight(gone){color:transparent}
.chaos.bare main,.chaos.bare footer,.chaos.bare .top,.chaos.bare .head h1,.chaos.bare .post-head{opacity:0;transition:opacity 3s}
.chaos.bare .head canvas{opacity:0;transition:opacity 3s}
.healing main,.healing footer,.healing .top,.healing .head h1,.healing .post-head,.healing .head canvas{transition:opacity .5s .35s}
.loose{position:fixed;inset:0;z-index:20;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair}
.loose canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.loose>span{position:absolute;left:0;top:0;white-space:pre;text-align:center;will-change:transform;cursor:grab;transition:color 1.2s}
.loose>span[hidden]{display:none}
.loose>span>*{margin:0!important;width:100%;height:100%}
.loose.home>span{transition:transform .75s cubic-bezier(.3,1.25,.5,1),color .6s}
.budget{position:fixed;z-index:21;left:50%;bottom:0;transform:translateX(-50%);display:grid;grid-template-columns:auto auto;align-items:center;gap:0 1.6rem;background:#050f3a;color:#fff;padding:.8rem 1.1rem;box-shadow:0 0 0 2px #fff;white-space:nowrap}
.budget b{font-size:1.9rem;line-height:1.1;font-variant-numeric:tabular-nums;min-width:6.2ch}
.budget small{grid-row:2;font-size:1rem;color:#cbd8ff}
.budget button{grid-row:1/3;grid-column:2;font:inherit;font-weight:600;background:#fff;color:#050f3a;border:0;padding:.6rem 1rem;cursor:pointer}`;

// Copies of what is on the page: single letters of the title, words, equations, pictures.
function gather(limit) {
  const found = [], W = innerWidth, H = innerHeight;
  const add = (node, r, at, big, range) => {
    if (r.width < 3 || r.height < 3 || r.width > W * .92 || r.height > H * .8) return;
    const s = getComputedStyle(at), text = typeof node === 'string', size = parseFloat(s.fontSize); if (s.visibility === 'hidden') return;
    const span = document.createElement('span');
    if (text) span.textContent = node; else { const copy = node.cloneNode(true); copy.removeAttribute?.('id'); span.append(copy); }
    const from = big ? '#dbe7ff' : s.color; span.hidden = true;
    Object.assign(span.style, { width: r.width + 'px', height: r.height + 'px', lineHeight: r.height + 'px', font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize}/${r.height}px ${s.fontFamily}`, letterSpacing: s.letterSpacing, color: from });
    const x = r.left + r.width / 2, y = r.top + r.height / 2, hw = Math.max(4, r.width / 2), hh = Math.max(4, text ? size * .36 : r.height / 2);
    found.push({ el: span, text: text ? [...node] : null, was: node, range, size, from, k: 1, grow: 1, W: r.width, H: r.height, big, x, y, a: 0, vx: 0, vy: 0, w: 0, hw, hh, home: [x, y], loose: false, source: node, r: Math.hypot(hw, hh),
      im: 1 / (hw * hh), ii: 3 / (hw * hh * (hw * hw + hh * hh)), inside: x > 0 && x < W && y > 0 && y < H, far: Math.hypot(x - W / 2, y - H / 2) });
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode(n) {
    if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
    if (n.matches('script,style,canvas,.skip,.bib,.mode,[hidden]')) return NodeFilter.FILTER_REJECT;
    if (n.matches('img,.katex')) { add(n, n.getBoundingClientRect(), n); return NodeFilter.FILTER_REJECT; }
    return NodeFilter.FILTER_SKIP;
  } });
  while (walk.nextNode()) {
    const n = walk.currentNode, title = n.parentElement.closest('[data-cut]');
    for (const m of n.data.matchAll(title ? /\S/g : /\S+/g)) {
      const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const boxes = range.getClientRects(); if (boxes.length === 1) add(m[0], boxes[0], n.parentElement, !!title, range);
    }
  }
  // The title always comes; then whatever is nearest, while there is room to move.
  found.sort((a, b) => b.big - a.big || a.far - b.far);
  let room = W * H * .42; const kept = [];
  for (const b of found) { if (kept.length >= limit) break; const area = 4 * b.hw * b.hh; if (area < room) { room -= area; kept.push(b); } }
  return kept;
}

// Two boxes at any angle: where they overlap, how deep, and which way is out.
const axes = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); return [[c, s], [-s, c]]; };
function touch(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y; if (dx * dx + dy * dy > (p.r + q.r) ** 2) return null;
  const P = axes(p), Q = axes(q); let depth = Infinity, n = null;
  for (const u of [...P, ...Q]) {
    const reach = (b, B) => b.hw * Math.abs(B[0][0] * u[0] + B[0][1] * u[1]) + b.hh * Math.abs(B[1][0] * u[0] + B[1][1] * u[1]);
    const d = dx * u[0] + dy * u[1], over = reach(p, P) + reach(q, Q) - Math.abs(d);
    if (over <= 0) return null;
    if (over < depth) { depth = over; n = d < 0 ? [-u[0], -u[1]] : u; }
  }
  let x = 0, y = 0, k = 0;
  const corners = (b, B, o, O) => { for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const cx = b.x + B[0][0] * b.hw * i + B[1][0] * b.hh * j, cy = b.y + B[0][1] * b.hw * i + B[1][1] * b.hh * j, ex = cx - o.x, ey = cy - o.y;
    if (Math.abs(ex * O[0][0] + ey * O[0][1]) <= o.hw + .5 && Math.abs(ex * O[1][0] + ey * O[1][1]) <= o.hh + .5) { x += cx; y += cy; k++; }
  } };
  corners(p, P, q, Q); corners(q, Q, p, P);
  return k ? { n, depth, x: x / k, y: y / k } : { n, depth, x: p.x + dx / 2, y: p.y + dy / 2 };
}
// Push one body (or two) apart at a point. Returns how hard they hit.
function hit(p, q, { n, depth, x, y }) {
  const pi = p.loose ? p.im : 0, qi = q.loose ? q.im : 0, sum = pi + qi; if (!sum) return 0;
  const push = Math.max(0, depth - .4) * (q.wall ? 1 : .5) / sum; p.x -= n[0] * push * pi; p.y -= n[1] * push * pi; q.x += n[0] * push * qi; q.y += n[1] * push * qi;
  const px = x - p.x, py = y - p.y, qx = x - q.x, qy = y - q.y;
  const rx = q.vx - q.w * qy - p.vx + p.w * py, ry = q.vy + q.w * qx - p.vy - p.w * px, along = rx * n[0] + ry * n[1]; if (along > 0) return 0;
  const pc = px * n[1] - py * n[0], qc = qx * n[1] - qy * n[0], pt = p.loose ? p.ii : 0, qt = q.loose ? q.ii : 0;
  const j = -(1 + (along < -60 ? .55 : 0)) * along / (sum + pc * pc * pt + qc * qc * qt);
  const tx = -n[1], ty = n[0], slip = rx * tx + ry * ty, f = clamp(-slip / (sum * 3), -.25 * j, .25 * j);
  const jx = n[0] * j + tx * f, jy = n[1] * j + ty * f;
  p.vx -= jx * pi; p.vy -= jy * pi; p.w -= (px * jy - py * jx) * pt; q.vx += jx * qi; q.vy += jy * qi; q.w += (qx * jy - qy * jx) * qt;
  return -along;
}

window.chaos = () => {
  if (running) return; running = true;
  if (!document.getElementById('chaos-css')) { const s = document.createElement('style'); s.id = 'chaos-css'; s.textContent = css; document.head.append(s); }
  let W = innerWidth, H = innerHeight, resized = false, lit = false;
  const most = W < 700 ? 74 : 150, parts = [...document.querySelectorAll('header.head,main,footer')];
  let bodies = gather(W < 700 ? 46 : 110);
  const layer = document.createElement('div'); layer.className = 'loose'; layer.setAttribute('aria-hidden', 'true');
  const sparks = document.createElement('canvas'), ink = sparks.getContext('2d'); let bits = [];
  sparks.width = W; sparks.height = H; layer.append(...bodies.map((b) => b.el), sparks);
  const meter = document.createElement('div'); meter.className = 'budget'; meter.setAttribute('role', 'group'); meter.setAttribute('aria-label', 'Privacy budget');
  meter.innerHTML = '<b></b><small></small><button type="button">Restore privacy</button>';
  const [value, verdict, restore] = meter.children;
  document.body.append(layer, meter); parts.forEach((p) => { p.inert = true; }); root.classList.add('chaos'); restore.focus({ preventScroll: true });

  // Walls, and the meter, which things can land on.
  const still = (x, y, hw, hh) => ({ x, y, hw, hh, a: 0, vx: 0, vy: 0, w: 0, r: Math.hypot(hw, hh), loose: false, im: 0, ii: 0, wall: true });
  let walls; const build = () => { const m = meter.getBoundingClientRect(), t = 400; walls = [still(W / 2, -t, W, t), still(W / 2, H + t, W, t), still(-t, H / 2, t, H), still(W + t, H / 2, t, H), still(m.left + m.width / 2, m.top + m.height / 2, m.width / 2 + 2, m.height / 2 + 2)]; };
  build();

  const place = (b, dx = 0, dy = 0) => { b.el.style.transform = `translate(${b.x - b.W / 2 + dx}px,${b.y - b.H / 2 + dy}px) rotate(${b.a}rad) scale(${b.k})`; };
  const write = (b) => { b.el.textContent = b.text.join(''); };

  // A word goes from being part of the page, to a copy in the same place, to loose.
  const marks = window.Highlight && CSS.highlights ? new Highlight() : null, hidden = [];
  if (marks) CSS.highlights.set('gone', marks); else { lit = true; root.classList.add('lit', 'bare'); } // older browsers can't hide single words, so hide the page and start in the dark
  const wake = (b) => {
    if (b.awake) return; b.awake = true; b.el.hidden = false; if (lit) b.el.style.color = '#fff'; place(b);
    if (b.range) marks?.add(b.range); else { hidden.push(b.source); b.source.style.visibility = 'hidden'; }
    if (b.big) document.dispatchEvent(new CustomEvent('letter', { detail: b.range })); // living.js draws the title: tell it this letter has gone
  };
  const free = (b) => {
    if (b.loose) return; wake(b); b.loose = true; b.el.style.color = '#fff';
    if (!b.inside) { // from elsewhere on the page: throw it in over an edge
      const side = Math.random(), top = side < .6; b.x = top ? W * (.1 + .8 * Math.random()) : side < .8 ? -b.r : W + b.r; b.y = top ? -b.r : H * Math.random() * .6; b.a = spread(1);
      b.vx = top ? spread(200) : (side < .8 ? 1 : -1) * 420; b.vy = top ? 260 : spread(100); b.w = spread(1.2);
    } else { const v = 14 + 60 * upto(1, 20); b.vx += spread(v); b.vy += spread(v); b.w += spread(.2 + upto(1, 20)); }
  };
  if (!marks) bodies.forEach(wake);

  const burst = (x, y, n, force) => { for (let i = 0; i < n && bits.length < 260; i++) { const a = Math.random() * 6.3, v = force * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: 4 + 4 * Math.floor(Math.random() * 3), c: pick(['#fff', '#9dc0ff', '#2f62ff', RED]), t: Math.random() < .35 ? pick(HEX) : '' }); } };
  const blast = (x, y, force) => {
    burst(x, y, 8 + force / 45, force * .6);
    for (const b of bodies) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) + 40, k = force * Math.exp(-d / (180 + force / 6)); if (!b.inside && !b.loose) continue; if (k > 60) free(b); if (b.loose) { b.vx += dx / d * k; b.vy += dy / d * k; b.w += spread(k / 90); } }
  };
  // Late on, a word that is hit hard enough comes apart into its letters.
  const split = (b) => {
    if (!b.text || b.text.length < 3 || b.big || b === held || bodies.length + b.text.length > most) return;
    ink.font = b.el.style.font; const wide = b.text.map((c) => ink.measureText(c).width), all = wide.reduce((x, y) => x + y, 0), [c, s] = [Math.cos(b.a), Math.sin(b.a)]; let at = -all / 2;
    const made = b.text.map((char, i) => {
      const off = at + wide[i] / 2; at += wide[i]; const el = b.el.cloneNode(); el.textContent = char; el.style.width = wide[i] + 'px';
      const hw = Math.max(3, wide[i] / 2), hh = b.hh / b.k;
      return { ...b, el, text: [char], was: [...b.was][i], range: null, W: wide[i], hw, hh, r: Math.hypot(hw, hh), k: 1, grow: 1, im: 1 / (hw * hh), ii: 3 / (hw * hh * (hw * hw + hh * hh)), x: b.x + c * off, y: b.y + s * off, home: [b.home[0] + off, b.home[1]], vx: b.vx + spread(220), vy: b.vy + spread(220), w: spread(6), red: 0, flick: false };
    });
    b.el.remove(); layer.prepend(...made.map((m) => m.el)); bodies = bodies.filter((o) => o !== b).concat(made); made.forEach((m) => place(m)); burst(b.x, b.y, 10, 300);
  };
  // A hard knock: each word leaks a letter to the other.
  const leak = (p, q, at, how) => {
    burst(at.x, at.y, Math.min(9, how / 90), how * .5);
    for (const b of [p, q]) { b.el.style.transition = 'none'; b.el.style.color = RED; clearTimeout(b.red); b.red = setTimeout(() => { b.el.style.transition = ''; b.el.style.color = '#fff'; }, 160); }
    if (p.text && q.text && !p.big && !q.big) { const i = Math.floor(Math.random() * p.text.length), j = Math.floor(Math.random() * q.text.length); [p.text[i], q.text[j]] = [q.text[j], p.text[i]]; write(p); write(q); }
  };

  // Pointer: grab a word and throw it, or press empty space for a blast. Every query costs a little budget.
  let held = null, hand = { x: 0, y: 0 };
  layer.addEventListener('pointerdown', (e) => {
    hand = { x: e.clientX, y: e.clientY }; age += .8;
    const el = e.target.closest('.loose>span'), b = bodies.find((o) => o.el === el) || bodies.find((o) => !o.awake && o.inside && Math.abs(o.x - hand.x) < o.hw + 4 && Math.abs(o.y - hand.y) < o.hh + 6);
    if (b) { free(b); b.inside = true; held = b; layer.setPointerCapture(e.pointerId); } else blast(e.clientX, e.clientY, 260 + 900 * upto(.3, 300));
  });
  layer.addEventListener('pointermove', (e) => { hand = { x: e.clientX, y: e.clientY }; });
  for (const k of ['pointerup', 'pointercancel']) layer.addEventListener(k, () => { held = null; });
  const stay = (e) => e.preventDefault(); layer.addEventListener('wheel', stay, { passive: false }); layer.addEventListener('touchmove', stay, { passive: false });
  const keys = (e) => { if (e.key === 'Escape') heal(); else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
  const fit = () => { W = innerWidth; H = innerHeight; resized = true; sparks.width = W; sparks.height = H; build(); for (const b of bodies) { free(b); b.x = clamp(b.x, 0, W); b.y = clamp(b.y, 0, H); } };
  addEventListener('keydown', keys); addEventListener('resize', fit); addEventListener('pagehide', done);

  // What the world is doing to them.
  const moods = {
    drift: (b, t) => [Math.sin(b.y / 170 + t * .6) * 130, Math.cos(b.x / 190 - t * .6) * 130],
    down: () => [0, 1000], up: () => [0, -1000], left: () => [-900, 120], right: () => [900, 120],
    whirl: (b) => { const dx = b.x - W / 2, dy = b.y - H * .45, d = Math.hypot(dx, dy) + 60; return [(-dy * 1.5 - dx) / d * 800, (dx * 1.5 - dy) / d * 800]; },
    clump: (b) => { const dx = W / 2 - b.x, dy = H * .42 - b.y, d = Math.hypot(dx, dy) + 80; return [dx / d * 1300, dy / d * 1300]; },
  };
  let mood = 'drift', pull = 0, change = 0, frame = 0, last = performance.now(), age = 0, spent = .1, wild = -1, next = 0, over = 0, swell = 0;
  // How far epsilon has got from one value to another, 0 to 1.
  function upto(from, to) { return clamp(Math.log(spent / from) / Math.log(to / from), 0, 1); }
  const often = (perSecond, dt) => Math.random() < perSecond * dt;

  function step(dt, t) {
    const top = 700 + 1500 * upto(1, 100) + 900 * over;
    for (const b of bodies) {
      if (!b.loose) continue;
      const [fx, fy] = moods[mood](b, t); b.vx += fx * pull * dt; b.vy += fy * pull * dt;
      if (b === held) { b.vx = clamp((hand.x - b.x) * 16, -2600, 2600); b.vy = clamp((hand.y - b.y) * 16, -2600, 2600); b.w *= .9; }
      const slow = 1 - dt * (mood === 'drift' ? .5 : .25), fast = Math.hypot(b.vx, b.vy); b.vx *= slow; b.vy *= slow; b.w = clamp(b.w * (1 - dt * .8), -9, 9);
      if (fast > top && b !== held) { b.vx *= top / fast; b.vy *= top / fast; }
      if (b.k !== b.grow) { const k = b.k + clamp(b.grow - b.k, -dt * 2.4, dt * 2.4), by = k / b.k; b.k = k; b.hw *= by; b.hh *= by; b.r *= by; b.im /= by * by; b.ii /= by ** 4; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (!b.inside && b.x > b.hw && b.x < W - b.hw && b.y > b.hh && b.y < H - b.hh) b.inside = true;
      if (b.inside) for (const w of walls) { const at = touch(b, w); if (at) hit(b, w, at); }
      if (!isFinite(b.x + b.y + b.a) || b.x < -W || b.x > 2 * W || b.y < -H || b.y > 2 * H) Object.assign(b, { x: W / 2, y: H / 3, vx: 0, vy: 0, a: 0, w: 0 });
    }
    // Sweep from left to right, so each body only meets its neighbours.
    const row = bodies.filter((b) => b.loose || b.inside).sort((a, b) => a.x - a.r - b.x + b.r), knock = 170 - 125 * upto(1, 15), breaks = [];
    for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length && row[j].x - row[j].r < row[i].x + row[i].r; j++) {
      const p = row[i], q = row[j]; if (!p.loose && !q.loose) continue;
      const at = touch(p, q); if (!at) continue;
      const how = hit(p, q, at); if (how > knock) { free(p); free(q); } // a knock sets the next one loose
      if (how > 260 && age > next) { next = age + .25 - .2 * upto(3, 300); leak(p, q, at, how); if (spent > 100 && how > 700 - 350 * over) breaks.push(pick([p, q])); }
    }
    breaks.forEach(split);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(.033, (now - last) / 1000); last = now; age += dt; spent = .1 * 10 ** (age / DECADE);
    const gone = spent >= 1000; if (gone && !over) { blast(W / 2, H * .45, 1700); change = age + 1.4; }
    over = gone ? clamp((age - 4 * DECADE) / 45, .01, 1) : 0; // and after that it keeps building
    value.textContent = 'ε = ' + (gone ? '∞' : spent < 1 ? spent.toFixed(2) : spent < 10 ? spent.toFixed(1) : Math.round(spent));
    const words = gone ? 'No privacy left' : spent <= 1 ? 'Strong privacy' : spent <= 10 ? 'Reasonable privacy' : 'Weak privacy';
    if (verdict.textContent !== words) verdict.textContent = words;

    // The pattern spreads over the page, then gets rougher.
    const level = Math.max(.02, Math.round(upto(.15, 1000) * 50) / 50); if (level !== wild) { wild = level; document.dispatchEvent(new CustomEvent('wild', { detail: { wild, flood: Math.max(.002, upto(.4, 40)) } })); }
    if (!lit && spent > 2.2) { lit = true; root.classList.add('lit'); for (const b of bodies) if (b.awake) b.el.style.color = '#fff'; }
    if (spent > 45 && !root.classList.contains('bare')) { bodies.forEach((b) => { if (b.big) free(b); else if (b.inside) wake(b); }); root.classList.add('bare'); }

    // First letters flicker into hex, then words tremble and slip, then they come loose.
    const near = (b) => b.inside && (!b.big || spent > 2.5);
    if (often(1.2 + 14 * upto(.2, 30), dt)) { const b = pick(bodies.filter((o) => o.text && !o.flick && near(o))); if (b) { wake(b); const i = Math.floor(Math.random() * b.text.length), was = b.text[i], now = pick(HEX); b.flick = true; b.text[i] = now; write(b); setTimeout(() => { b.flick = false; if (b.text[i] === now) { b.text[i] = was; write(b); } }, 420 - 280 * upto(.1, 5)); } }
    if (spent > .4 && often(.5 + 1.5 * upto(.4, 3), dt)) { const b = pick(bodies.filter((o) => !o.loose && near(o))); if (b) { wake(b); b.a = spread(.05 + .3 * upto(.4, 3)); b.y += 2 + Math.random() * 9 * upto(.4, 3); } }
    if (spent > 1 && often(.5 + 4 * upto(1, 10) + 30 * upto(10, 40), dt)) { const tied = bodies.filter((b) => !b.loose && (b.inside ? near(b) : spent > 6)); if (tied.length) free(pick(tied)); }
    if (gone && age > swell) { swell = age + 1.4 - over; for (let i = 0; i < 2 + 6 * over; i++) { const b = pick(bodies); if (b.loose) b.grow = b.big ? pick([.6, .8, 1, 1.2]) : pick([.7, 1, 1.6, 2.2]); } }

    // Weightless at first. Gravity arrives at 10, tips over from 30, and gives up making sense at 100.
    if (spent < 10) { mood = 'drift'; pull = .12 + .9 * upto(1, 10); }
    else if (spent < 30) { mood = 'down'; pull = .15 + .85 * upto(10, 25); change = age; }
    else if (age > change) {
      const was = mood, from = spent < 100 ? ['down', 'left', 'right', 'up'] : Object.keys(moods); do mood = pick(from); while (mood === was);
      if (was === 'clump') blast(W / 2, H * .42, 1000 + 900 * upto(100, 1000)); else if (over && often(.6, 1)) blast(W * Math.random(), H * Math.random(), 900 + 900 * over);
      pull = .75 + .35 * upto(30, 1000) + 1.1 * over; change = age + (4.6 - 1.8 * upto(30, 1000) - 1.7 * over) * (.8 + .4 * Math.random());
    }
    step(dt / 2, age); step(dt / 2, age);
    for (const b of bodies) if (b.loose && b.inside) for (const w of walls) { const at = touch(b, w); if (at) hit(b, w, at); } // nothing gets squeezed out
    const shiver = 2.4 * upto(.25, 8); for (const b of bodies) if (b.loose) place(b); else if (b.awake) place(b, spread(shiver), spread(shiver));

    ink.clearRect(0, 0, W, H); ink.font = '600 16px ui-monospace,Menlo,Consolas,monospace';
    bits = bits.filter((p) => (p.life -= dt * 1.3) > 0);
    for (const p of bits) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ink.globalAlpha = Math.min(1, p.life * 2); ink.fillStyle = p.c; if (p.t) ink.fillText(p.t, p.x, p.y); else ink.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size); }
    ink.globalAlpha = 1;
  }

  // Everything goes back to where it was, then the layer goes.
  let healing = false;
  function heal() {
    if (healing) return; healing = true; cancelAnimationFrame(frame); ink.clearRect(0, 0, W, H); meter.remove();
    root.classList.add('healing'); root.classList.remove('chaos', 'lit', 'bare'); layer.classList.add('home'); layer.offsetWidth;
    for (const b of bodies) { clearTimeout(b.red); if (b.text) { b.text = [...b.was]; write(b); } b.el.style.transition = ''; b.el.style.color = b.from; b.a = Math.round(b.a / 6.2832) * 6.2832; b.k = 1; [b.x, b.y] = b.home; if (resized) b.el.style.opacity = 0; place(b); }
    let k = 1; const calm = setInterval(() => { k = Math.max(0, k - .1); document.dispatchEvent(new CustomEvent('wild', { detail: { wild: wild * k, flood: k } })); if (!k) clearInterval(calm); }, 45);
    setTimeout(done, 900);
  }
  function done() {
    if (!running) return; running = false; cancelAnimationFrame(frame);
    removeEventListener('keydown', keys); removeEventListener('resize', fit); removeEventListener('pagehide', done);
    document.dispatchEvent(new CustomEvent('wild', { detail: { wild: 0, flood: 0 } })); window.CSS?.highlights?.delete('gone'); hidden.forEach((e) => { e.style.visibility = ''; });
    layer.remove(); meter.remove(); parts.forEach((p) => { p.inert = false; }); root.classList.remove('chaos', 'healing', 'lit', 'bare');
    document.getElementById('blow')?.focus({ preventScroll: true });
  }
  restore.addEventListener('click', heal);
  frame = requestAnimationFrame(tick);
};
})();
