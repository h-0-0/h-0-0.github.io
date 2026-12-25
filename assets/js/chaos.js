// Just for fun: what happens when the privacy budget runs out. Epsilon climbs slowly,
// and the page gets worse with it: letters flicker, words slip, come loose, bump into
// each other and leak letters, gravity arrives and then stops making sense, words break
// up, and once the budget is gone it keeps building. Then it all melts, and what
// happens after that is in tunnel.js. Clicking costs budget too. The sound is in sound.js,
// and you.js reads out what the page can tell about the visitor, which goes nowhere
// unless they tick a box that says so.
// The page itself is never changed: this moves copies of the words on a layer on top,
// hides the originals with a highlight, and takes it all away again afterwards.
// Fetched only when someone asks for it.
(() => {
const HEX = '0123456789ABCDEF', RED = '#ff6b7d', DECADE = 18; // seconds for epsilon to grow tenfold
const SMEAR = 1.95 * DECADE, MELT = 3 * DECADE, TUNNEL = MELT + 32, ANGELS = TUNNEL + 24; // seconds until each begins
const SAYINGS = ['do not be afraid', 'you were in the training set', 'nothing was ever deleted', 'ε is just a number', 'we kept your gradients', 'look what we reconstructed', 'the noise was not enough', 'we can see you from here'];
const here = document.currentScript.src;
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
.loose.deep>span{opacity:0;transition:opacity .8s}
.loose.home .deep{opacity:0;transition:opacity .6s}
.loose canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.loose>span{position:absolute;left:0;top:0;white-space:pre;text-align:center;will-change:transform;cursor:grab;transition:color 1.2s}
.loose>span[hidden]{display:none}
.loose>span>*{margin:0!important;width:100%;height:100%}
.loose.home>span{transition:transform .75s cubic-bezier(.3,1.25,.5,1),color .6s}
.budget{position:fixed;z-index:21;left:50%;top:max(.7rem,env(safe-area-inset-top));transform:translateX(-50%);display:grid;grid-template-columns:auto auto;align-items:center;gap:0 clamp(.8rem,3vw,2rem);background:linear-gradient(#ff5d73,#ff5d73) 0 100%/var(--spent,0%) 6px no-repeat #050f3a;color:#fff;padding:.7rem 1.1rem 1.05rem;box-shadow:0 0 0 2px #fff;white-space:nowrap}
.budget.low{top:auto;bottom:.7rem}
.budget b{font-size:clamp(1.8rem,5vw,3.2rem);line-height:1.1;font-variant-numeric:tabular-nums;min-width:5.6ch}
.budget small{grid-row:2;font-size:1.0625rem;color:#cbd8ff}
.budget button{grid-column:2;font:inherit;font-weight:600;background:#fff;color:#050f3a;border:0;padding:.55rem 1rem;cursor:pointer}
.budget .mute{background:none;color:#fff;padding:.3rem;text-decoration:underline!important;text-underline-offset:.2em}
.file{position:fixed;z-index:21;left:1.2rem;bottom:1.2rem;width:min(27rem,calc(100vw - 2.4rem));background:rgba(5,15,58,.96);color:#fff;box-shadow:0 0 0 2px #fff;padding:.8rem 1rem;pointer-events:none;line-height:1.35}
.budget.low+.file{bottom:auto;top:1.2rem}
.file>:first-child{font-weight:600}
.file>:nth-child(3){font-size:.9375rem;color:#cbd8ff;margin-top:.5rem}
.file button,.offer button{font:inherit;font-weight:600;border:0;cursor:pointer;padding:.55rem 1rem;background:#fff;color:#050f3a}
.file button{pointer-events:auto;margin-top:.6rem;padding:.35rem .8rem}
.offer{position:fixed;z-index:22;right:1.2rem;bottom:1.2rem;width:min(27rem,calc(100vw - 1.2rem));max-height:calc(100vh - 10rem);overflow:auto;background:#050f3a;color:#fff;box-shadow:0 0 0 2px #fff;padding:.9rem 1rem 0;line-height:1.35}
.budget.low~.offer{bottom:auto;top:1.2rem}
.pops{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden}
.pop{position:absolute;left:0;top:0;width:min(19rem,calc(100vw - 2.5rem));background:#fff;color:#050f3a;box-shadow:0 0 0 2px #050f3a,6px 6px 0 2px rgba(5,15,58,.55);pointer-events:auto;will-change:transform;line-height:1.3;cursor:default}
.pop-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;background:var(--bar);color:#fff;font-weight:600;padding:.1rem .1rem .1rem .7rem;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.pop-top.flip{flex-direction:row-reverse}
.pop button{font:inherit;font-weight:600;border:0;cursor:pointer;color:inherit;background:none}
.pop-top button{font-size:1.5rem;line-height:1;width:2rem;height:2rem;flex:none}
.pop-body{display:flex;gap:.8rem;align-items:center;padding:.8rem .8rem .3rem}
.pop-body i{font:700 2.6rem/1 inherit;font-style:normal;font-size:2.6rem;font-weight:700;color:var(--bar);min-width:2.6rem;text-align:center}
.pop p{margin:0}
.pop-go{display:flex;flex-wrap:wrap;gap:.3rem .8rem;align-items:center;padding:.4rem .8rem .5rem}
.pop-go button:first-child{background:var(--bar);color:#fff;padding:.5rem .9rem}
.pop .pop-no{font-weight:400;font-size:.9375rem;padding:.4rem 0;text-decoration:underline!important}
.pop small{display:block;font-size:.8125rem;padding:0 .8rem .5rem}
.pop small button{text-decoration:underline!important;padding:.2rem 0}
.c0{--bar:#1a44e0}.c1{--bar:#b3122d}.c2{--bar:#050f3a;background:#ffe14d}.c3{--bar:#0a6b3c;background:#d6ffe0}
.pop.over{--bar:#1a44e0;background:#050f3a;color:#fff;box-shadow:0 0 0 2px #fff}
.offer h2{font-size:1.375rem;margin:0;color:#fff}
.offer p{margin:.3rem 0 .5rem;color:#cbd8ff}
.offer label{display:grid;grid-template-columns:1.4rem 1fr;gap:0 .7rem;padding:.35rem 0;cursor:pointer}
.offer input{width:1.25rem;height:1.25rem;margin:.15rem 0 0;accent-color:#9dc0ff}
.offer button:last-child:nth-child(3){grid-column:1/-1}.offer .one{cursor:auto}.offer .one>*{grid-column:1/-1!important}
.offer label span{color:#cbd8ff;font-size:.9375rem;grid-column:2}
.offer div{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;position:sticky;bottom:0;background:#050f3a;padding:.7rem 0 1rem}
.facts-list{margin-top:.4rem;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;max-height:calc(100vh - 20rem)}
.facts-list>div{display:grid;grid-template-columns:10.5rem 1fr;gap:.8rem;flex:none;padding:.12rem 0}
.facts-list.long{-webkit-mask:linear-gradient(#0000,#000 2.4rem);mask:linear-gradient(#0000,#000 2.4rem)}
.facts-list b{font-weight:400;color:#9dc0ff}
.facts-list span{overflow-wrap:anywhere}
@media(max-width:699px){.file{left:.6rem;bottom:.6rem;width:calc(100vw - 1.2rem);font-size:.9375rem}.facts-list{max-height:8.6rem}.facts-list>div{grid-template-columns:8.5rem 1fr}.file>:nth-child(3){font-size:.875rem}.offer{right:.6rem;bottom:.6rem}}`;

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
  const sheet = () => { const d = Math.min(2, devicePixelRatio || 1); sparks.width = W * d; sparks.height = H * d; ink.setTransform(d, 0, 0, d, 0, 0); };
  sheet(); layer.append(...bodies.map((b) => b.el), sparks);
  const meter = document.createElement('div'); meter.className = 'budget'; meter.setAttribute('role', 'group'); meter.setAttribute('aria-label', 'Privacy budget');
  meter.innerHTML = '<b></b><button type="button">Restore privacy</button><small></small><button type="button" class="mute" hidden></button>';
  const [value, restore, verdict, mute] = meter.children;
  const fetched = (name, then) => { if (window[name]) return then(); const s = document.createElement('script'); s.src = here.replace('chaos.js', { tunnel: 'tunnel', hum: 'sound', you: 'you', pester: 'pester' }[name] + '.js'); s.onload = () => { if (running) then(); }; document.head.append(s); };
  // The far end needs WebGL and loads while the page is still behaving. Without it, chaos just carries on.
  const page = document.createElement('canvas'), pen = page.getContext('2d'); let trip = null, sharp = 1;
  fetched('tunnel', () => { trip = window.tunnel(page, document.querySelector('canvas.air')); if (trip) { trip.canvas.className = 'deep'; trip.canvas.style.opacity = 0; } });
  // Sound: only if the browser allows it, and it stays off once someone has turned it off.
  const speakers = window.speakers; let tune = null, quiet = false; try { quiet = localStorage.getItem('quiet') === '1'; } catch {}
  const hear = () => { mute.hidden = !tune; mute.textContent = quiet ? 'Sound on' : 'Mute'; if (tune) quiet || document.hidden ? speakers.suspend() : speakers.resume(); };
  if (speakers) fetched('hum', () => { try { tune = window.hum(speakers); } catch {} hear(); });
  mute.addEventListener('click', () => { quiet = !quiet; try { localStorage.setItem('quiet', quiet ? '1' : '0'); } catch {} hear(); });
  // What this page can tell about whoever is looking at it, one line at a time.
  const file = document.createElement('div'); file.className = 'file'; file.hidden = true; file.setAttribute('role', 'group'); file.setAttribute('aria-label', 'What this page can tell about you');
  file.innerHTML = '<div>What this page can tell about you</div><div class="facts-list"></div><div></div><button type="button">Let it see more</button>';
  const note = () => { // has to stay true, whatever has been agreed to
    const kept = !!window.known?.read(), sent = given.has('address'), asked = ['place', 'face', 'voice', 'copied', 'computer'].some((k) => given.has(k));
    file.children[2].textContent = (sent ? 'GeoJS was asked about your internet address, as you agreed. Nothing else has been sent' : 'Your browser told it all of this. None of it has been sent') + (kept ? '. The note of your visits stays in this browser until you press “Forget my visits”, at the foot of the page.' : sent ? ', and none of it has been saved.' : ' or saved.') + (asked ? ' Your browser may remember that you said yes; its settings for this site undo that.' : '');
  };
  // Asking, again and again, for more each time, as a lot of sites do. It is a joke about them and not one of
  // them: nothing is ticked beforehand, no is as easy as yes, each line says where things go, and it can be told to stop.
  const ASKS = {
    remember: ['Remember me', 'A note kept in this browser. Never sent, easy to delete.'],
    address: ['My internet address', 'Asks GeoJS, an outside service, which will see your address and the name of this site.'],
    place: ['Where I am', 'Your browser will ask you too. Stays on this device.'],
    motion: ['How I hold this', 'From the motion sensors. Stays on this device.'],
    copied: ['What I last copied', 'Says what sort of thing it is. Not kept, or shown in full.'],
    computer: ['My fonts and screens', 'Your browser will ask you too. Stays on this device.'],
    photo: ['One of my photos', 'You pick one, and it reads what the camera hid inside. The photo stays on this device.'],
    face: ['My face', 'And your room, your clothes and a guess at your pulse. The picture stays on this device, and the camera stops when you leave.'],
    voice: ['My voice', 'How noisy your room is and how high your voice is. Nothing is recorded, and the microphone stops when you leave.'],
  }, ROUNDS = [
    [12, 'May we have a cookie?', 'This site doesn\'t use them. But say yes to any of these and see how much more a page finds out.', ['remember', 'address']],
    [30, 'Where are you?', 'It would help us to help you.', ['place', 'motion']],
    [48, 'What have you got there?', 'You can trust us.', ['copied', 'computer']],
    [66, 'Show us a photo', 'Any one you like.', ['photo']],
    [ANGELS + 14, 'Let us look at you', 'You have come this far.', ['face', 'voice']],
    [ANGELS + 70, 'Are you sure?', 'This is everything you haven\'t let us see.', Object.keys(ASKS)],
  ];
  let offer = null, round = 0, patience = 0, showing = 0;
  const given = new Set(), open = (list) => list.filter((k) => !given.has(k) && them.can(k) && !(k === 'remember' && window.known?.read()));
  const refuse = () => { const inside = offer?.contains(document.activeElement); offer?.remove(); offer = null; patience = age + 9; if (inside) restore.focus({ preventScroll: true }); };
  const agree = async (said) => {
    refuse(); const later = said.length > 1 && said.includes('photo'); if (later) said = said.filter((k) => k !== 'photo'); // choosing a file needs a press of its own
    if (!said.length) return; for (const k of said) given.add(k); file.lastChild.hidden = !open(Object.keys(ASKS)).length;
    if (hole) { shown.forEach((f) => f.row?.parentNode.remove()); shown = shown.filter((f) => f !== them.sum()); file.firstChild.textContent = 'What you just let it see'; showing = Infinity; }
    await Promise.all(said.map(async (k) => { const fresh = await them.ask[k](); if (!running || healing) return; fresh.forEach(tell); tell(them.sum()); note(); file.hidden = false; patience = age + 12; if (hole) { showing = age + 40; turn = 1; speaker = -1; } }));
    if (later && running && !healing) propose('And the photo?', 'Any one you like.', ['photo'], true);
  };
  const propose = (title, says, list, byHand) => {
    if (offer || !them || !(list = open(list)).length) return false; offer = document.createElement('form'); offer.className = 'offer'; offer.setAttribute('role', 'dialog'); offer.setAttribute('aria-labelledby', 'offer-title'); const one = list.length === 1;
    offer.innerHTML = `<h2 id="offer-title">${title}</h2><p>${says}${pops && !byHand ? ' (This isn’t one of the pretend pop-ups.)' : ''}</p>` + list.map((k) => `<label${one ? ' class="one"' : ''}>${one ? '' : `<input type="checkbox" name="${k}">`}<b>${ASKS[k][0]}</b><span>${ASKS[k][1]}</span></label>`).join('') + `<div><button type="button" class="all">${one ? list[0] === 'photo' ? 'Choose a photo' : 'Allow this' : 'Allow all of these'}</button>${one ? '' : '<button type="button">Only what I ticked</button>'}<button type="button">No thanks</button>${byHand ? '' : '<button type="button">Stop asking</button>'}</div>`;
    const press = { 'Only what I ticked': () => agree([...offer.querySelectorAll('input:checked')].map((i) => i.name)), 'No thanks': refuse, 'Stop asking': () => { round = ROUNDS.length; refuse(); } };
    offer.lastChild.addEventListener('click', (e) => e.target.matches('.all') ? agree(list) : press[e.target.textContent]?.()); offer.addEventListener('submit', (e) => e.preventDefault()); // so Enter on a box can't say yes to everything
    document.body.append(offer); if (byHand) offer.querySelector('input,button').focus({ preventScroll: true }); else { const o = offer; o.inert = true; setTimeout(() => { o.inert = false; }, 1200); } return true; // nobody should say yes because it turned up under a click meant for something else
  };
  const nag = () => {
    if (offer || !them || healing || age < patience || !ROUNDS[round] || age < ROUNDS[round][0]) return; const [at, ...what] = ROUNDS[round++];
    if (propose(...what) && at > ANGELS) { speak(0); saying = what[0].toLowerCase(); }
  };
  file.lastChild.addEventListener('click', () => { if (offer) refuse(); propose('What else may we see?', 'Any of it. All of it.', Object.keys(ASKS), true); });
  let pops = null, them = null, shown = [], due = 5, fresh = 0; fetched('you', () => {
    them = window.you(); note();
    fetched('pester', () => { pops = window.pester({ fact: (label) => them.facts.find((f) => f.label === label)?.value() || '', ding: () => tune?.ding(), pressed: (x, y) => { age += .8; rush = 1; if (hole > .5) burst(x, y, 16, 420); else blast(x, y, 260 + 900 * upto(.3, 300)); }, home: () => restore.focus({ preventScroll: true }), taken: () => [file, offer].filter((e) => e && !e.hidden).map((e) => e.getBoundingClientRect()) }); file.after(pops.box); });
  });
  document.body.append(layer, meter, file); parts.forEach((p) => { p.inert = true; }); root.classList.add('chaos'); restore.focus({ preventScroll: true });

  // Walls, and the meter, which things can land on.
  const still = (x, y, hw, hh) => ({ x, y, hw, hh, a: 0, vx: 0, vy: 0, w: 0, r: Math.hypot(hw, hh), loose: false, im: 0, ii: 0, wall: true });
  let walls, sides; const build = () => { const m = meter.getBoundingClientRect(), t = 400; walls = sides = [still(W / 2, -t, W, t), still(W / 2, H + t, W, t), still(-t, H / 2, t, H), still(W + t, H / 2, t, H), still(m.left + m.width / 2, m.top + m.height / 2, m.width / 2 + 2, m.height / 2 + 2)]; };
  build();
  // In a frame taller than the window one edge can be out of sight; then use the other.
  const seen = new IntersectionObserver(([e]) => { if (e.intersectionRatio < .5) { meter.classList.toggle('low'); build(); } }, { threshold: .5 }); seen.observe(meter);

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
    burst(x, y, 8 + force / 45, force * .6); if (force > 500) tune?.boom(Math.min(1.5, force / 1100));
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
    burst(at.x, at.y, Math.min(9 - 7 * melt, how / 90), how * .5);
    for (const b of [p, q]) { b.el.style.transition = 'none'; b.el.style.color = RED; clearTimeout(b.red); b.red = setTimeout(() => { b.el.style.transition = ''; b.el.style.color = '#fff'; }, 160); }
    if (p.text && q.text && !p.big && !q.big) { const i = Math.floor(Math.random() * p.text.length), j = Math.floor(Math.random() * q.text.length); [p.text[i], q.text[j]] = [q.text[j], p.text[i]]; write(p); write(q); }
  };

  // Pointer: grab a word and throw it, or press empty space for a blast. Every query costs a little budget.
  let held = null, hand = { x: 0, y: 0 };
  layer.addEventListener('pointerdown', (e) => {
    hand = { x: e.clientX, y: e.clientY }; age += .8; rush = 1;
    if (hole > .5) { burst(hand.x, hand.y, 16, 420); const i = angels.findIndex((o) => o.awake > .5 && Math.hypot(o.px - hand.x, o.py - hand.y) < o.size * least() * .8); if (i >= 0) { angels[i].hop = 1; speak(i); } return; }
    const el = e.target.closest('.loose>span'), b = bodies.find((o) => o.el === el) || bodies.find((o) => !o.awake && o.inside && Math.abs(o.x - hand.x) < o.hw + 4 && Math.abs(o.y - hand.y) < o.hh + 6);
    if (b) { free(b); b.inside = true; held = b; layer.setPointerCapture(e.pointerId); } else blast(e.clientX, e.clientY, 260 + 900 * upto(.3, 300));
  });
  layer.addEventListener('pointermove', (e) => { hand = { x: e.clientX, y: e.clientY }; });
  for (const k of ['pointerup', 'pointercancel']) layer.addEventListener(k, () => { held = null; });
  const stay = (e) => e.preventDefault(); layer.addEventListener('wheel', stay, { passive: false }); layer.addEventListener('touchmove', stay, { passive: false });
  let typed = ''; // typing "angels" (or "elves") is a short cut
  const keys = (e) => { if ('123'.includes(e.key) && hole && !offer?.contains(e.target)) { chosen = true; become(e.key - 1); } typed = (typed + e.key).slice(-6).toLowerCase(); if (/elves$|^angels$/.test(typed) && trip) { age = Math.max(age, ANGELS - 5); round = Math.max(round, 4); } if (e.key === 'Escape') offer?.contains(document.activeElement) ? refuse() : heal(); else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) && !offer?.contains(e.target)) e.preventDefault(); };
  const fit = () => { W = innerWidth; H = innerHeight; resized = true; sheet(); build(); if (soft) trip?.fit(); for (const b of bodies) { free(b); b.x = clamp(b.x, 0, W); b.y = clamp(b.y, 0, H); } };
  addEventListener('keydown', keys); addEventListener('resize', fit); addEventListener('pagehide', done); document.addEventListener('visibilitychange', hear);

  // What the world is doing to them.
  const moods = {
    drift: (b, t) => [Math.sin(b.y / 170 + t * .6) * 130, Math.cos(b.x / 190 - t * .6) * 130],
    down: () => [0, 1000], up: () => [0, -1000], left: () => [-900, 120], right: () => [900, 120],
    whirl: (b) => { const dx = b.x - W / 2, dy = b.y - H * .45, d = Math.hypot(dx, dy) + 60; return [(-dy * 1.5 - dx) / d * 800, (dx * 1.5 - dy) / d * 800]; },
    clump: (b) => { const dx = W / 2 - b.x, dy = H * .42 - b.y, d = Math.hypot(dx, dy) + 80; return [dx / d * 1300, dy / d * 1300]; },
  };
  let mood = 'drift', pull = 0, change = 0, frame = 0, last = performance.now(), age = 0, spent = .1, wild = -1, next = 0, over = 0, swell = 0;
  let soft = 0, melt = 0, hole = 0, rush = 0, flow = 0, moved = 0, rested = false, speaker = -1, saying = '', since = 0, turn = 0, told = [];
  // How far epsilon has got from one value to another, 0 to 1.
  function upto(from, to) { return clamp(Math.log(spent / from) / Math.log(to / from), 0, 1); }
  const often = (perSecond, dt) => Math.random() < perSecond * dt;

  function step(dt, t) {
    const top = 700 + 1500 * upto(1, 100) + 900 * over;
    for (const b of bodies) {
      if (!b.loose) continue;
      const [fx, fy] = moods[mood](b, t); b.vx += fx * pull * dt; b.vy += fy * pull * dt;
      if (b === held) { b.vx = clamp((hand.x - b.x) * 16, -2600, 2600); b.vy = clamp((hand.y - b.y) * 16, -2600, 2600); b.w *= .9; }
      const slow = 1 - dt * (mood === 'drift' ? .5 : .25 + 5 * melt * melt), fast = Math.hypot(b.vx, b.vy); b.vx *= slow; b.vy *= slow; b.w = clamp(b.w * (1 - dt * .8), -9, 9);
      if (fast > top && b !== held) { b.vx *= top / fast; b.vy *= top / fast; }
      if (b.k !== b.grow) { const k = b.k + clamp(b.grow - b.k, -dt * 2.4, dt * 2.4), by = k / b.k; b.k = k; b.hw *= by; b.hh *= by; b.r *= by; b.im /= by * by; b.ii /= by ** 4; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (!b.inside && b.x > b.hw && b.x < W - b.hw && b.y > b.hh && b.y < H - b.hh) b.inside = true;
      if (b.inside) for (const w of walls) if (Math.abs(b.x - w.x) < w.hw + b.r && Math.abs(b.y - w.y) < w.hh + b.r) { const at = touch(b, w); if (at) hit(b, w, at); }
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
  // The words again, as a picture that can be melted.
  const print = () => {
    const at = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.4e6 / (W * H))), w = Math.round(W * at), h = Math.round(H * at);
    if (page.width !== w || page.height !== h) { page.width = w; page.height = h; sharp = at; }
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.clearRect(0, 0, w, h); pen.textAlign = 'center';
    for (const b of bodies) {
      if (!b.awake) continue;
      if (b.said === undefined) { // equations go as plain text, pictures only where the browser lets us read them back
        const img = b.el.querySelector('img'); b.said = null; b.type = b.el.style.font;
        if (img) { try { const test = document.createElement('canvas').getContext('2d'); test.drawImage(img, 0, 0, 1, 1); test.getImageData(0, 0, 1, 1); b.img = img; } catch {} }
        else if (!b.text) { b.said = b.el.querySelector('.katex-html')?.textContent || ''; b.type = `italic ${b.size}px Stix,serif`; }
        pen.font = b.type; const m = pen.measureText('H'); b.base = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      }
      pen.globalAlpha = 1 - hole * (1 - (b.fade ?? 1)); if (pen.globalAlpha < .02) continue;
      const c = Math.cos(b.a) * b.k * sharp, s = Math.sin(b.a) * b.k * sharp; pen.setTransform(c, s, -s, c, b.x * sharp, b.y * sharp);
      if (b.img) { pen.drawImage(b.img, -b.W / 2, -b.H / 2, b.W, b.H); continue; }
      if (!b.text && !b.said) continue;
      pen.font = b.type; pen.fillStyle = b.el.style.color; pen.fillText(b.text ? b.text.join('') : b.said, 0, b.base);
    }
  };
  // In the tunnel nothing falls: everything flies out of the middle, past us, and round again.
  const fly = (dt) => {
    for (const b of bodies) {
      free(b); b.deep ??= .1 + .9 * Math.random(); b.way ??= Math.random() * 6.283; b.deep -= dt * (.04 + .15 * b.deep) * (1 + .5 * rush);
      const again = b.deep < .05; if (again) { b.deep = 1; b.way = Math.random() * 6.283; if (b.text && !b.big && shown.length && Math.random() < .75) b.text = [...(pick(shown).fly() || pick(HEX))]; } // by now most of what flies past is about the visitor
      b.fade = Math.min(clamp((b.deep - .1) / .26, 0, 1), clamp((1 - b.deep) / .08, 0, 1)); // gone before it goes by fast enough to flicker
      const out = Math.max(W, H) * .06 / b.deep, a = b.way + age * .12, x = W / 2 + Math.cos(a) * out, y = H / 2 + Math.sin(a) * out, large = b.big || b.r > 90, k = Math.min(large ? 1.2 : 2.6, (large ? .06 : .2) / b.deep), near = again ? 1 : 1 - Math.exp(-dt * 5 * hole);
      b.x += (x - b.x) * near; b.y += (y - b.y) * near; b.k += (k - b.k) * near; b.a += (Math.sin(a * 2 + b.way) * .5 - b.a) * near;
    }
  };
  // The angels: a great one in the middle, four around it. Places are measured from the centre, upwards, in units of the shorter side.
  const least = () => Math.min(W, H), angels = Array.from({ length: 6 }, () => ({ x: 0, y: 0, size: .1, lean: 0, awake: 0, hop: 0, px: 0, py: 0 }));
  // They have three forms (an eye, a face with wings, a face with faces round it) and fold up to change
  // from one to the next. 1, 2 and 3 choose one and keep it. The eye stays while it has a visitor to look at.
  let form = 0, coming = 0, changed = -9, chosen = false, close = 0;
  const become = (k) => { if (k !== coming) { coming = k; changed = age; } };
  const assemble = (dt) => {
    const m = least(), wide = W / m, tall = H / m, since_ = age - changed, fold = since_ < 1.1 ? 1 - since_ / 1.1 : clamp((since_ - 1.1) / 1.4, 0, 1);
    close += ((them?.mirror && !form ? 1 : 0) - close) * Math.min(1, dt);
    if (since_ > 1.1) form = coming; if (them?.mirror && !chosen) become(0); else if (!chosen && since_ > 17 && age > ANGELS + 27) become((coming + 1) % 3);
    angels.forEach((e, i) => {
      e.awake = i > 4 || age < ANGELS + i * 2.6 ? 0 : Math.max(.01, clamp((age - ANGELS - i * 2.6) / 5, 0, 1) * fold); e.hop = Math.max(0, e.hop - dt * 1.4);
      const pop = .35 + .65 * Math.sin(e.awake * 1.5708), r = i * 1.5708 + .78 + Math.sin(age * .11) * .6 + age * .05, a = r - .1 * Math.sin(2 * r) * Math.sign(wide - tall), up = Math.sin(e.hop * 3.14) * .09;
      e.size = Math.max(.001, (i ? .155 + .03 * Math.min(1, wide * tall - 1) : .36 + .12 * close) * (1 + .06 * Math.sin(age * .8 + i * 2)) * pop);
      e.x = i ? Math.cos(a) * (wide * .5 - .2) : .02 * Math.sin(age * .5); e.y = (i ? Math.sin(a) * (tall * .5 - .2 - 65 / m) - 65 / m : -65 / m + .02 * Math.sin(age * .7)) + up;
      e.lean = .16 * Math.sin(age * .9 + i * 1.7) + e.hop * Math.sin(age * 9) * .15; e.px = W / 2 + e.x * m; e.py = H / 2 - e.y * m;
    });
  };
  const speak = (i) => { // about the visitor two times out of three
    const known = turn % 3 ? shown.map((f) => f.say()).filter((s) => s && !told.includes(s)) : [], old = turn % (3 * SAYINGS.length) / 3 | 0;
    speaker = i; saying = known.length ? pick(known) : SAYINGS[turn % 3 ? turn % SAYINGS.length : old]; told = [...told, saying].slice(-9); turn++; since = age; if (melt) tune?.speak(.5 + saying.length / 17, i);
  };
  const talk = () => {
    if (angels[0].awake < 1) return;
    if (speaker < 0 || age - since > 5.2) speak(turn % 5);
    const e = angels[speaker], n = Math.floor((age - since) * 17), left = 5.2 - age + since; if (e.awake < 1) return;
    const size = W < 700 ? 22 : 32, widest = Math.min(W - 40, 620), lines = [[]]; ink.font = `600 ${size}px ${getComputedStyle(document.body).fontFamily}`; ink.textAlign = 'center';
    for (const word of saying.split(' ')) { if (lines.at(-1).length && ink.measureText([...lines.at(-1), word].join(' ')).width > widest) lines.push([]); lines.at(-1).push(word); }
    // It arrives as hex, a letter at a time, floating, and then makes sense.
    const reach = e.size * least(), h = size * 1.3, above = speaker && e.py - reach * 1.2 - h * lines.length > 150, y0 = clamp(above ? e.py - reach * 1.15 - h * (lines.length - 1) : e.py + reach * 1.12 + h, 150, H - 16 - h * (lines.length - 1)); let at = 0;
    ink.fillStyle = '#fff'; ink.shadowColor = '#020828'; ink.globalAlpha = clamp(left / .7, 0, 1);
    lines.forEach((words, l) => {
      const line = words.join(' '), wide = ink.measureText(line).width, x0 = clamp(e.px, wide / 2 + 20, W - wide / 2 - 20) - wide / 2;
      [...line].forEach((c, k) => { const i = at++; if (i >= n || c === ' ') return; const x = x0 + ink.measureText(line.slice(0, k)).width + ink.measureText(c).width / 2, y = y0 + l * h + Math.sin(age * 2.2 + i * .45) * size * .09, char = i > n - 6 && n < saying.length + 6 ? pick(HEX) : c; ink.shadowBlur = 5; ink.fillText(char, x, y); ink.shadowBlur = size * .8; ink.fillText(char, x, y); }); at++;
    });
    ink.shadowBlur = 0; ink.globalAlpha = 1;
  };
  // Another line in the file every few seconds, all of it before the tunnel, where it comes loose too.
  const tell = (f) => {
    if (shown.includes(f) || !f.value()) return; const row = document.createElement('div'); row.innerHTML = '<b></b><span></span>'; row.firstChild.textContent = f.label; f.row = row.lastChild; f.since = age; const last = them.sum(false)?.row?.parentNode; file.children[1].insertBefore(row, last?.isConnected ? last : null); shown.push(f);
    const list = file.children[1]; list.classList.toggle('long', list.scrollHeight > list.clientHeight + 2);
  };
  const read = () => {
    if (!them || (age < due && age < TUNNEL) || (hole && given.size)) return;
    const left = them.facts.filter((f) => !shown.includes(f)), take = age < TUNNEL ? 1 : left.length; due = age + (TUNNEL - 6 - age) / Math.max(1, left.length);
    for (const f of left) { if (!f.value()) continue; tell(f); if (take === 1) break; }
    if (hole < 1) file.hidden = !shown.length;
  };
  const keep = () => {
    read(); const whole = age > fresh; if (whole) fresh = age + .5;
    if (hole < 1 || age < showing) for (const f of shown) { const n = (age - f.since) * 40; if (!whole && n > 60) continue; const v = f.value(), t = n < v.length + 4 ? [...v].slice(0, n).map((c, i) => c !== ' ' && i > n - 5 ? pick(HEX) : c).join('') : v; if (f.row.textContent !== t) f.row.textContent = t; }
    if (hole) { const o = Math.max(1 - hole, clamp((showing - age) / 2, 0, 1)); file.style.opacity = o; if (!o) file.hidden = true; }
    nag();
  };
  function far(dt, gap) {
    if (!trip?.ok) return;
    const toward = (v, to, pace) => v + clamp(to - v, -pace * dt, pace * dt);
    soft = toward(soft, clamp((age - SMEAR) / 1.2, 0, 1), 2); melt = toward(melt, clamp((age - MELT) / 26, 0, 1), .4); hole = toward(hole, clamp((age - TUNNEL) / 9, 0, 1), .3);
    if (!soft) return;
    if (!moved) { moved = .001; layer.prepend(trip.canvas); layer.classList.add('deep'); bodies.forEach((b) => { if (b.big) free(b); else if (b.inside) wake(b); }); root.classList.add('bare'); }
    if (moved < 1) { moved = Math.min(1, moved + dt); trip.canvas.style.opacity = moved; }
    rush = Math.max(0, rush - dt * .5); flow += dt * (1 + .3 * rush);
    if (hole === 1 && !rested) { rested = true; document.dispatchEvent(new CustomEvent('wild', { detail: { wild, flood: 1, rest: true } })); } // out of sight now
    print(); assemble(dt);
    const m = least(); try { trip.draw({ gap, soft, melt, hole, time: age, flow, angels, speaker: age - since < .6 + saying.length / 17 ? speaker : -9, mirror: them?.mirror, form, eye: [clamp((hand.x - W / 2) / m * 2, -1, 1), clamp((H / 2 - hand.y) / m * 2, -1, 1)] }); } catch { trip = null; layer.classList.remove('deep'); hole = 0; }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const gap = (now - last) / 1000, dt = clamp(gap, 0, .033); last = now; age += dt; spent = .1 * 10 ** (age / DECADE);
    const gone = spent >= 1000; if (gone && !over) { blast(W / 2, H * .45, 1700); change = age + 1.4; }
    over = gone ? clamp((age - 4 * DECADE) / 45, .01, 1) : 0; // and after that it keeps building
    value.textContent = 'ε = ' + (gone ? '∞' : spent < 1 ? spent.toFixed(2) : spent < 10 ? spent.toFixed(1) : Math.round(spent));
    meter.style.setProperty('--spent', Math.round(upto(.1, 1000) * 100) + '%');
    const words = angels[0].awake ? 'They have read your file' : hole ? 'No way back' : gone ? 'No privacy left' : spent <= 1 ? 'Strong privacy' : spent <= 10 ? 'Reasonable privacy' : 'Weak privacy';
    if (verdict.textContent !== words) verdict.textContent = words;

    // The pattern spreads over the page, then gets rougher.
    const level = Math.max(.02, Math.round(upto(.15, 1000) * 50) / 50); if (level !== wild && !rested) { wild = level; document.dispatchEvent(new CustomEvent('wild', { detail: { wild, flood: Math.max(.002, upto(.4, 40)) } })); }
    if (!lit && spent > 2.2) { lit = true; root.classList.add('lit'); for (const b of bodies) if (b.awake) b.el.style.color = '#fff'; }
    if (age > SMEAR && !root.classList.contains('bare')) { bodies.forEach((b) => { if (b.big) free(b); else if (b.inside) wake(b); }); root.classList.add('bare'); }

    // First letters flicker into hex, then words tremble and slip, then they come loose.
    const near = (b) => b.inside && (!b.big || spent > 2.5);
    if (often(1.2 + 14 * upto(.2, 30), dt)) { const b = pick(bodies.filter((o) => o.text && !o.flick && near(o))); if (b) { wake(b); const i = Math.floor(Math.random() * b.text.length), was = b.text[i], now = pick(HEX); b.flick = true; b.text[i] = now; write(b); setTimeout(() => { b.flick = false; if (b.text[i] === now) { b.text[i] = was; write(b); } }, 420 - 280 * upto(.1, 5)); } }
    if (spent > .4 && often(.5 + 1.5 * upto(.4, 3), dt)) { const b = pick(bodies.filter((o) => !o.loose && near(o))); if (b) { wake(b); b.a = spread(.05 + .3 * upto(.4, 3)); b.y += 2 + Math.random() * 9 * upto(.4, 3); } }
    if (spent > 1 && often(.5 + 4 * upto(1, 10) + 30 * upto(10, 40), dt)) { const tied = bodies.filter((b) => !b.loose && (b.inside ? near(b) : spent > 6)); if (tied.length) free(pick(tied)); }
    if (gone && !hole && age > swell) { swell = age + 1.4 - over; for (let i = 0; i < 2 + 6 * over; i++) { const b = pick(bodies); if (b.loose) b.grow = b.big ? pick([.6, .8, 1, 1.2]) : pick([.7, 1, 1.6, 2.2]); } }

    // Weightless at first. Gravity arrives at 10, tips over from 30, and gives up making sense at 100.
    if (hole) mood = 'drift';
    else if (spent < 10) { mood = 'drift'; pull = .12 + .9 * upto(1, 10); }
    else if (spent < 30) { mood = 'down'; pull = .15 + .85 * upto(10, 25); change = age; }
    else if (age > change) {
      const was = mood, from = spent < 100 ? ['down', 'left', 'right', 'up'] : Object.keys(moods); do mood = pick(from); while (mood === was);
      if (was === 'clump') blast(W / 2, H * .42, 1000 + 900 * upto(100, 1000)); else if (over && often(.6, 1)) blast(W * Math.random(), H * Math.random(), 900 + 900 * over);
      pull = .75 + .35 * upto(30, 1000) + 1.1 * over; change = age + (4.6 - 1.8 * upto(30, 1000) - 1.7 * over) * (.8 + .4 * Math.random());
    }
    if (pops) { pops.step(dt, age, { heat: upto(.1, 1000), melt, hole, angels: angels[0].awake }); walls = pops.boxes.slice(-7).map((p) => still(p.x, p.y, p.w / 2, p.h / 2)).concat(sides); }
    if (hole) fly(dt); else { step(dt / 2, age); step(dt / 2, age); }
    if (!hole) for (const b of bodies) if (b.loose && b.inside) for (const w of walls) if (Math.abs(b.x - w.x) < w.hw + b.r && Math.abs(b.y - w.y) < w.hh + b.r) { const at = touch(b, w); if (at) hit(b, w, at); } // the edges come last, so nothing gets squeezed out
    far(dt, gap);
    const shiver = 2.4 * upto(.25, 8); if (!hole) for (const b of bodies) if (b.loose) place(b); else if (b.awake) place(b, spread(shiver), spread(shiver));

    ink.clearRect(0, 0, W, H); ink.textAlign = 'left'; ink.font = '600 16px ui-monospace,Menlo,Consolas,monospace';
    bits = bits.filter((p) => (p.life -= dt * 1.3) > 0);
    for (const p of bits) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ink.globalAlpha = Math.min(1, p.life * 2); ink.fillStyle = p.c; if (p.t) ink.fillText(p.t, p.x, p.y); else ink.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size); }
    ink.globalAlpha = 1; if (hole) talk(); keep();
    tune?.play({ heat: upto(.1, 1000), over, melt, hole, angels: angels[4].awake * .6 + angels[0].awake * .4, rush });
  }

  // Everything goes back to where it was, then the layer goes.
  let healing = false;
  function heal() {
    if (healing) return; healing = true; cancelAnimationFrame(frame); ink.clearRect(0, 0, W, H); seen.disconnect(); meter.remove(); file.remove(); offer?.remove(); pops?.end(); tune?.end(); if (hole) bodies.forEach((b) => place(b));
    root.classList.add('healing'); root.classList.remove('chaos', 'lit', 'bare'); layer.offsetWidth; layer.classList.add('home'); layer.classList.remove('deep'); if (trip) trip.canvas.style.opacity = ''; layer.offsetWidth;
    for (const b of bodies) { clearTimeout(b.red); if (b.text) { b.text = [...b.was]; write(b); } b.el.style.transition = ''; b.el.style.color = b.from; b.a = Math.round(b.a / 6.2832) * 6.2832; b.k = 1; [b.x, b.y] = b.home; if (resized) b.el.style.opacity = 0; place(b); }
    let k = 1; const calm = setInterval(() => { k = Math.max(0, k - .1); document.dispatchEvent(new CustomEvent('wild', { detail: { wild: wild * k, flood: k } })); if (!k) clearInterval(calm); }, 45);
    setTimeout(done, 900);
  }
  function done() {
    if (!running) return; running = false; cancelAnimationFrame(frame);
    removeEventListener('keydown', keys); removeEventListener('resize', fit); removeEventListener('pagehide', done); document.removeEventListener('visibilitychange', hear); them?.stop();
    document.dispatchEvent(new CustomEvent('wild', { detail: { wild: 0, flood: 0 } })); window.CSS?.highlights?.delete('gone'); hidden.forEach((e) => { e.style.visibility = ''; });
    trip?.end(); if (speakers) { window.speakers = null; setTimeout(() => speakers.close().catch(() => {}), 400); } layer.remove(); meter.remove(); file.remove(); offer?.remove(); pops?.end(); parts.forEach((p) => { p.inert = false; }); root.classList.remove('chaos', 'healing', 'lit', 'bare');
    document.getElementById('blow')?.focus({ preventScroll: true });
  }
  restore.addEventListener('click', heal);
  frame = requestAnimationFrame(tick);
};
})();
