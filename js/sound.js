// 주변 소리를 모두 계산으로 만든다: 바람, 새, 풀벌레, 도시, 바퀴 소리, 벨
export class Sound {
  start() {
    if (this.c) return; const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); c.resume?.(); this.m = c.createGain(); this.m.gain.value = .0001; this.m.connect(c.destination); this.m.gain.linearRampToValueAtTime(.55, c.currentTime + 2);
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .12; d[i] = b; } this.noise = n;
    const loop = (type, f, q, g) => { const s = c.createBufferSource(), x = c.createBiquadFilter(), k = c.createGain(); s.buffer = n; s.loop = true; x.type = type; x.frequency.value = f; x.Q.value = q; k.gain.value = g; s.connect(x).connect(k).connect(this.m); s.start(0, Math.random() * 3); return { x, k }; };
    this.wind = loop('lowpass', 420, .4, .25); this.ride = loop('bandpass', 1500, .7, 0); this.city = loop('lowpass', 170, .3, 0); this.next = 1; this.cr = 0; this.tk = 0;
  }
  mute(v) { if (this.c) this.m.gain.setTargetAtTime(v ? 0 : .55, this.c.currentTime, .2); }
  era(e) { this.e = e; }
  tone(f, t, l, g, type = 'sine', f2) { const c = this.c, o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + l); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + .008); k.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(k).connect(this.m); o.start(t); o.stop(t + l + .02); }
  bell() { const t = this.c.currentTime; for (const d of [0, .16]) for (const [f, g] of [[2210, .16], [3340, .10], [5480, .05]]) this.tone(f, t + d, 1.1, g); }
  chime() { const t = this.c.currentTime; [523.3, 587.3, 784, 880].forEach((f, i) => { this.tone(f, t + i * .13, 1.8, .13); this.tone(f * 2.01, t + i * .13, .9, .035); }); }
  // 행사 소리: 큰북, 북 테, 나각, 박 (멀수록 작게)
  noiseHit(t, l, f, g) { const c = this.c, s = c.createBufferSource(), x = c.createBiquadFilter(), k = c.createGain(); s.buffer = this.noise; x.type = 'bandpass'; x.frequency.value = f; x.Q.value = 1.2; k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(x).connect(k).connect(this.m); s.start(t, Math.random() * 3); s.stop(t + l + .02); }
  cue(k, g) { if (!this.c || g < .01) return; const t = this.c.currentTime; if (k === 'boom') { this.tone(92, t, .55, .75 * g, 'sine', 52); this.tone(180, t, .12, .25 * g, 'triangle', 90); this.noiseHit(t, .10, 700, .8 * g); } else if (k === 'tok') { this.tone(150, t, .20, .30 * g, 'sine', 95); this.noiseHit(t, .05, 1500, .5 * g); } else if (k === 'bak') { for (let i = 0; i < 4; i++) { this.noiseHit(t + i * .022, .06, 2400, 1.6 * g); this.tone(1250 + i * 90, t + i * .022, .05, .10 * g, 'square'); } } else if (k === 'horn') { const c = this.c; for (const [f, a] of [[196, .16], [393, .07], [589, .035]]) { const o = c.createOscillator(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .94, t); o.frequency.linearRampToValueAtTime(f, t + .35); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a * g * .5, t + .3); e.gain.setValueAtTime(a * g * .5, t + 1.7); e.gain.linearRampToValueAtTime(0, t + 2.4); o.connect(e).connect(this.m); o.start(t); o.stop(t + 2.5); } } }
  jump() { const t = this.c.currentTime; this.tone(210, t, .16, .06, 'sine', 380); this.tone(2900, t, .02, .03, 'square'); }
  land(v) { const t = this.c.currentTime, g = Math.min(1, v / 7); this.tone(105, t, .14, .32 * g, 'triangle', 52); this.noiseHit(t, .12, 900, .5 * g); this.tone(2600, t + .02, .03, .02 * g, 'square'); }
  thud() { const n = this.c.currentTime; if (n - (this.lt || 0) < .5) return; this.lt = n; this.tone(120, n, .16, .35, 'triangle', 55); }
  update(r, inp, w, talk) {
    const c = this.c; if (!c) return; const t = c.currentTime, v = Math.abs(r.v), S = (p, x) => p.setTargetAtTime(x, t, .25), duck = talk ? .45 : 1; S(this.wind.k.gain, (.16 + v * .035) * duck); S(this.wind.x.frequency, 300 + v * 75); S(this.ride.k.gain, Math.min(.12, v * .013)); S(this.city.k.gain, this.e === 'modern' ? .75 * duck : 0);
    if (v > .5 && !(inp.go > 0)) { this.tk += v * .016; if (this.tk > .28) { this.tk = 0; this.tone(3600, t, .012, .035, 'square'); } }
    if (t > this.next) { if (w.day > .35) { const b = 2300 + Math.random() * 2200, k = 2 + Math.random() * 4 | 0; for (let i = 0; i < k; i++) this.tone(b * (.95 + Math.random() * .15), t + i * .13, .09, .022 * duck, 'sine', b * (.75 + Math.random() * .6)); this.next = t + .8 + Math.random() * 4.5; } else { for (let i = 0; i < 5; i++) this.tone(4350, t + i * .045, .03, .011 * duck, 'triangle'); this.next = t + .35 + Math.random() * .75; } }
  }
}
