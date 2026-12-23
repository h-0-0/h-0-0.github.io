// Just for fun: what happens when the privacy budget runs out. Epsilon climbs, the
// words on the page work loose, bump into each other and leak letters to one another.
// The page itself is never touched: this moves copies of it on a layer on top, and
// takes the layer away again afterwards. Fetched only when someone asks for it.
(() => {
const HEX = '0123456789ABCDEF', RED = '#ff6b7d';
const root = document.documentElement, pick = (list) => list[Math.floor(Math.random() * list.length)], spread = (n) => (Math.random() - .5) * 2 * n;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let running = false;

const css = `
.chaos body{background:#04103f;transition:background 3s 1s}
.chaos main,.chaos footer,.chaos .top,.chaos .head h1,.chaos .post-head{opacity:0;transition:opacity 1.2s}
.chaos .head canvas{opacity:0;transition:opacity 2s 5s}
.healing body,.healing main,.healing footer,.healing .top,.healing .head h1,.healing .post-head,.healing .head canvas{transition:opacity .5s .35s,background .6s}
.loose{position:fixed;inset:0;z-index:20;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair}
.loose canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.loose>span{position:absolute;left:0;top:0;white-space:pre;text-align:center;will-change:transform;cursor:grab;transition:color 1.6s}
.loose>span>*{margin:0!important;width:100%;height:100%}
.loose.home>span{transition:transform .75s cubic-bezier(.3,1.25,.5,1),color .6s}
.budget{position:fixed;z-index:21;left:50%;bottom:0;transform:translateX(-50%);display:grid;grid-template-columns:auto auto;align-items:center;gap:0 1.6rem;background:#050f3a;color:#fff;padding:.8rem 1.1rem;box-shadow:0 0 0 2px #fff;white-space:nowrap}
.budget b{font-size:1.9rem;line-height:1.1;font-variant-numeric:tabular-nums;min-width:6.2ch}
.budget small{grid-row:2;font-size:1rem;color:#cbd8ff}
.budget button{grid-row:1/3;grid-column:2;font:inherit;font-weight:600;background:#fff;color:#050f3a;border:0;padding:.6rem 1rem;cursor:pointer}`;

// Copies of what is on the page: single letters of the title, words, equations, pictures.
function gather(limit) {
  const found = [], W = innerWidth, H = innerHeight;
  const add = (node, r, at, big) => {
    if (r.width < 3 || r.height < 3 || r.width > W * .92 || r.height > H * .8) return;
    const s = getComputedStyle(at), text = typeof node === 'string', size = parseFloat(s.fontSize); if (s.visibility === 'hidden') return;
    const span = document.createElement('span');
    if (text) span.textContent = node; else { const copy = node.cloneNode(true); copy.removeAttribute?.('id'); span.append(copy); }
    const from = big ? '#dbe7ff' : s.color;
    Object.assign(span.style, { width: r.width + 'px', height: r.height + 'px', lineHeight: r.height + 'px', font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize}/${r.height}px ${s.fontFamily}`, letterSpacing: s.letterSpacing, color: from });
    const x = r.left + r.width / 2, y = r.top + r.height / 2, hw = Math.max(4, r.width / 2), hh = Math.max(4, text ? size * .36 : r.height / 2);
    found.push({ el: span, text: text ? [...node] : null, was: node, from, big, x, y, a: 0, vx: 0, vy: 0, w: 0, hw, hh, home: [x, y], loose: false, r: Math.hypot(hw, hh),
      im: 1 / (hw * hh), ii: 3 / (hw * hh * (hw * hw + hh * hh)), inside: x > 0 && x < W && y > 0 && y < H, far: Math.hypot(x - W / 2, y - H / 2) });
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode(n) {
    if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
    if (n.matches('script,style,canvas,.skip,.bib,.mode,[hidden]')) return NodeFilter.FILTER_REJECT;
    if (n.matches('img,.katex')) { add(n, n.getBoundingClientRect(), n); return NodeFilter.FILTER_REJECT; }
    return NodeFilter.FILTER_SKIP;
  } });
  const range = document.createRange();
  while (walk.nextNode()) {
    const n = walk.currentNode, title = n.parentElement.closest('[data-cut]');
    for (const m of n.data.matchAll(title ? /\S/g : /\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const boxes = range.getClientRects(); if (boxes.length === 1) add(m[0], boxes[0], n.parentElement, !!title);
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
  let W = innerWidth, H = innerHeight, resized = false;
  const bodies = gather(W < 700 ? 46 : 110), parts = [...document.querySelectorAll('header.head,main,footer')];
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

  const place = (b) => { b.el.style.transform = `translate(${b.x - parseFloat(b.el.style.width) / 2}px,${b.y - parseFloat(b.el.style.height) / 2}px) rotate(${b.a}rad)`; };
  bodies.forEach(place);
  const write = (b) => { b.el.textContent = b.text.join(''); };
  const free = (b) => {
    if (b.loose) return; b.loose = true; b.el.style.color = '#fff';
    if (!b.inside) { // from elsewhere on the page: throw it in over an edge
      const side = Math.random(), top = side < .6; b.x = top ? W * (.1 + .8 * Math.random()) : side < .8 ? -b.r : W + b.r; b.y = top ? -b.r : H * Math.random() * .6; b.a = spread(1);
      b.vx = top ? spread(200) : (side < .8 ? 1 : -1) * 420; b.vy = top ? 260 : spread(100);
    } else { b.vx = spread(60); b.vy = spread(60); }
    b.w = spread(1.2);
  };
  const burst = (x, y, n, force) => { for (let i = 0; i < n && bits.length < 260; i++) { const a = Math.random() * 6.3, v = force * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: 4 + 4 * Math.floor(Math.random() * 3), c: pick(['#fff', '#9dc0ff', '#2f62ff', RED]), t: Math.random() < .35 ? pick(HEX) : '' }); } };
  const blast = (x, y, force) => {
    burst(x, y, 34, force * .6);
    for (const b of bodies) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) + 40, k = force * Math.exp(-d / 330); if (!b.inside && !b.loose) continue; if (k > 60) free(b); if (b.loose) { b.vx += dx / d * k; b.vy += dy / d * k; b.w += spread(k / 90); } }
  };
  // A hard knock: each word leaks a letter to the other.
  const leak = (p, q, at, how) => {
    burst(at.x, at.y, Math.min(9, how / 90), how * .5);
    for (const b of [p, q]) if (b.el) { b.el.style.transition = 'none'; b.el.style.color = RED; clearTimeout(b.red); b.red = setTimeout(() => { b.el.style.transition = ''; b.el.style.color = '#fff'; }, 160); }
    if (p.text && q.text && !p.big && !q.big) { const i = Math.floor(Math.random() * p.text.length), j = Math.floor(Math.random() * q.text.length); [p.text[i], q.text[j]] = [q.text[j], p.text[i]]; write(p); write(q); }
  };

  // Pointer: grab a word and throw it, or press empty space for a blast.
  let held = null, hand = { x: 0, y: 0 };
  layer.addEventListener('pointerdown', (e) => {
    hand = { x: e.clientX, y: e.clientY }; const el = e.target.closest('.loose>span'), b = bodies.find((o) => o.el === el);
    if (b) { free(b); b.inside = true; held = b; layer.setPointerCapture(e.pointerId); } else blast(e.clientX, e.clientY, 900);
  });
  layer.addEventListener('pointermove', (e) => { hand = { x: e.clientX, y: e.clientY }; });
  for (const k of ['pointerup', 'pointercancel']) layer.addEventListener(k, () => { held = null; });
  const stay = (e) => e.preventDefault(); layer.addEventListener('wheel', stay, { passive: false }); layer.addEventListener('touchmove', stay, { passive: false });
  const keys = (e) => { if (e.key === 'Escape') heal(); else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
  const fit = () => { W = innerWidth; H = innerHeight; resized = true; sparks.width = W; sparks.height = H; build(); for (const b of bodies) if (b.loose) { b.x = clamp(b.x, 0, W); b.y = clamp(b.y, 0, H); } };
  addEventListener('keydown', keys); addEventListener('resize', fit); addEventListener('pagehide', done);

  // What the world is doing to them. Once the budget is gone it keeps changing its mind.
  const moods = {
    drift: (b, t) => [Math.sin(b.y / 170 + t) * 130, Math.cos(b.x / 190 - t) * 130],
    down: () => [0, 1000], up: () => [0, -1000], left: () => [-900, 120], right: () => [900, 120],
    whirl: (b) => { const dx = b.x - W / 2, dy = b.y - H * .45, d = Math.hypot(dx, dy) + 60; return [(-dy * 1.5 - dx) / d * 800, (dx * 1.5 - dy) / d * 800]; },
    clump: (b) => { const dx = W / 2 - b.x, dy = H * .42 - b.y, d = Math.hypot(dx, dy) + 80; return [dx / d * 1300, dy / d * 1300]; },
  };
  let mood = 'drift', change = 0, frame = 0, last = performance.now(), age = 0, wild = -1, next = 0, over = false;

  function step(dt, t) {
    for (const b of bodies) {
      if (!b.loose) continue;
      const [fx, fy] = moods[mood](b, t); b.vx += fx * dt; b.vy += fy * dt;
      if (b === held) { b.vx = clamp((hand.x - b.x) * 16, -2600, 2600); b.vy = clamp((hand.y - b.y) * 16, -2600, 2600); b.w *= .9; }
      const slow = 1 - dt * (mood === 'drift' ? .5 : .25), fast = Math.hypot(b.vx, b.vy); b.vx *= slow; b.vy *= slow; b.w = clamp(b.w * (1 - dt * .8), -9, 9);
      if (fast > 2200) { b.vx *= 2200 / fast; b.vy *= 2200 / fast; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (!b.inside && b.x > b.hw && b.x < W - b.hw && b.y > b.hh && b.y < H - b.hh) b.inside = true;
      if (b.inside) for (const w of walls) { const at = touch(b, w); if (at) hit(b, w, at); }
      if (!isFinite(b.x + b.y + b.a) || b.x < -W || b.x > 2 * W || b.y < -H || b.y > 2 * H) Object.assign(b, { x: W / 2, y: H / 3, vx: 0, vy: 0, a: 0, w: 0 });
    }
    // Sweep from left to right, so each body only meets its neighbours.
    const row = bodies.filter((b) => b.loose || b.inside).sort((a, b) => a.x - a.r - b.x + b.r);
    for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length && row[j].x - row[j].r < row[i].x + row[i].r; j++) {
      const p = row[i], q = row[j]; if (!p.loose && !q.loose) continue;
      const at = touch(p, q); if (!at) continue;
      const how = hit(p, q, at); if (how > 45) { free(p); free(q); } // a knock sets the next one loose
      if (how > 260 && age > next) { next = age + .05; leak(p, q, at, how); }
    }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(.033, (now - last) / 1000); last = now; age += dt;
    const spent = .1 * 10 ** (age / 2.5); // epsilon: 1 after 2.5 seconds, 10 after 5, 100 after 7.5
    if (!over && spent >= 1000) { over = true; blast(W / 2, H * .45, 1500); change = age + 1.2; }
    value.textContent = 'ε = ' + (over ? '∞' : spent < 10 ? spent.toFixed(1) : Math.round(spent));
    const words = over ? 'No privacy left' : spent <= 1 ? 'Strong privacy' : spent <= 10 ? 'Reasonable privacy' : 'Weak privacy';
    if (verdict.textContent !== words) verdict.textContent = words;
    const level = Math.round(clamp((age - .8) / 7, .02, 1) * 25) / 25 || .02; if (level !== wild) { wild = level; document.dispatchEvent(new CustomEvent('wild', { detail: wild })); }

    // Letters flicker into hex before anything moves.
    if (Math.random() < clamp(spent, .3, 6) * dt * 9) { const b = pick(bodies); if (b?.text) { const i = Math.floor(Math.random() * b.text.length), was = b.text[i]; if (!b.flick) { b.flick = true; b.text[i] = pick(HEX); write(b); const now = b.text[i]; setTimeout(() => { b.flick = false; if (b.text[i] === now) { b.text[i] = was; write(b); } }, 140); } } }
    if (spent > 1 && Math.random() < dt * (spent > 10 ? 40 : 7)) { const tied = bodies.filter((b) => !b.loose); if (tied.length) free(pick(spent > 3 ? tied : tied.filter((b) => b.inside).concat(tied[0]))); }
    if (!over) mood = spent > 60 ? 'down' : 'drift';
    else if (age > change) { const was = mood; do mood = pick(Object.keys(moods)); while (mood === was); if (was === 'clump') blast(W / 2, H * .42, 1700); change = age + 2.6 + Math.random() * 2; }
    step(dt / 2, age); step(dt / 2, age);
    for (const b of bodies) { if (b.loose) place(b); else if (b.inside && spent > .3) b.el.style.transform = `translate(${b.x - parseFloat(b.el.style.width) / 2 + spread(spent * .9)}px,${b.y - parseFloat(b.el.style.height) / 2 + spread(spent * .9)}px)`; }
    for (const b of bodies) if (b.loose && b.inside) for (const w of walls) { const at = touch(b, w); if (at) hit(b, w, at); } // nothing gets squeezed out
    ink.clearRect(0, 0, W, H); ink.font = '600 16px ui-monospace,Menlo,Consolas,monospace';
    bits = bits.filter((p) => (p.life -= dt * 1.3) > 0);
    for (const p of bits) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ink.globalAlpha = Math.min(1, p.life * 2); ink.fillStyle = p.c; if (p.t) ink.fillText(p.t, p.x, p.y); else ink.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size); }
  }

  // Everything goes back to where it was, then the layer goes.
  let healing = false;
  function heal() {
    if (healing) return; healing = true; cancelAnimationFrame(frame); ink.clearRect(0, 0, W, H); meter.remove();
    root.classList.add('healing'); root.classList.remove('chaos'); layer.classList.add('home');
    layer.offsetWidth;
    for (const b of bodies) { clearTimeout(b.red); if (b.text) { b.text = [...b.was]; write(b); } b.el.style.transition = ''; b.el.style.color = b.from; b.a = Math.round(b.a / 6.2832) * 6.2832; [b.x, b.y] = b.home; if (resized) b.el.style.opacity = 0; place(b); }
    let k = wild; const calm = setInterval(() => { k = Math.max(0, k - .1); document.dispatchEvent(new CustomEvent('wild', { detail: k })); if (!k) clearInterval(calm); }, 45);
    setTimeout(done, 900);
  }
  function done() {
    if (!running) return; running = false; cancelAnimationFrame(frame);
    removeEventListener('keydown', keys); removeEventListener('resize', fit); removeEventListener('pagehide', done);
    document.dispatchEvent(new CustomEvent('wild', { detail: 0 }));
    layer.remove(); meter.remove(); parts.forEach((p) => { p.inert = false; }); root.classList.remove('chaos', 'healing');
    document.getElementById('blow')?.focus({ preventScroll: true });
  }
  restore.addEventListener('click', heal);
  frame = requestAnimationFrame(tick);
};
})();
