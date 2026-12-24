// The sound of chaos mode (chaos.js), all made on the spot: no recordings. A low drone
// goes through a wavefolder, which bends a plain wave back on itself until it growls.
// Around it: slow thumps, wind, a wailing voice, then a tone that seems to rise for ever,
// and the angels' singing. It starts close to silence. A limiter keeps the top in check.
window.hum = (ctx) => {
  const ROOT = 36.71, SCALE = [0, 1, 4, 5, 7, 8, 11]; // a low D, and an old scale with two wide steps in it
  const note = (n, base = ROOT * 8) => base * 2 ** (Math.floor(n / 7) + SCALE[((n % 7) + 7) % 7] / 12);
  const mix = (a, b, x) => a + (b - a) * Math.min(1, Math.max(0, x)), pick = (list) => list[Math.floor(Math.random() * list.length)];
  const node = (kind, values = {}, ...to) => {
    const n = ctx['create' + kind](); for (const [k, v] of Object.entries(values)) if (n[k]?.setTargetAtTime) n[k].value = v; else n[k] = v;
    to.forEach((o) => n.connect(o)); return n;
  };
  const osc = (type, frequency, ...to) => { const o = node('Oscillator', { type, frequency }, ...to); o.start(); return o; };
  const ease = (param, v, time = .12) => param.setTargetAtTime(v, ctx.currentTime, time);
  const bend = (f) => Float32Array.from({ length: 4097 }, (_, i) => f(i / 2048 - 1));

  // Everything ends up here: a limiter, then a soft ceiling.
  const volume = node('Gain', { gain: 0 }, ctx.destination), top = node('WaveShaper', { curve: bend((x) => Math.tanh(x * 1.1) * .9) }, volume), dark = node('BiquadFilter', { type: 'lowpass', frequency: 16000 }, top);
  // The heavy things are held down on their own, so they can't drown out the rest.
  const heavy = node('DynamicsCompressor', { threshold: -22, ratio: 8, attack: .01, release: .25 }, node('BiquadFilter', { type: 'highpass', frequency: 38 }, node('Gain', { gain: .2 }, dark))), all = node('DynamicsCompressor', { threshold: -14, ratio: 5, attack: .004, release: .2 }, node('Gain', { gain: .4 }, dark));
  // A very large room.
  const room = node('Convolver', {}, node('Gain', { gain: .9 }, all)), long = Math.floor(ctx.sampleRate * 4.5), echo = ctx.createBuffer(2, long, ctx.sampleRate);
  for (const c of [0, 1]) { const d = echo.getChannelData(c); let low = 0; for (let i = 0; i < long; i++) { const x = i / long; low += (Math.random() * 2 - 1 - low) * (.6 - .5 * x); d[i] = low * (1 - x) ** 3.2; } }
  room.buffer = echo;
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  // The drone, folded, then through a mouth that picks out single overtones like a throat singer.
  const body = node('BiquadFilter', { type: 'highpass', frequency: 40 }, all, room), drone = node('Gain', { gain: .5 }, heavy, body), mouth = node('BiquadFilter', { type: 'lowpass', frequency: 160, Q: 3 }, drone);
  const whistle = node('Gain', { gain: 0 }, drone), overtones = [6, 9].map((n) => node('BiquadFilter', { type: 'bandpass', frequency: ROOT * 2 * n, Q: 22 }, whistle));
  const fold = node('WaveShaper', { curve: bend((x) => Math.sin(x * 11) * (1 - .25 * Math.abs(x))), oversample: '4x' }, mouth, ...overtones), drive = node('Gain', { gain: .03 }, fold);
  const strings = [[1, .5], [1.007, .4], [1.498, .22], [2.003, .3]].map(([ratio, gain], i) => ({ ratio, o: osc(i === 3 ? 'sine' : 'sawtooth', ROOT * ratio, node('Gain', { gain }, drive)) }));
  const depth = node('Gain', { gain: 0 }, drive.gain), growl = osc('sine', .2, depth);

  // Wind over sand.
  const wind = node('Gain', { gain: 0 }, all, room), gust = node('BiquadFilter', { type: 'bandpass', frequency: 500, Q: 1.6 }, wind), sand = node('BufferSource', { buffer: hiss, loop: true }, gust); sand.start();

  // Two voices, each a buzzing reed shaped into vowels: one wails, one is the angels.
  const VOWELS = { ah: [780, 1250, 2800], oh: [430, 820, 2700], ee: [300, 2250, 3000], oo: [330, 640, 2400], eh: [560, 1750, 2600] };
  const voice = (to, wetness) => {
    const out = node('Gain', { gain: 0 }, node('Gain', { gain: 1 - wetness }, to), node('Gain', { gain: wetness }, room)), shape = [1, .6, .3].map((gain, i) => node('BiquadFilter', { type: 'bandpass', frequency: VOWELS.ah[i], Q: 7 }, node('Gain', { gain: gain * 3 }, out)));
    const rough = node('WaveShaper', { curve: bend((x) => Math.tanh(x * 4)) }, ...shape), into = node('Gain', { gain: .4 }, rough), a = osc('sawtooth', 220, into), b = osc('sawtooth', 221.5, into), wobble = node('Gain', { gain: 0 }, a.detune, b.detune), shake = osc('sine', 5.4, wobble);
    return { out, wobble, shake, into,
      sing(f, t, glide = .06) { a.frequency.setTargetAtTime(f, t, glide); b.frequency.setTargetAtTime(f * 1.006, t, glide); },
      say(v, t, glide = .05) { VOWELS[v].forEach((f, i) => shape[i].frequency.setTargetAtTime(f, t, glide)); } };
  };
  const wail = voice(all, .75), elf = voice(all, .5);

  // A tone that always rises and never arrives: eight octaves at once, fading in at the bottom and out at the top.
  const rise = node('Gain', { gain: 0 }, all, room), stairs = Array.from({ length: 8 }, () => { const g = node('Gain', { gain: 0 }, rise); return { g, o: osc('triangle', 100, g) }; });
  // A high ringing, just before the tunnel.
  const ring = node('Gain', { gain: 0 }, all, room); for (const f of [2937, 2951, 4406]) osc('sine', f, ring);
  // Quick notes that chase each other around.
  const back = node('Gain', { gain: .5 }), delay = node('Delay', { delayTime: .21 }, back, all, room); back.connect(delay);
  const chase = node('Gain', { gain: .5 }, all, delay);

  // A thump: a big soft drum, with some grit so that small speakers can say it too.
  const grit = node('WaveShaper', { curve: bend((x) => Math.tanh(x * 5) * .6) }, node('BiquadFilter', { type: 'lowpass', frequency: 420 }, heavy, room));
  const boom = (force = 1, t = ctx.currentTime) => {
    const g = node('Gain', { gain: 0 }, heavy, grit), o = node('Oscillator', { type: 'sine', frequency: 130 }, g), end = t + 1.2 + force;
    o.frequency.setValueAtTime(130 + 60 * force, t); o.frequency.exponentialRampToValueAtTime(41, t + .13); o.frequency.exponentialRampToValueAtTime(27, end);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(1.1, .75 * force), t + .008); g.gain.exponentialRampToValueAtTime(.001, end); o.start(t); o.stop(end);
  };
  const pluck = (f, t, loud, bite) => {
    const pan = ctx.createStereoPanner ? node('StereoPanner', { pan: Math.random() * 1.6 - .8 }, chase) : chase, g = node('Gain', { gain: 0 }, pan), o = node('Oscillator', { type: 'sine', frequency: f }, g), m = node('Gain', { gain: f * bite }, o.frequency), n = node('Oscillator', { type: 'sine', frequency: f * pick([1.5, 2, 2.01, 2.76]) }, m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + .26); m.gain.setTargetAtTime(0, t + .01, .06); for (const x of [o, n]) { x.start(t); x.stop(t + .3); }
  };

  // A pop-up arriving: two small bells.
  const ding = (t = ctx.currentTime + .01) => { const low = pick([784, 880, 988]); [low, low * 1.335].forEach((f, i) => { const at = t + i * .09, g = node('Gain', { gain: 0 }, all), o = node('Oscillator', { type: 'sine', frequency: f }, g), h = node('Oscillator', { type: 'sine', frequency: f * 2.76 }, node('Gain', { gain: .25 }, g)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.3, at + .004); g.gain.exponentialRampToValueAtTime(.0008, at + .7); for (const x of [o, h]) { x.start(at); x.stop(at + .75); } }); };

  let before = ctx.currentTime, beat = before + 3, phrase = before + 12, quick = before, step = 7, climb = 0, tone = before, riff = before, shift = 1, hush = 0, opened = false, heard = 0, last = 0;
  return {
    boom, ding,
    // The angels: a run of sung syllables for as long as the words take to arrive.
    speak(seconds, who = 0) {
      const from = ctx.currentTime + .03, base = [7, 11, 14, 9, 16, 12][who % 6]; elf.out.gain.cancelScheduledValues(from); elf.wobble.gain.value = 25;
      for (let t = from; t < from + seconds;) { const long = pick([.07, .09, .09, .13, .2]); elf.sing(note(base + Math.round(Math.random() * 6 - 3)), t, .018); elf.say(pick(Object.keys(VOWELS)), t, .02); elf.out.gain.setTargetAtTime(1.3, t, .008); elf.out.gain.setTargetAtTime(.04, t + long * .7, .02); t += long; }
      elf.sing(note(base + pick([-3, 0, 4])), from + seconds, .2); elf.out.gain.setTargetAtTime(1.1, from + seconds, .03); elf.out.gain.setTargetAtTime(0, from + seconds + .3, .25);
    },
    // Called all the time with how far each stage has got, 0 to 1.
    play({ heat, over, melt, hole, angels, rush }) {
      const now = ctx.currentTime, dt = Math.min(.5, now - before); if (now - last < .04) { return; } before = last = now; const slow = 1 - .3 * melt * (1 - hole), wild = Math.max(over, hole * .5 + angels * .5);
      if (hole > 0 && !opened) { opened = true; hush = now + .9; boom(1.5, now + .95); boom(1.2, now + 1.3); } // a breath, then in
      if (!hole) opened = false;
      ease(volume.gain, now < hush ? .06 : 10 ** ((-26 + 20 * heat ** .8 + 3 * wild) / 20), now < hush ? .06 : .25);
      // The drone sags while things melt, and shakes once they have.
      if (now > riff) { riff = now + mix(1.8, .22, wild) * pick([.5, 1, 1, 2]); shift = Math.random() < .25 + .6 * wild && wild > .05 ? pick([1, 1.0595, 1.26, 1.335, 1.498, 2, 2.119, .749, 3]) : 1; } // once it has all gone wrong, the drone starts to leap about
      for (const s of strings) ease(s.o.frequency, shift * ROOT * s.ratio * (1 - .16 * Math.sin(Math.min(1, melt) * Math.PI) + .02 * melt * Math.sin(now * .7 * s.ratio + s.ratio * 4)), mix(.4, .05, wild * 2));
      ease(body.frequency, 60 + 240 * heat ** 2, .5); ease(drone.gain, .5 + .3 * wild, .5);
      ease(drive.gain, .03 + .1 * heat + .34 * heat ** 3 + .25 * wild, .3); ease(depth.gain, .02 * heat + .12 * heat ** 3 + .1 * wild, .3); ease(growl.frequency, mix(.12, 1.5, heat ** 2) + 5 * wild * (.5 + .5 * Math.sin(now * .31)), .3);
      ease(mouth.frequency, mix(150, 1500, heat ** 1.8) * (1 + .55 * Math.sin(now * mix(.2, 1.1, heat))) + 2600 * wild * (.6 + .4 * Math.sin(now * 1.9)), .1); ease(whistle.gain, .2 + 2.2 * heat * (1 - .5 * hole), .4);
      if (now > tone) { tone = now + mix(3.2, .45, heat) * pick([.5, 1, 1, 1.5]); overtones.forEach((o, i) => ease(o.frequency, ROOT * 2 * pick(i ? [9, 10, 12, 15] : [6, 7, 8, 9]), .07)); }
      ease(wind.gain, .015 + .1 * heat ** 1.5 + .1 * hole, .5); ease(gust.frequency, 350 + 900 * heat + 380 * Math.sin(now * .23) * (1 + heat) + 900 * hole * (1 + Math.sin(now * 1.3)), .3);
      if (now > beat - .1) { const every = mix(5.5, 1.15, heat ** .8) / slow * mix(1, .5, wild); boom(mix(.55, 1.05, heat), beat); if (heat > .3) boom(mix(.3, .7, heat), beat + every * .22); beat = Math.max(now, beat) + every; }
      if (heat > .3 && now > phrase && now > hush) {
        let t = now + .05, n = pick([7, 9, 11, 14]); wail.say(pick(['ah', 'oh']), t); wail.sing(note(n - 1), t, .01);
        for (let k = 3 + Math.floor(Math.random() * (2 + 4 * heat)); k > 0; k--) { const long = mix(1.1, .32, heat * .6 + wild * .4) * (.5 + Math.random()); wail.sing(note(n), t, .05); wail.say(pick(['ah', 'ah', 'oh', 'eh', 'ee']), t, .12); wail.out.gain.setTargetAtTime(mix(.2, 1.1, heat), t, .07); t += long; n += pick([-2, -1, -1, 1, 1, 2, 3]); }
        wail.sing(note(n - 1) * (1 - .5 * melt), t, .3 + melt); wail.out.gain.setTargetAtTime(0, t + .1, .3); phrase = t + mix(7, 1.2, heat) * (.6 + .8 * Math.random());
      }
      ease(wail.wobble.gain, 18 + 60 * heat + 160 * wild, .5); ease(wail.shake.frequency, 5 + 3 * wild, .5);
      climb = (climb + dt * (.04 + .1 * wild + .12 * rush)) % 1; const steep = Math.max(hole, Math.max(0, heat - .7) * 1.6); ease(rise.gain, .3 * steep, .4);
      stairs.forEach((s, i) => { const at = i + climb, f = 32 * 2 ** at; if (climb < heard) s.o.frequency.setValueAtTime(f, now); else ease(s.o.frequency, f, .05); s.g.gain.setTargetAtTime(Math.sin(Math.PI * at / 8) ** 2, now, climb < heard ? .001 : .05); }); heard = climb;
      ease(ring.gain, .035 * Math.max(0, melt - .5) * 2 * (1 - hole), .6);
      const busy = Math.max(0, melt - .4) * .5 + hole * .4 + angels * .5; quick = Math.max(quick, now); if (busy > .05 && now > hush) while (quick < now + .12) { step = Math.min(27, Math.max(4, step + pick([-2, -1, 1, 1, 2, 5, -5]))); pluck(note(step), quick, .08 + .24 * busy, 1 + 3 * busy * Math.random()); quick += .5 / (1 + 5 * busy) * pick([.5, 1, 1, 1.5]); }
      ease(delay.delayTime, .21 + .09 * melt * Math.sin(now * .4), .3);
    },
    // Privacy restored: it all closes over.
    end(seconds = .8) { const t = ctx.currentTime; dark.frequency.setTargetAtTime(120, t, seconds / 4); volume.gain.cancelScheduledValues(t); volume.gain.setTargetAtTime(0, t + seconds * .3, seconds / 5); },
  };
};
