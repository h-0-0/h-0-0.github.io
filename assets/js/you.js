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
  n.userAgentData?.getHighEntropyValues?.(['model', 'architecture', 'bitness', 'platformVersion']).then((v) => { const major = parseInt(v.platformVersion); system += system === 'Windows' ? (major > 12 ? ' 11' : major ? ' 10' : '') : major && system !== 'Linux' ? ' ' + v.platformVersion.replace(/(\.0)+$/, '') : ''; model = v.model || [v.architecture, v.bitness && v.bitness + '-bit'].filter(Boolean).join(', '); }).catch(() => {});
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
  let unlock = false; window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then((y) => { unlock = y; }).catch(() => {});
  let disk = 0; n.storage?.estimate?.().then(({ quota }) => { disk = quota / .6e9; }).catch(() => {}); // several browsers offer a page 60% of the disk
  const big = document.createElement('p'); big.style.cssText = 'font-size:medium;position:absolute;visibility:hidden'; document.body.append(big); const letters = quietly(() => parseFloat(getComputedStyle(big).fontSize)); big.remove();
  // Some add-ons leave marks on every page.
  const addons = () => { const b = document.body, h = document.documentElement; return [['Grammarly', b.hasAttribute('data-gr-ext-installed') || b.hasAttribute('data-new-gr-c-s-check-loaded')], ['Dark Reader', h.hasAttribute('data-darkreader-mode') || h.hasAttribute('data-darkreader-scheme')], ['LanguageTool', h.hasAttribute('data-lt-installed')], ['ColorZilla', b.hasAttribute('cz-shortcut-listen')], ['a crypto wallet', !!window.ethereum], ['Google Translate', /translated-/.test(h.className)]].filter(([, y]) => y).map(([w]) => w); };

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
  add('Disk', () => disk > 60 && disk < 2e4 && `about ${disk > 950 ? (disk / 1000).toFixed(1) + ' TB' : Math.round(disk / 10) * 10 + ' GB'}`, null, () => '');
  add('Fingerprint or face lock', () => unlock && 'This device has one', () => unlock && 'you unlock this with your finger, or your face', () => '');
  add('Apple Pay', () => window.ApplePaySession?.canMakePayments() && 'Yes', () => window.ApplePaySession?.canMakePayments() && 'you could pay us', () => '');
  add('Battery', () => battery && `${Math.round(battery.level * 100)}%, ${battery.charging ? 'plugged in' : 'not plugged in'}`, () => battery && `your battery is at ${Math.round(battery.level * 100)}%`);
  add('Connection', () => { const c = n.connection; return c && [c.type && c.type !== 'unknown' ? c.type : '', c.downlink && `about ${c.downlink} Mb/s`, c.rtt && `${c.rtt} ms away`].filter(Boolean).join(', '); });
  add('Camera, microphone', () => devices, () => devices && `${devices}. we only counted`);
  add('Sound comes out', () => { const s = window.speakers, late = s?.outputLatency; return late && `${Math.round(late * 1000)} ms late${late > .12 ? ', so probably wireless' : ''}`; }, () => window.speakers?.outputLatency > .12 && 'we are in your headphones', () => '');
  add('Keyboard', () => keys);
  add('Ad blocker', () => blocker === null ? '' : blocker ? 'Yes' : 'No', () => blocker && 'you blocked the adverts. not us', () => '');
  add('Add-ons', () => addons().join(', '), () => addons()[0] && `${addons()[0]} is watching too`);
  add('Text size', () => letters && letters !== 16 && `${letters} pixels, ${letters > 16 ? 'larger' : 'smaller'} than most`, null, () => '');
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
  let mirror = null, over = false, spot = null, town = '', guess = null, room = '', held = '', copied = '', inner = false; const ends = []; // ends: what to switch off on leaving
  const no = 'You or your browser said no', wait = (ms) => new Promise((f) => setTimeout(f, ms)), every = (ms, f) => { const t = setInterval(f, ms); ends.push(() => clearInterval(t)); };
  const apart = (a, b) => { const r = Math.PI / 180, h = Math.sin((a.lat - b.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((a.lon - b.lon) * r / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h)); return km < 10 ? +km.toFixed(1) : Math.round(km); }, BRISTOL = { lat: 51.4545, lon: -2.5879 };
  const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const compare = () => { if (spot && guess) add('Your address was out by', () => `${apart(spot, guess)} km`, () => `your internet address was only ${apart(spot, guess)} km out`); };
  // When the sun goes down somewhere today, from where it is and the date alone.
  const sunset = ({ lat, lon }) => { const r = Math.PI / 180, day = Math.round(Date.now() / 864e5 - 10957.5 + .0008) - lon / 360, M = (357.5291 + .98560028 * day) * r, L = M + (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + 282.9372) * r, d = Math.asin(Math.sin(L) * Math.sin(23.44 * r)), w = Math.acos((Math.sin(-.833 * r) - Math.sin(lat * r) * Math.sin(d)) / (Math.cos(lat * r) * Math.cos(d))); return new Date((day + 10957.5 + .0053 * Math.sin(M) - .0069 * Math.sin(2 * L) + w / r / 360) * 864e5); };
  // Camera and microphone. Once either is allowed, some browsers also tell the page its address on the
  // home network. Nobody is contacted for that: the connection is given no server to talk to.
  const open_ = async (what) => { const stream = await n.mediaDevices.getUserMedia(what), stop = () => stream.getTracks().forEach((t) => t.stop()); if (over) { stop(); throw 0; } ends.push(stop); return stream; };
  const also = async () => {
    if (inner) return []; inner = true; const found = new Set(), list = await n.mediaDevices.enumerateDevices().catch(() => []), named = [...new Set(list.map((d) => d.label.replace(/ \([0-9a-f:]+\)$|^Default - /g, '')).filter(Boolean))];
    try { const line = new RTCPeerConnection(); line.createDataChannel(''); line.onicecandidate = ({ candidate: c }) => { const a = c?.candidate.split(' ')[4]; if (a && !/\.local$/.test(a)) found.add(a); }; await line.setLocalDescription(await line.createOffer()); await wait(900); line.close(); } catch {}
    return gather(() => { if (named.length) add('Your devices by name', () => named.slice(0, 5).join(', '), () => `we like your ${pick(named)}`, () => pick(named)); if (found.size) add('Address inside your network', () => [...found].slice(0, 2).join(', '), () => 'you let us look, so we saw your home network too', () => [...found][0]); });
  };
  const colour = (r, g, b) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, c = hi - lo; if (hi < 45) return 'black'; if (c < 22 || c / hi < .14) return l > 185 ? 'white' : l > 105 ? 'light grey' : 'dark grey'; const h = (hi === r ? (g - b) / c + 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4) % 6 * 60; return (l < 70 ? 'dark ' : l > 175 ? 'pale ' : '') + (h < 15 || h > 340 ? 'red' : h < 42 ? (l < 110 ? 'brown' : 'orange') : h < 68 ? 'yellow' : h < 165 ? 'green' : h < 195 ? 'turquoise' : h < 255 ? 'blue' : h < 290 ? 'purple' : 'pink'); };
  // Skin gets very slightly redder with each heartbeat, too little to see but enough for a camera. This looks
  // for one steady beat in the last twelve seconds, and says nothing if there isn't a clear one.
  const beat = (at) => {
    const last = at.at(-1).t, own = at.filter((o) => o.t > last - 12); if (own.length < 90 || last - own[0].t < 9) return 0;
    const N = Math.floor((last - own[0].t) * 20), v = []; for (let i = 0, k = 0; i < N; i++) { const t = own[0].t + i / 20; while (own[k + 1].t < t) k++; v.push(own[k].v + (own[k + 1].v - own[k].v) * (t - own[k].t) / (own[k + 1].t - own[k].t)); }
    const flat = v.map((x, i) => { const near = v.slice(Math.max(0, i - 10), i + 11); return (x - near.reduce((a, b) => a + b) / near.length) * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); });
    let best = 0, top = 0, all = 0, k = 0; for (let f = .8; f < 2.6; f += .02, k++) { let a = 0, b = 0; flat.forEach((x, i) => { a += x * Math.cos(.314159 * f * i); b += x * Math.sin(.314159 * f * i); }); const p = a * a + b * b; all += p; if (p > top) { top = p; best = f; } }
    return top > 8.5 * all / k ? best * 60 : 0;
  };
  // How high a voice is: how far along the sound has to be slid before it matches itself.
  const pitch = (x, rate) => { const from = Math.floor(rate / 400), to = Math.floor(rate / 70), n_ = x.length - to; let zero = 0, best = 0, at = 0; for (let i = 0; i < n_; i++) zero += x[i] * x[i]; const r = []; for (let d = from; d <= to; d++) { let s = 0, e = 0; for (let i = 0; i < n_; i += 2) { s += x[i] * x[i + d]; e += x[i + d] * x[i + d]; } r[d] = 2 * s / Math.sqrt(zero * 2 * e || 1); if (r[d] > best) best = r[d]; } for (let d = from + 1; d < to; d++) if (r[d] > .93 * best && r[d] >= r[d - 1] && r[d] >= r[d + 1]) { at = d; break; } return best > .8 && at ? rate / at : 0; };
  // What a camera writes inside a photo.
  const inside = (buf) => {
    const b = new Uint8Array(buf), out = {}; let at = 0; for (let i = 0; i < b.length - 14; i++) if (b[i] === 69 && b[i + 1] === 120 && b[i + 2] === 105 && b[i + 3] === 102 && !b[i + 4] && !b[i + 5] && b[i + 6] === b[i + 7] && (b[i + 6] === 73 || b[i + 6] === 77)) { at = i + 6; break; }
    if (!at) return out; const v = new DataView(buf, at), le = b[at] === 73, u2 = (o) => v.getUint16(o, le), u4 = (o) => v.getUint32(o, le);
    const list = (dir) => { const got = {}; for (let k = 0, c = u2(dir); k < c; k++) { const e = dir + 2 + k * 12, type = u2(e + 2), many = u4(e + 4), size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8][type] || 1, o = size * many > 4 ? u4(e + 8) : e + 8; got[u2(e)] = type === 2 ? String.fromCharCode(...b.subarray(at + o, at + o + Math.min(many, 80))).replace(/\0[^]*/, '').trim() : type === 5 ? [0, 1, 2].slice(0, many).map((i) => u4(o + i * 8) / (u4(o + i * 8 + 4) || 1)) : type === 3 ? u2(o) : u4(o); } return got; };
    const main = list(u4(4)), more = main[0x8769] ? list(main[0x8769]) : {}, gps = main[0x8825] ? list(main[0x8825]) : {}, turn = (d, neg) => (d[0] + d[1] / 60 + d[2] / 3600) * (neg ? -1 : 1);
    const when = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(more[0x9003] || main[0x132] || ''); if (when) out.when = new Date(+when[1], when[2] - 1, +when[3], +when[4], +when[5]);
    const make = main[0x10f] || '', type = main[0x110] || ''; out.camera = type.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]) ? type : `${make} ${type}`.trim(); out.edited = /[a-z]{4}/i.test(main[0x131] || '') ? main[0x131] : '';
    if (gps[2]?.length === 3 && gps[4]?.length === 3 && (gps[2][0] || gps[4][0])) out.spot = { lat: turn(gps[2], gps[1] === 'S'), lon: turn(gps[4], gps[3] === 'W') }; return out;
  };
  // Everything so far as one sentence.
  let altogether; const sum = (make = true) => altogether ||= make && add('Put together', () => {
    const h = new Date().getHours(), k = window.known?.read(), parts = [spot ? `${apart(spot, BRISTOL) < 8 ? 'in Bristol' : `${apart(spot, BRISTOL)} km from Bristol`}` : town && `in or near ${town}`, is('(pointer:coarse)') ? 'on a phone or tablet' : battery && !(battery.charging && battery.level === 1) ? 'on a laptop' : 'at a computer', held, room && `in a ${room} room`, k?.visits > 1 && `back for visit ${k.visits}`].filter(Boolean), end = [copied && `who just copied ${copied}`, h < 5 && 'who should be asleep'].filter(Boolean);
    return `Somebody ${parts.join(', ')}${end.length ? ', ' + end.join(' and ') : ''}`;
  }, null, () => '');
  const ask = {
    remember: async () => { window.known?.meet(true); const fresh = visits(); return fresh.length ? fresh : sorry('Visits', 'Your browser would not keep the note'); },
    place: () => new Promise((done) => { if (!n.geolocation) return done(sorry('Where you are', 'Your browser would not say')); n.geolocation.getCurrentPosition(({ coords: c }) => done(gather(() => {
      spot = { lat: c.latitude, lon: c.longitude }; const way = apart(spot, BRISTOL), down = sunset(spot);
      add('Where you are', () => `${spot.lat.toFixed(5)}, ${spot.lon.toFixed(5)}, to within ${Math.round(c.accuracy)} metres`, () => `we can stand within ${Math.round(c.accuracy)} metres of you`, () => `${spot.lat.toFixed(4)}, ${spot.lon.toFixed(4)}`);
      add('From Bristol', () => `${way} km`, () => way < 8 ? 'you are in Bristol. so are we' : `you are ${way} km from Bristol`, () => `${way} km`);
      if (+down) add('The sun there', () => `${down < Date.now() ? 'Went' : 'Goes'} down at ${down.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`, () => down < Date.now() ? 'it is dark where you are' : 'we know when it gets dark where you are');
      if (c.altitude) add('Height above the sea', () => `${Math.round(c.altitude)} metres`); if (c.speed > .5) add('Moving at', () => `${(c.speed * 3.6).toFixed(0)} km an hour`, () => 'where are you going'); compare();
    })), () => done(sorry('Where you are', no)), { timeout: 20000 }); }),
    // Phones know how they are being held. Beta is how far the top is tipped up: flat is 0, upright 90, past that it hangs over your face.
    motion: async () => {
      try { if (await window.DeviceMotionEvent?.requestPermission?.() === 'denied') throw 0; } catch { return sorry('How you hold this', no); }
      let tip = null, side = 0; const pull = [], feel = { deviceorientation(e) { tip = e.beta; side = e.gamma; }, devicemotion({ accelerationIncludingGravity: g }) { if (g?.x != null) pull.push(Math.hypot(g.x, g.y, g.z)); if (pull.length > 150) pull.shift(); } };
      for (const k in feel) { addEventListener(k, feel[k]); ends.push(() => removeEventListener(k, feel[k])); } await wait(900); if (tip === null) return sorry('How you hold this', 'It would not say');
      const shake = () => { const m = pull.reduce((a, b) => a + b, 0) / pull.length; return pull.length > 20 ? Math.sqrt(pull.reduce((a, b) => a + (b - m) ** 2, 0) / pull.length) : .1; };
      const how = () => shake() > 1.6 ? ['Moving about. Walking?', 'on the move', 'look where you are going'] : Math.abs(tip) > 100 ? ['Above your face', 'lying down', 'you are lying down'] : Math.abs(tip) < 8 && Math.abs(side) < 8 && shake() < .05 ? ['Flat on a table', 'with it flat on a table', 'pick us up'] : [`In your hand, tipped up ${Math.round(Math.abs(tip))}°`, 'with it in one hand', 'your hand is not quite still'];
      return gather(() => add('How you hold this', () => { const [says, short] = how(); held = short; return says; }, () => how()[2], () => ''));
    },
    // Only what sort of thing it is. The text itself is never shown, or kept once this has looked at it.
    copied: async () => {
      let t; try { t = (await n.clipboard.readText()).trim(); } catch { return sorry('What you last copied', no); }
      const words = t.split(/\s+/).length, link = quietly(() => /^https?:/i.test(t) && new URL(t).hostname.replace(/^www\./, '')), secret = words === 1 && t.length > 7 && /\d/.test(t) && /[a-z]/i.test(t);
      const [says, short, aloud] = !t ? ['Nothing it could read', '', ''] : link ? [`A link to ${link}`, 'a link', `why did you copy a link to ${link}`] : /^\S+@\S+\.\w+$/.test(t) ? ['An email address', 'an email address', 'whose email address is that'] : /^[+(\d][\d\s().-]{6,}$/.test(t) ? ['A phone number, or another long number', 'a long number', 'we saw the number you copied'] : secret ? [`${t.length} letters and numbers with no spaces. A password?`, 'what looks like a password', 'was that a password'] : [words === 1 ? 'One word' : `${words} words, starting with “${t.split(/\s+/)[0].slice(0, 14)}”`, '', 'we know what you copied']; copied = short; t = '';
      return gather(() => add('What you last copied', () => says, () => aloud, () => ''));
    },
    computer: async () => {
      const [fonts_, screens] = await Promise.all([window.queryLocalFonts?.().catch(() => null), window.getScreenDetails?.().catch(() => null)]), all = [...new Set((fonts_ || []).map((f) => f.family))], from = [['LaTeX', /^(Latin Modern|LM |CMU |lmroman)/i], ['Adobe', /^(Adobe|Myriad|Minion)/], ['Microsoft Office', /^(Aptos|Calibri)/], ['a programmer', /JetBrains|Fira Code|Source Code|Cascadia|Iosevka|^Hack/]].filter(([, re]) => all.some((f) => re.test(f))).map(([w]) => w);
      if (!all.length && !screens) return sorry('What is on your computer', no);
      return gather(() => { if (all.length) add('Every font you have', () => `${all.length} of them${from.length ? `, some from ${from.join(' and ')}` : ''}`, () => from[0] ? `your fonts say ${from[0]}` : `we counted all ${all.length} of your fonts`, () => pick(all)); if (screens) { const s = screens.screens.map((o) => `${o.label || 'No name'} (${o.width} × ${o.height})`); add('Your screens by name', () => s.join(', '), () => `we can see ${s.length > 1 ? 'all your screens' : 'the name of your screen'}`, () => pick(screens.screens).label); } });
    },
    photo: () => new Promise((done) => {
      const box = document.createElement('input'); box.type = 'file'; box.accept = 'image/*'; box.hidden = true; document.body.append(box); ends.push(() => box.remove());
      box.addEventListener('cancel', () => done(sorry('That photo', 'You changed your mind')));
      box.addEventListener('change', async () => {
        const f = box.files[0]; let d = {}; try { d = inside(await f.arrayBuffer()); } catch {} box.remove(); const day = d.when && date(d.when).replace(/ at |, (?=\d\d:)/, ` ${d.when.getFullYear()} at `);
        done(gather(() => {
          if (d.when) add('That photo was taken', () => day, () => `what were you doing on ${d.when.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`, () => day); if (d.camera) add('With', () => d.camera, () => `you still use the ${d.camera}`);
          if (d.spot) add('Standing at', () => `${d.spot.lat.toFixed(5)}, ${d.spot.lon.toFixed(5)}, ${apart(d.spot, spot || BRISTOL)} km from ${spot ? 'where you are now' : 'Bristol'}`, () => 'we know where you took that', () => `${d.spot.lat.toFixed(4)}, ${d.spot.lon.toFixed(4)}`); if (d.edited) add('Last changed by', () => d.edited);
          add('Its name and size', () => `${f.name.length > 30 ? f.name.slice(0, 27) + '…' : f.name}, ${f.size < 1e5 ? Math.ceil(f.size / 1e3) + ' KB' : (f.size / 1e6).toFixed(1) + ' MB'}`, null, () => ''); if (!d.when && !d.camera && !d.spot) add('Hidden inside it', () => 'Nothing. Something cleaned it first', () => 'somebody cleaned that photo. clever', () => '');
        }));
      }); box.click();
    }),
    face: async () => {
      try { const stream = await open_({ video: { facingMode: 'user', width: { ideal: 640 } } }); mirror = document.createElement('video'); mirror.muted = mirror.playsInline = true; mirror.srcObject = stream; await mirror.play(); } catch { mirror = null; return over ? [] : sorry('Your face', no); }
      const small = document.createElement('canvas'), pen = small.getContext('2d', { willReadFrequently: true }), skin = [], beats = []; small.width = 64; small.height = 48; let worn = '', due = 0;
      every(33, () => { // the middle is taken for the face, and what is just under it for clothes
        if (!mirror?.videoWidth) return; pen.drawImage(mirror, 0, 0, 64, 48); const d = pen.getImageData(0, 0, 64, 48).data, mean = (x0, y0, x1, y1, ok = () => true) => { let r = 0, g = 0, b = 0, c = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * 64 + x) * 4; if (ok(d[k], d[k + 1], d[k + 2])) { r += d[k]; g += d[k + 1]; b += d[k + 2]; c++; } } return c ? [r / c, g / c, b / c, c] : [0, 0, 0, 0]; };
        const t = performance.now() / 1000, [r, g, b, c] = mean(22, 8, 42, 34, (x, y, z) => x > 40 && x > y && x > z * 1.05); if (c > 90) skin.push({ t, v: g / (r + g + b) }); while (skin.length && skin[0].t < t - 13) skin.shift(); if (t < due) return; due = t + 1;
        const all = mean(0, 0, 64, 48), l = .3 * all[0] + .59 * all[1] + .11 * all[2]; room = l < 40 ? 'dark' : l < 85 ? 'dim' : l < 160 ? 'well lit' : 'bright'; worn = colour(...mean(22, 42, 42, 48)); if (skin.length) { beats.push(beat(skin)); if (beats.length > 5) beats.shift(); }
      });
      const extra = await also(), began_ = performance.now(), heart = () => { const b = beats.filter(Boolean); return b.length > 3 && Math.max(...b) - Math.min(...b) < 6 && Math.round(middle(b)); };
      return [...gather(() => {
        add('Your face', () => 'Look into the big eye', () => pick(['there you are', 'hello', 'you look well']), () => 'there you are'); add('Your room', () => room ? `Looks ${room}` : 'Looking', () => room === 'dark' || room === 'dim' ? 'turn a light on' : 'nice room', () => ''); add('You are wearing', () => worn ? `Something ${worn}, by the look of it` : 'Looking', () => worn && `we like the ${worn}`, () => '');
        add('Your pulse', () => heart() ? `About ${heart()} a minute, a guess from the colour of your skin` : performance.now() - began_ < 25000 ? 'Hold still and look at the camera' : 'It couldn\'t tell', () => heart() && `your heart is beating ${heart()} times a minute`, () => heart() && `${heart()} a minute`);
      }), ...extra];
    },
    voice: async () => {
      let ear, buf, ctx; try { const stream = await open_({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }); ctx = new (window.AudioContext || window.webkitAudioContext)(); ends.push(() => ctx.close()); ear = ctx.createAnalyser(); ear.fftSize = 2048; buf = new Float32Array(2048); ctx.createMediaStreamSource(stream).connect(ear); ctx.resume(); } catch { return over ? [] : sorry('Your voice', no); }
      let loud = -90; const said = []; every(70, () => { ear.getFloatTimeDomainData(buf); const db = 10 * Math.log10(buf.reduce((a, x) => a + x * x, 0) / 2048 + 1e-9); loud += (db - loud) * .15; if (db > -42) { const p = pitch(buf, ctx.sampleRate); if (p) said.push(p); if (said.length > 40) said.shift(); } });
      const extra = await also(), high = () => said.length > 6 && Math.round(middle(said)), NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
      return [...gather(() => {
        add('What it hears', () => loud > -28 ? 'A lot of noise' : loud > -45 ? 'Somebody, or something' : loud > -62 ? 'A quiet room' : 'Almost nothing', () => loud < -45 ? 'it is quiet where you are' : 'we can hear you', () => ''); add('Your voice', () => high() ? `About ${high()} Hz, close to ${/^[AEF]/.test(NOTES[Math.round(12 * Math.log2(high() / 261.63) + 120) % 12]) ? 'an' : 'a'} ${NOTES[Math.round(12 * Math.log2(high() / 261.63) + 120) % 12]}` : 'Say something', () => high() ? 'say that again' : 'say something', () => high() && `${high()} Hz`);
      }), ...extra];
    },
    // The one thing here that leaves the browser: it asks geojs.io, who then see the address, as the card says.
    address: async () => {
      try { const g = await (await fetch('https://get.geojs.io/v1/ip/geo.json', { credentials: 'omit', referrerPolicy: 'no-referrer' })).json(), where = [g.city, g.region !== g.city && g.region, g.country].filter(Boolean).join(', '); town = g.city || g.country || ''; if (+g.latitude) guess = { lat: +g.latitude, lon: +g.longitude };
        return gather(() => { const f = add('Internet address', () => g.ip, () => 'we wrote down your address'); f.sent = true; add('Which points to', () => where, () => g.city && `the internet says you are near ${g.city}`, () => g.city || g.country); add('Your provider', () => g.organization_name, () => `say hello to ${g.organization_name}`); if (g.timezone && zone) add('Clock and address', () => g.timezone === zone ? 'They agree' : `Don't match: ${g.timezone} and ${zone}. A VPN?`, () => g.timezone !== zone && 'your clock and your address disagree', () => ''); compare(); });
      } catch { return sorry('Internet address', 'The lookup was blocked'); }
    },
  };
  // Which of those this browser could do at all.
  const can = (k) => ({ motion: is('(pointer:coarse)') && !!window.DeviceMotionEvent, copied: !!n.clipboard?.readText, computer: !!(window.queryLocalFonts || window.getScreenDetails), face: !!n.mediaDevices, voice: !!n.mediaDevices, place: !!n.geolocation }[k] ?? true);
  visits();
  return { facts, ask, can, sum, get mirror() { return mirror; }, stop() { over = true; ends.forEach((f) => f()); mirror = null; for (const k in on) removeEventListener(k, on[k], { capture: true }); } };
};
