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

  // What the visitor does while this is running.
  const seen = { moved: 0, presses: 0, keys: 0, x: null, y: 0 };
  const on = { pointermove(e) { if (seen.x !== null) seen.moved += Math.hypot(e.clientX - seen.x, e.clientY - seen.y); seen.x = e.clientX; seen.y = e.clientY; }, pointerdown() { seen.presses++; }, keydown() { seen.keys++; } };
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
  add('Graphics chip', () => chip, () => `your ${chip} is getting warm`);
  add('Processor', () => n.hardwareConcurrency && `${n.hardwareConcurrency} threads`, () => `${n.hardwareConcurrency} threads and all of them talk`);
  add('Memory', () => n.deviceMemory && `${n.deviceMemory} GB${n.deviceMemory >= 8 ? ' or more' : ''}`);
  add('Battery', () => battery && `${Math.round(battery.level * 100)}%, ${battery.charging ? 'plugged in' : 'not plugged in'}`, () => battery && `your battery is at ${Math.round(battery.level * 100)}%`);
  add('Connection', () => { const c = n.connection; return c && [c.type && c.type !== 'unknown' ? c.type : '', c.downlink && `about ${c.downlink} Mb/s`, c.rtt && `${c.rtt} ms away`].filter(Boolean).join(', '); });
  add('Camera, microphone', () => devices, () => devices && `${devices}. we only counted`);
  add('Fonts installed', () => fonts.length && `${fonts.slice(0, 5).join(', ')}${fonts.length > 5 ? ` and ${fonts.length - 5} more` : ''}`, () => fonts.includes('Comic Sans MS') && 'we found your Comic Sans', () => pick(fonts));
  add('You prefer', () => is('(prefers-color-scheme:dark)') ? 'the dark' : 'the light', () => is('(prefers-color-scheme:dark)') ? 'you like the dark. so do we' : '', () => is('(prefers-color-scheme:dark)') ? 'the dark' : 'the light');
  add('Do not track', () => n.globalPrivacyControl || n.doNotTrack === '1' ? 'You asked. It is only a request' : 'You haven\'t asked', () => n.globalPrivacyControl || n.doNotTrack === '1' ? 'you asked not to be tracked. we noticed' : 'you never asked us not to look', () => 'do not track');
  add('You came from', () => { const from = document.referrer && new URL(document.referrer).host; return !from ? 'It would not say' : from === location.host ? 'Another page here' : from; }, () => { const from = new URL(document.referrer).host; return from !== location.host && `you came from ${from}`; });
  add('Pages back in this tab', () => String(Math.max(0, history.length - 1)), () => history.length > 2 && `${history.length - 1} pages back, you were someone else`, () => '');
  add('Time on this page', () => span(seconds()), () => `you have been here for ${span(seconds())}`);
  add('Pointer travelled', () => metres() > .05 && `${metres().toFixed(1)} metres, ${seen.presses} press${seen.presses === 1 ? '' : 'es'}`, () => metres() > .3 && `your hand has moved ${metres().toFixed(1)} metres`, () => metres() > .05 && `${metres().toFixed(1)} metres`);
  add('IP address', () => 'GitHub, who host this site, can see it. This page can\'t', null, () => '');
  // All of the steady ones together are close to unique.
  add('You, as one code', () => { let a = 0x811c9dc5, b = 0x1b873593; for (const c of [ua, zone, n.languages, screen.width, screen.height, screen.colorDepth, devicePixelRatio, chip, n.hardwareConcurrency, n.deviceMemory, n.maxTouchPoints, fonts].join('|')) { a = Math.imul(a ^ c.charCodeAt(0), 0x01000193); b = Math.imul(b ^ c.charCodeAt(0), 0x5bd1e995) ^ b >>> 13; } return [a, b].map((v) => (v >>> 0).toString(16).padStart(8, '0').toUpperCase()).join(' '); }, () => 'there may be nobody else quite like you');
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  return { facts, stop() { for (const k in on) removeEventListener(k, on[k], { capture: true }); } };
};
