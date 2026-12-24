// What any page can tell about the person reading it, without asking. chaos.js shows it a
// line at a time as the privacy budget runs out. All of it is read in the visitor's own
// browser and stays there: nothing here is sent anywhere, or saved.
window.you = () => {
  const n = navigator, facts = [], began = performance.now(), quietly = (f) => { try { return f() || ''; } catch { return ''; } };
  const add = (label, value, say, fly) => { const fact = { label, value: () => quietly(value), say: () => quietly(say || (() => '')), fly: () => quietly(fly || value) }; facts.push(fact); return fact; };
  const name = (kind, code) => new Intl.DisplayNames(['en'], { type: kind }).of(code), is = (query) => matchMedia(query).matches;
  const zone = quietly(() => Intl.DateTimeFormat().resolvedOptions().timeZone), city = zone.includes('/') ? zone.split('/').pop().replace(/_/g, ' ') : '';
  const seconds = () => performance.now() / 1000, span = (s) => s < 60 ? `${Math.floor(s)} seconds` : `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s`;
  const clock = (options) => new Date().toLocaleString('en-GB', options);

  // Browser and system: newer browsers answer directly, the rest leave it in a line of text.
  const ua = n.userAgent, find = (re) => (ua.match(re) || [])[1];
  let browser = quietly(() => { const b = n.userAgentData.brands.filter((o) => !/not.?a.?brand/i.test(o.brand)).sort((a, b) => /Chromium/.test(a.brand) - /Chromium/.test(b.brand))[0]; return `${b.brand} ${b.version}`; })
    || (find(/Firefox\/(\d+)/) && 'Firefox ' + find(/Firefox\/(\d+)/)) || (find(/Edg\/(\d+)/) && 'Edge ' + find(/Edg\/(\d+)/)) || (find(/(?:Chrome|CriOS)\/(\d+)/) && 'Chrome ' + find(/(?:Chrome|CriOS)\/(\d+)/)) || (find(/Version\/([\d.]+).*Safari/) && 'Safari ' + find(/Version\/([\d.]+).*Safari/)) || '';
  let system = quietly(() => n.userAgentData.platform) || (/iPhone/.test(ua) ? 'an iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1) ? 'an iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : ''), model = '';
  n.userAgentData?.getHighEntropyValues?.(['model', 'architecture', 'bitness']).then((v) => { model = v.model || [v.architecture, v.bitness && v.bitness + '-bit'].filter(Boolean).join(', '); }).catch(() => {});
  let battery, devices = ''; n.getBattery?.().then((b) => { battery = b; }).catch(() => {});
  n.mediaDevices?.enumerateDevices?.().then((list) => { const count = (kind, word) => { const k = list.filter((d) => d.kind === kind).length; return k ? `${k} ${word}${k > 1 ? 's' : ''}` : ''; }; devices = [count('videoinput', 'camera'), count('audioinput', 'microphone')].filter(Boolean).join(', '); }).catch(() => {});
  const chip = quietly(() => {
    const gl = document.createElement('canvas').getContext('webgl'), more = gl.getExtension('WEBGL_debug_renderer_info'), full = gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER).replace(/\((R|TM)\)/gi, ''); gl.getExtension('WEBGL_lose_context')?.loseContext();
    return (full.match(/ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,(]+)/)?.[1] || full).replace(/^Mesa /, '').replace(/ (Direct3D|OpenGL|Vulkan).*/, '').trim().slice(0, 40);
  });
  // Which of these fonts are installed: a missing one comes out as wide as the fallback.
  const fonts = quietly(() => {
    const pen = document.createElement('canvas').getContext('2d'), wide = (f) => { pen.font = `72px ${f}`; return pen.measureText('mmmwwwlli01').width; }, plain = ['monospace', 'serif'].map((f) => [f, wide(f)]);
    return ['Arial', 'Avenir', 'Calibri', 'Cambria', 'Cantarell', 'Comic Sans MS', 'Consolas', 'DejaVu Sans', 'Fira Code', 'Futura', 'Georgia', 'Gill Sans', 'Helvetica Neue', 'Impact', 'JetBrains Mono', 'Latin Modern Roman', 'Menlo', 'Noto Sans', 'Optima', 'Palatino', 'Papyrus', 'Roboto', 'Segoe UI', 'Source Code Pro', 'Tahoma', 'Ubuntu', 'Verdana'].filter((f) => plain.some(([p, w]) => wide(`"${f}",${p}`) !== w));
  }) || [];

  // Smaller things that add up.
  let hertz = 0; { const at = []; const beat = (t) => { at.push(t); if (at.length < 32) requestAnimationFrame(beat); else { const gaps = at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b); hertz = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240].reduce((a, b) => Math.abs(b - 1000 / gaps[15]) < Math.abs(a - 1000 / gaps[15]) ? b : a); } }; requestAnimationFrame(beat); }
  let keys = ''; n.keyboard?.getLayoutMap?.().then((m) => { const q = m.get('KeyQ'), order = q === 'a' ? 'AZERTY' : m.get('KeyY') === 'z' ? 'QWERTZ' : q === "'" ? 'Dvorak' : 'QWERTY'; keys = (order === 'QWERTY' && m.get('Backslash') === '#' ? 'British ' : '') + order; }).catch(() => {});
  const bait = document.createElement('div'); bait.className = 'adsbox ad-banner'; bait.innerHTML = '&nbsp;'; bait.style.cssText = 'position:absolute;left:-999px'; document.body.append(bait); let blocker = null; setTimeout(() => { blocker = !bait.offsetHeight; bait.remove(); }, 400);
  const sums = quietly(() => { const t = performance.now(); let x = 1; for (let i = 0; i < 4e6; i++) x = Math.imul(x, 1103515245) + 12345 | 0; return 4e6 / Math.max(.5, performance.now() - t) / 1000 + (x && 0); });
  quietly(() => speechSynthesis.getVoices());

  // What the visitor does while this is running.
  const seen = { moved: 0, presses: 0, keys: [], x: null, y: 0, away: 0, gone: 0, left: 0 };
  const on = { pointermove(e) { if (seen.x !== null) seen.moved += Math.hypot(e.clientX - seen.x, e.clientY - seen.y); seen.x = e.clientX; seen.y = e.clientY; }, pointerdown() { seen.presses++; }, keydown() { seen.keys.push(performance.now()); }, blur() { seen.left ||= performance.now(); }, focus() { const t = seen.left && performance.now() - seen.left; if (t > 1500) { seen.gone += t; seen.away++; } seen.left = 0; } };
  for (const k in on) addEventListener(k, on[k], { passive: true, capture: true });
  const metres = () => seen.moved / 96 * .0254;

  add('Time where you are', () => clock({ weekday: 'long', hour: '2-digit', minute: '2-digit' }), () => { const h = new Date().getHours(); return h < 5 ? 'you should be asleep' : h < 12 ? `${clock({ weekday: 'long' })} morning, and you are here` : h < 18 ? `${clock({ weekday: 'long' })} afternoon, and you are here` : `${clock({ weekday: 'long' })} night, and you are here`; });
  add('Time zone', () => zone, () => city && `your clock says ${city}`, () => city || zone);
  add('Languages', () => [...new Set(n.languages)].slice(0, 4).map((l) => name('language', l)).join(', '), () => `you think in ${name('language', n.language.split('-')[0])}`, () => name('language', n.language));
  add('Browser', () => browser, () => `we live in ${browser.replace(/ [\d.]+$/, '')} now`);
  add('System', () => system + (model && ` (${model})`), () => system && `${/^an /.test(system) ? system : (/^[aeiou]/i.test(system) ? 'an ' : 'a ') + system} person. noted`, () => model || system.replace(/^an /, ''));
  add('Screen', () => `${screen.width} × ${screen.height}${devicePixelRatio > 1 ? `, ${+devicePixelRatio.toFixed(2)}× sharp` : ''}`, () => `${screen.width} by ${screen.height} is a nice window`, () => `${screen.width} × ${screen.height}`);
  add('This window', () => `${innerWidth} × ${innerHeight}`);
  add('Pointing with', () => is('(pointer:coarse)') ? 'a finger' : 'a mouse or trackpad');
  add('Screen quality', () => [hertz && `redrawn ${hertz} times a second`, is('(dynamic-range:high)') ? 'HDR' : is('(color-gamut:p3)') && 'wide colour'].filter(Boolean).join(', '), null, () => hertz && `${hertz} Hz`);
  add('Another screen', () => screen.isExtended && 'Yes, there is a second one', () => screen.isExtended && 'what is on your other screen', () => '');
  add('Graphics chip', () => chip, () => `your ${chip} is getting warm`);
  add('Processor', () => n.hardwareConcurrency && `${n.hardwareConcurrency} threads`, () => `${n.hardwareConcurrency} threads and all of them talk`);
  add('Speed', () => sums && `about ${sums > 1000 ? (sums / 1000).toFixed(1) + ' billion' : Math.round(sums / 10) * 10 + ' million'} sums a second`);
  add('Memory', () => n.deviceMemory && `${n.deviceMemory} GB${n.deviceMemory >= 8 ? ' or more' : ''}`);
  add('Battery', () => battery && `${Math.round(battery.level * 100)}%, ${battery.charging ? 'plugged in' : 'not plugged in'}`, () => battery && `your battery is at ${Math.round(battery.level * 100)}%`);
  add('Connection', () => { const c = n.connection; return c && [c.type && c.type !== 'unknown' ? c.type : '', c.downlink && `about ${c.downlink} Mb/s`, c.rtt && `${c.rtt} ms away`].filter(Boolean).join(', '); });
  add('Camera, microphone', () => devices, () => devices && `${devices}. we only counted`);
  add('Sound comes out', () => { const s = window.speakers, late = s?.outputLatency; return late && `${Math.round(late * 1000)} ms late${late > .12 ? ', so probably wireless' : ''}`; }, () => window.speakers?.outputLatency > .12 && 'we are in your headphones', () => '');
  add('Keyboard', () => keys);
  add('Ad blocker', () => blocker === null ? '' : blocker ? 'Yes' : 'No', () => blocker && 'you blocked the adverts. not us', () => '');
  add('Voices installed', () => { const v = speechSynthesis.getVoices(); return v.length && `${v.length}, in ${new Set(v.map((o) => o.lang.slice(0, 2))).size} languages`; }, null, () => '');
  add('Fonts installed', () => fonts.length && `${fonts.slice(0, 5).join(', ')}${fonts.length > 5 ? ` and ${fonts.length - 5} more` : ''}`, () => fonts.includes('Comic Sans MS') && 'we found your Comic Sans', () => pick(fonts));
  add('You prefer', () => is('(prefers-color-scheme:dark)') ? 'the dark' : 'the light', () => is('(prefers-color-scheme:dark)') ? 'you like the dark. so do we' : '', () => is('(prefers-color-scheme:dark)') ? 'the dark' : 'the light');
  add('Do not track', () => n.globalPrivacyControl || n.doNotTrack === '1' ? 'You asked. It is only a request' : 'You haven\'t asked', () => n.globalPrivacyControl || n.doNotTrack === '1' ? 'you asked not to be tracked. we noticed' : 'you never asked us not to look', () => 'do not track');
  add('You came from', () => { const from = document.referrer && new URL(document.referrer).host; return !from ? 'It would not say' : from === location.host ? 'Another page here' : from; }, () => { const from = new URL(document.referrer).host; return from !== location.host && `you came from ${from}`; });
  add('Pages back in this tab', () => String(Math.max(0, history.length - 1)), () => history.length > 2 && `${history.length - 1} pages back, you were someone else`, () => '');
  add('Distance to the server', () => { const e = performance.getEntriesByType('navigation')[0], ms = e && Math.round(e.responseStart - e.requestStart); return ms > 0 && `${ms} ms there and back`; }, null, () => '');
  add('You held out for', () => `${span(began / 1000)} before pressing the button`, () => `you lasted ${span(began / 1000)}`, () => '');
  add('Time on this page', () => span(seconds()), () => `you have been here for ${span(seconds())}`);
  add('Pointer travelled', () => metres() > .05 && `${metres().toFixed(1)} metres, ${seen.presses} press${seen.presses === 1 ? '' : 'es'}`, () => metres() > .3 && `your hand has moved ${metres().toFixed(1)} metres`, () => metres() > .05 && `${metres().toFixed(1)} metres`);
  add('Typing speed', () => { const gaps = seen.keys.slice(1).map((t, i) => t - seen.keys[i]).filter((g) => g < 1500).sort((a, b) => a - b); return gaps.length > 3 && `about ${Math.round(12000 / gaps[gaps.length >> 1] / 5) * 5} words a minute`; });
  add('Looked away', () => seen.away && `${seen.away === 1 ? 'Once' : seen.away === 2 ? 'Twice' : seen.away + ' times'}, for ${span(seen.gone / 1000)}`, () => seen.away && 'you looked away. we waited', () => '');
  add('IP address', () => facts.some((f) => f.sent) ? 'GitHub, who host this site, and GeoJS can see it' : 'GitHub, who host this site, can see it. This page can\'t', null, () => '');
  // All of the steady ones together are close to unique.
  add('You, as one code', () => { let a = 0x811c9dc5, b = 0x1b873593; for (const c of [ua, zone, n.languages, screen.width, screen.height, screen.colorDepth, devicePixelRatio, chip, n.hardwareConcurrency, n.deviceMemory, n.maxTouchPoints, fonts].join('|')) { a = Math.imul(a ^ c.charCodeAt(0), 0x01000193); b = Math.imul(b ^ c.charCodeAt(0), 0x5bd1e995) ^ b >>> 13; } return [a, b].map((v) => (v >>> 0).toString(16).padStart(8, '0').toUpperCase()).join(' '); }, () => 'there may be nobody else quite like you');
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // What it can tell once somebody says yes. Each of these runs only if its own box was
  // ticked (chaos.js asks), and hands back the new lines.
  const date = (t) => new Date(t).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), gather = (f) => { const from = facts.length; f(); return facts.slice(from); }, sorry = (label, why) => gather(() => add(label, () => why, null, () => ''));
  const visits = () => gather(() => {
    const k = window.known?.read(); if (!k) return; const pages = Object.entries(k.pages).sort((a, b) => b[1] - a[1]), shy = (p) => p.length > 26 ? p.slice(0, 24) + '…' : p;
    add('Visits', () => k.visits > 1 ? `${k.visits}, the first on ${date(k.first)}` : 'This is the first it will remember', () => k.visits > 1 ? `welcome back. this is visit ${k.visits}` : 'now we will know you when you come back', () => k.visits > 1 && `visit ${k.visits}`);
    if (k.before) add('Last here', () => date(k.before), () => `we have been waiting since ${new Date(k.before).toLocaleString('en-GB', { weekday: 'long' })}`);
    add('Pages opened', () => pages.slice(0, 4).map(([p, c]) => shy(p) + (c > 1 ? ` (${c} times)` : '')).join(', '), () => pages[0][1] > 1 && `you keep going back to ${shy(pages[0][0])}`, () => shy(pick(pages)[0]));
    if (k.seconds > 60) add('Time spent here, ever', () => span(k.seconds + seconds()), () => `you have given us ${span(k.seconds + seconds())}`);
  });
  let mirror = null, over = false;
  const ask = {
    remember: async () => { window.known?.meet(true); const fresh = visits(); return fresh.length ? fresh : sorry('Visits', 'Your browser would not keep the note'); },
    place: () => new Promise((done) => { if (!n.geolocation) return done(sorry('Where you are', 'Your browser would not say')); n.geolocation.getCurrentPosition(({ coords: c }) => done(gather(() => {
      const rad = Math.PI / 180, from = [51.4545, -2.5879], h = Math.sin((c.latitude - from[0]) * rad / 2) ** 2 + Math.cos(from[0] * rad) * Math.cos(c.latitude * rad) * Math.sin((c.longitude - from[1]) * rad / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h)), way = km < 10 ? km.toFixed(1) : Math.round(km);
      add('Where you are', () => `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}, to within ${Math.round(c.accuracy)} metres`, () => `we can stand within ${Math.round(c.accuracy)} metres of you`, () => `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}`);
      add('From Bristol', () => `${way} km`, () => km < 8 ? 'you are in Bristol. so are we' : `you are ${way} km from Bristol`, () => `${way} km`);
      if (c.altitude) add('Height above the sea', () => `${Math.round(c.altitude)} metres`); if (c.speed > .5) add('Moving at', () => `${(c.speed * 3.6).toFixed(0)} km an hour`, () => 'where are you going');
    })), () => done(sorry('Where you are', 'You or your browser said no')), { timeout: 20000 }); }),
    face: async () => {
      try { const stream = await n.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } } }); if (over) { stream.getTracks().forEach((t) => t.stop()); return []; } mirror = document.createElement('video'); mirror.muted = mirror.playsInline = true; mirror.srcObject = stream; await mirror.play(); } catch { return sorry('Your face', 'You or your browser said no'); }
      const list = await n.mediaDevices.enumerateDevices().catch(() => []), named = [...new Set(list.map((d) => d.label.replace(/ \([0-9a-f:]+\)$|^Default - /g, '')).filter(Boolean))];
      return gather(() => { add('Your face', () => 'Look into the middle of the big eye', () => pick(['there you are', 'hello', 'you look well']), () => 'there you are'); if (named.length) add('Your devices by name', () => named.slice(0, 5).join(', '), () => `we like your ${pick(named)}`, () => pick(named)); });
    },
    // The one thing here that leaves the browser: it asks geojs.io, who then see the address, as the card says.
    address: async () => {
      try { const g = await (await fetch('https://get.geojs.io/v1/ip/geo.json', { credentials: 'omit', referrerPolicy: 'no-referrer' })).json(), where = [g.city, g.region !== g.city && g.region, g.country].filter(Boolean).join(', ');
        return gather(() => { const f = add('Internet address', () => g.ip, () => 'we wrote down your address'); f.sent = true; add('Which points to', () => where, () => g.city && `the internet says you are near ${g.city}`, () => g.city || g.country); add('Your provider', () => g.organization_name, () => `say hello to ${g.organization_name}`); if (g.timezone && zone) add('Clock and address', () => g.timezone === zone ? 'They agree' : `Don't match: ${g.timezone} and ${zone}. A VPN?`, () => g.timezone !== zone && 'your clock and your address disagree', () => ''); });
      } catch { return sorry('Internet address', 'The lookup was blocked'); }
    },
  };
  visits();
  return { facts, ask, get mirror() { return mirror; }, stop() { over = true; mirror?.srcObject.getTracks().forEach((t) => t.stop()); mirror = null; for (const k in on) removeEventListener(k, on[k], { capture: true }); } };
};
