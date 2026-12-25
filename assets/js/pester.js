// Pretend pop-ups for chaos mode: the classic scams, one after another, and how each one works
// when you fall for it. They ask for nothing and send nothing: there is nowhere to type, every
// button only turns the pop-up over, and each one says that it is pretend. Keep it that way,
// and don't use the names of real companies.
window.pester = ({ fact, ding, pressed, home, taken }) => {
  const pick = (list) => list[Math.floor(Math.random() * list.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const box = document.createElement('div'); box.className = 'pops';
  // Any press on a pop-up, closing it included, counts as a press on the page.
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const r = b.getBoundingClientRect(); pressed(r.left + r.width / 2, r.top + r.height / 2); }, true);

  // The real ones use whatever the browser gives away, so these do too.
  const ADS = [
    () => ['Congratulations!!!', '★', 'You are visitor number 1,000,000! You have won a phone.', 'Claim my phone', 'Everybody is visitor number 1,000,000. The real one asks for a small delivery fee, because what it wants is your card number.'],
    (o) => o.system && ['Virus alert', '!', `Your ${o.system} has 47 viruses. Your files will be deleted in `, 'Clean my computer', `A page can't look for viruses. It only knew you have ${o.system} because your browser tells every page. The real one gets you to ring a number and let a stranger in.`, { tail: (s) => `0:${String(Math.max(0, 59 - Math.floor(s))).padStart(2, '0')}` }],
    () => ['Private and confidential', '$', 'Dear friend, I am the widow of a prince. He has left $18,500,000 and I would like you to look after it.', 'Help the widow', 'There is a fee to release the money, and then another fee. They sound unlikely because it saves time: only the most trusting people write back.'],
    () => ['Your parcel', '?', 'We tried to deliver your parcel but you were out. Pay £1.45 and we will try again.', 'Pay £1.45', 'Nobody wants the £1.45. They want the card number you pay it with.'],
    () => ['Your supervisor', '@', 'Hi, are you free? I\'m in a meeting and can\'t talk. I need you to buy five gift cards and send me the codes.', 'Of course!', 'Universities get this one all the time. It is easy to look up who somebody works for, and a gift card code is as good as cash. Ask them in person.'],
    () => ['Double your money', '×2', 'Send us 1 coin and get 2 back! For the next four minutes only.', 'Send 1 coin', 'You get none back. These often run on a famous person\'s stolen account.'],
    () => ['New message', '…', 'Hi Mum, I dropped my phone down the toilet. This is my new number, can you text me on it?', 'Text back', 'The next message needs money, today. Ring the old number.'],
    () => ['Journal of Everything', '§', 'Dear Esteemed Professor, we read your paper with great joy and invite you to send us another by Friday.', 'Submit (only $1,999)', 'It prints anything that comes with $1,999. Nobody there has read the paper.'],
    () => ['We value your privacy', '%', 'We and our 1,847 partners would like to follow you around for ever.', 'Accept all', 'This one is mostly legal. The partners are companies that buy what you read.', { no: 'Choose from 1,847 partners' }],
    (o) => o.memory && ['Low memory', '!', `You only have ${o.memory} of memory. Download more for free!`, 'Download memory', `Memory is a part inside the computer, so it can't be downloaded. You would get something else. It knew about your ${o.memory} because ${o.name || 'your browser'} told it.`],
    (o) => o.city && ['Near you', '♥', `3 lonely neural networks near ${o.city} want to talk to you.`, 'Talk to them', `Nobody is near ${o.city}. That came from the time zone on your clock. The real ones chat for weeks before they need money.`],
    () => ['Wait! Don\'t go!', '✉', 'Join our newsletter and get 10% off this PhD.', 'Yes please', 'Not a scam, only rude. Making you insult yourself to say no is called confirmshaming.', { no: 'No, I hate saving money', shy: true }],
    () => ['Are you a robot?', '✓', 'To prove that you aren\'t, press these keys, paste what we copied for you, then press Enter.', 'I am not a robot', 'This one is newer, and nasty. What you paste is a command that installs something. A real check never asks you to paste anything into your computer.'],
    (o) => o.name && o.version && ['Update needed', '↓', `Your ${o.name} is out of date. Install ${o.name} ${o.version + 1} now.`, 'Update now', `Browsers update themselves, and never ask from inside a page. It knew you have ${o.name} ${o.version} because ${o.name} says so to everybody.`],
    () => ['Fun quiz!', '?', 'Which sea creature are you? All we need is your first pet, your first school and your mother\'s maiden name.', 'Start the quiz', 'Those are the answers to your security questions.'],
    () => ['One weird trick', '!', 'PhD students hate him! Local man trains model without any data.', 'Show me the trick', 'There is no trick. There is a subscription, and it is very hard to cancel.', { shy: true }],
    () => ['Hurry!', '2', 'Only 2 left! People reading this page right now: ', 'Save me a place', 'Both numbers were made up on the spot. Researchers have caught real shops doing the same.', { tail: (s) => String(14 + Math.round(5 * Math.sin(s * .7) + 3 * Math.sin(s * 1.9))) }],
    (o) => o.battery && ['Buy now', '↯', `Your battery is at ${o.battery}. Prices go up when it gets to 10%.`, 'Buy quickly', 'Some browsers tell any page how full your battery is, and people in a hurry are easier to sell to.'],
    () => ['IT support', '✱', 'Your university password runs out today. Confirm it now to keep your email.', 'Confirm password', 'There would be a very good copy of your university\'s login page here. Type the real address yourself, and never follow the link.'],
  ], ABOVE = () => ['A message from above', '☼', 'You have been chosen by five angels. A small admin fee applies.', 'Pay the angels', 'Being chosen is free. If there is a fee, nobody chose you.'];
  const known = () => { const b = fact('Browser'), v = b.match(/^(.*) (\d+)[\d.]*$/); return { name: v?.[1], version: +v?.[2], system: fact('System').replace(/ \(.*/, '').replace(/^an? /, ''), memory: fact('Memory').replace(/ or more/, ''), city: fact('Time zone').split('/')[1] ? fact('Time zone').split('/').pop().replace(/_/g, ' ') : '', battery: fact('Battery').split(',')[0] }; };

  let W = innerWidth, H = innerHeight, all = [], queue = [], due = 6, recent = [], shut = 0, blocked = false, now = 0, last = null, stage = { heat: 0, melt: 0, hole: 0, angels: 0 }, hand = { x: -99, y: -99 };
  const make = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; to?.append(e); return e; };
  const drop = (p) => { const focused = p.el.contains(document.activeElement); p.el.remove(); all = all.filter((o) => o !== p); if (focused) home(); };

  const open = (ad, x, y, colour) => {
    const [title, sign, says, go, how, extra = {}] = ad, el = make('div', `pop c${colour ?? Math.floor(Math.random() * 4)}`), p = { el, ad, k: .5, a: (Math.random() - .5) * .07, born: now, dodged: 0, held: false };
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', `Pretend pop-up: ${title}`);
    const top = make('div', 'pop-top', '', el); make('span', '', title, top); const x_ = make('button', '', '×', top); x_.setAttribute('aria-label', 'Close');
    const body = make('div', 'pop-body', '', el); if (sign) make('i', '', sign, body).setAttribute('aria-hidden', 'true'); const words = make('p', '', says, body); if (extra.tail) { p.tail = make('b', '', extra.tail(0), words); p.count = extra.tail; }
    const row = make('div', 'pop-go', '', el), yes = make('button', '', go, row), no = extra.no && make('button', 'pop-no', extra.no, row);
    const foot = make('small', '', 'Pretend pop-up. ', el); if (extra.last) foot.remove(); else make('button', '', 'Block them all', foot).addEventListener('click', block);
    x_.addEventListener('click', () => { drop(p); if (!p.over && !extra.quiet) more(p); });
    if (extra.shy) x_.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && p.dodged < 2 && !p.over) { p.dodged++; top.classList.toggle('flip'); } });
    yes.addEventListener('click', () => { if (p.over || extra.then) { drop(p); extra.then?.(p); return; } turn(p); }); no?.addEventListener('click', () => { if (extra.then) { drop(p); extra.then(p); } else turn(p); });
    const turn = () => { // the other side: how it works
      p.over = true; p.held = true; p.tail = null; el.className = 'pop over'; top.className = 'pop-top'; top.firstChild.textContent = 'How that one works'; words.textContent = how; body.querySelector('i')?.remove(); no?.remove(); yes.textContent = 'OK'; foot.remove(); size(p); p.k = Math.min(p.k, 1.1); p.left = now + 25;
    };
    top.addEventListener('pointerdown', (e) => { if (e.target === x_) return; p.grab = [e.clientX - p.x, e.clientY - p.y]; p.held = true; top.setPointerCapture(e.pointerId); el.parentNode.append(el); });
    top.addEventListener('pointermove', (e) => { if (p.grab) { p.x = e.clientX - p.grab[0]; p.y = e.clientY - p.grab[1]; } }); for (const k of ['pointerup', 'pointercancel']) top.addEventListener(k, () => { p.grab = null; });
    box.append(el); all.push(p); size(p); p.x = x; p.y = y; tidy(p); ding?.(); return p;
  };
  const size = (p) => { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; };
  const tidy = (p) => { p.x = clamp(p.x, p.w / 2 + 6, Math.max(p.w / 2 + 6, W - p.w / 2 - 6)); p.y = clamp(p.y, Math.min(H / 2, 140 + p.h / 2), Math.max(H / 2, H - p.h / 2 - 6)); };
  const next = () => { const o = known(), list = ADS.map((f, i) => [i, f(o)]).filter(([i, ad]) => ad && !recent.includes(i)), [i, ad] = pick(list); recent = [...recent, i].slice(-11); return ad; };
  const spot = () => { // wherever it covers least of the real panels, and never under somebody's hand
    const real = taken(), w = Math.min(304, W - 40), h = 210; let best = [W / 2, H / 2], least = Infinity;
    for (let i = 0; i < 14; i++) { const x = clamp(W * Math.random(), w / 2, W - w / 2), y = clamp(140 + (H - 140) * Math.random(), 140 + h / 2, H - h / 2), lost = real.reduce((a, r) => a + Math.max(0, Math.min(x + w / 2, r.right) - Math.max(x - w / 2, r.left)) * Math.max(0, Math.min(y + h / 2, r.bottom) - Math.max(y - h / 2, r.top)), 0) + (Math.abs(x - hand.x) < 190 && Math.abs(y - hand.y) < 130 ? 1e6 : 0) + 9e3 * Math.random(); if (lost < least) { least = lost; best = [x, y]; } }
    return best;
  };
  const room = () => Math.round(2 + stage.heat * clamp(W * H / 65000, 4, 16));
  // Shutting one brings two, and now and then a question.
  const SURE = (n = 1) => ['Are you sure?', '', n > 1 ? 'Are you sure that you\'re sure?' : 'Did you mean to close that pop-up?', 'Yes', '', { no: 'No', quiet: true, then: (p) => { if (n < 2) queue.push({ at: now + .2, ad: SURE(2), x: p.x + 14, y: p.y + 14 }); } }];
  const more = (p) => { shut++; if (shut % 4 === 0) queue.push({ at: now + .25, ad: SURE(), x: p.x, y: p.y }); else if (stage.heat > .2 && !stage.hole) for (let i = 0; i < 2 && all.length + queue.length < room() + 3; i++) queue.push({ at: now + .3 + i * .25 }); };
  const block = () => { blocked = true; queue = []; const p = all.at(-1), at = p ? [p.x, p.y] : [W / 2, H / 2]; for (const o of [...all]) drop(o); if (!stage.hole) open(['Pop-ups blocked', '', 'All of them. It was that easy.', 'OK', '', { quiet: true, last: true, then: () => {} }], ...at, 0); home(); };

  const moved = (e) => { hand = { x: e.clientX, y: e.clientY }; }; addEventListener('pointermove', moved, { passive: true });
  return {
    box, boxes: [],
    step(dt, age, to) {
      now = age; stage = to; if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; all.forEach((p) => { size(p); tidy(p); }); }
      const { heat, melt, hole, angels } = stage;
      if (!blocked && age > due) {
        if (hole && hole < 1) due = age + .5;
        else if (hole) { // out of the tunnel, and past
          due = age + (angels ? 6 : 2.6); if (all.length < 4) { const p = open(angels && Math.random() < .4 ? ABOVE() : next(), W / 2, H / 2); p.fly = Math.random() * 6.28; p.k = .03; }
        } else {
          due = age + mix(6, 1.1, heat); if (all.length >= room()) { const old = all.find((p) => !p.held && !p.el.contains(document.activeElement)); if (old && heat > .5) drop(old); }
          if (all.length < room()) { if (heat > .45 && W > 700 && Math.random() < .12) { const ad = next(), c = Math.floor(Math.random() * 4), [x, y] = [W * (.2 + .3 * Math.random()), H * .35]; for (let i = 0; i < 6; i++) queue.push({ at: age + i * .14, ad, x: x + i * 26, y: y + i * 26, c }); due += 2; } else open(next(), ...spot()); } // or a whole flight of steps
        }
      }
      for (const q of queue.filter((o) => o.at <= age)) { queue = queue.filter((o) => o !== q); if (!hole) { const [x, y] = q.x == null ? spot() : [q.x, q.y]; open(q.ad || next(), x, y, q.c); } }
      for (const p of [...all]) {
        const t = age - p.born; if (p.tail) { const s = p.count(t); if (p.tail.textContent !== s) p.tail.textContent = s; }
        let sag = 0, clear = 1;
        if (p.left && age > p.left) { drop(p); continue; }
        if (p.held) { p.k += (1 - p.k) * Math.min(1, dt * 8); p.a *= 1 - Math.min(1, dt * 8); if (!p.grab) tidy(p); }
        else if (p.fly !== undefined) { p.k *= Math.exp(dt * .62); p.x = W / 2 + Math.cos(p.fly) * W * .62 * p.k ** 1.15; p.y = H / 2 + Math.sin(p.fly) * H * .62 * p.k ** 1.15; p.a += dt * .12 * Math.sin(p.fly * 3); clear = clamp((p.k - .03) * 14, 0, 1) * clamp((1.5 - p.k) * 3, 0, 1); if (p.k > 1.5) { drop(p); continue; } }
        else if (hole) { p.gone = (p.gone || 0) + dt; const s = clamp(p.gone / 2.2, 0, 1), r = Math.hypot(p.x - W / 2, p.y - H / 2) * Math.exp(-dt * 2.2 * s * 1.6), a = Math.atan2(p.y - H / 2, p.x - W / 2) + dt * 1.6 * s; p.x = W / 2 + Math.cos(a) * r; p.y = H / 2 + Math.sin(a) * r; p.k = 1 - s * s; p.a += dt * 3 * s; if (s >= 1) { drop(p); continue; } } // down the hole
        else { p.k += (1 - p.k) * Math.min(1, dt * 16); if (melt) { sag = melt; p.y += dt * 26 * melt * (.4 + .6 * Math.abs(Math.sin(p.born * 7))); if (p.y - p.h / 2 > H) { drop(p); continue; } } }
        const wide = `translate(${p.x - p.w / 2}px,${p.y - p.h / 2}px) rotate(${p.a}rad) scale(${p.k},${p.k * (1 + sag * .5)})`; p.el.style.transform = sag ? `${wide} skewY(${8 * sag * Math.sin(age * .8 + p.born * 3)}deg)` : wide; p.el.style.opacity = clear;
      }
      this.boxes = hole ? [] : all.filter((p) => age - p.born > .25);
    },
    end() { all = []; queue = []; blocked = true; removeEventListener('pointermove', moved); box.remove(); },
  };
};
