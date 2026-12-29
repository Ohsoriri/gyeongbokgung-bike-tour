// 배경 음악: 시대(한양·현대)와 낮밤에 맞는 곡을 튼다. 곡 목록 data/music/list.json은 제작/웹_음악.py가 만들고, 비어 있으면 음악 없이 돌아간다.
// 낮밤이 바뀔 때: 누르는 순간 하던 곡이 사라지기 시작하고(OUT), 하늘이 거의 바뀔 즈음(LATE) 다음 곡이 길게 커진다(SWELL).
// 곡이 끝날 때: 끝의 울림은 그대로 두고 그 위에 같은 곡의 처음을 겹친다. 시대만 바뀌어 곡이 다르면 두 곡을 섞는다(MIX).
const VOL = .45, TALK = .75, OUT = 2.2, LATE = .6, SWELL = 3.4, LEAD = 1.6, MIX = 4, NONE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
export class Music {
  constructor(list) { this.L = list || {}; this.has = !!Object.keys(this.L).length; this.night = false; this.go = null; }
  // 누르는 순간에 불러야 휴대폰이 재생을 허락한다. 한 번에 두 곡까지만 쓰므로 재생기도 둘이다
  start(c, now) {
    if (!this.has || this.c) return; this.c = c; this.bus = c.createGain(); this.bus.gain.value = VOL; this.bus.connect(c.destination); this.k = 0;
    this.S = [0, 1].map(() => { const a = new Audio(), g = c.createGain(), s = { a, g, f: null, ok: false, off: 0 }; a.preload = 'auto'; g.gain.value = 0; c.createMediaElementSource(a).connect(g).connect(this.bus); a.addEventListener('playing', () => { s.ok = true; }); a.src = NONE; a.play().catch(() => { }); return s; });
    let last = performance.now(); setInterval(() => { const t = performance.now(), dt = Math.min(1.5, (t - last) / 1000); last = t; this.update(dt, ...now()); }, 100); // 화면 그리기가 느리거나 멈춰도 음악은 이어지게 따로 돈다
  }
  ramp(s, v, n, from, curve) { const g = s.g.gain, t = this.c.currentTime, x = Math.max(from ?? 0, g.value); g.cancelScheduledValues(t); g.setValueAtTime(x, t); curve ? g.exponentialRampToValueAtTime(v, t + n) : g.linearRampToValueAtTime(v, t + n); }
  play(s) { s.a.play().catch(() => { }); }
  load(s, f, p = 0) { s.off = 0; s.ok = false; s.g.gain.cancelScheduledValues(0); s.g.gain.value = 0; if (s.f !== f) { s.f = f; s.a.src = `./data/music/${f}`; } if (p || s.a.ended || Math.abs(s.a.currentTime - p) > .1) this.seek(s, p); this.play(s); }
  seek(s, p) { const src = s.a.src, go = () => { if (s.a.src === src) s.a.currentTime = p; }; s.a.readyState ? go() : p && s.a.addEventListener('loadedmetadata', go, { once: true }); }
  // 곡이 힘 있게 들어오는 대목(list.json의 p)에서 커짐이 끝나도록 시작할 자리를 정한다
  from(f) { const q = Object.values(this.L).find(q => q.f === f); return Math.max(0, (q?.p ?? 0) - LEAD - SWELL); }
  // how: 'turn' 낮밤이 바뀜, 'mix' 시대가 바뀜, 'loop' 되풀이, 'first' 처음
  to(f, how, tail) {
    const old = this.S[this.k], s = this.S[this.k ^= 1], t0 = how === 'turn' || how === 'back';
    if (t0) { this.ramp(old, 0, OUT); old.off = OUT + .2; } if (how === 'loop') { old.off = tail + .5; }
    if (t0 && s.f === f && s.off > 0 && !s.a.ended) { s.off = 0; this.go = { s, old, how: 'back', t: 0 }; return; } // 바꾸다 말고 되돌리면 사라지던 곡을 다시 키운다
    const p = t0 ? this.from(f) : 0, wait = s.off > 0 && s.g.gain.value > .02; if (wait) this.ramp(s, 0, .15); this.go = { s, old, how, t: 0, f }; wait ? setTimeout(() => this.go?.s === s && this.load(s, f, p), 170) : this.load(s, f, p);
  }
  sleep(h) { if (!this.c) return; this.hid = h; for (const s of this.S) if (h) { s.was = !s.a.paused && !s.a.ended; s.a.pause(); } else if (s.was && this.on) this.play(s); }
  update(dt, era, day, talk, on, turn, show = 0) {
    if (!this.c || this.hid) return; const S = this.S, n = this.c.currentTime; for (const s of S) if (s.off && (s.off -= dt) <= 0) { s.off = 0; s.a.pause(); s.g.gain.cancelScheduledValues(0); s.g.gain.value = 0; }
    if (turn) this.night = turn.night ?? this.night; else if (day < .3) this.night = true; else if (day > .45) this.night = false;
    if (on !== this.on) { this.on = on; if (!on) { this.bus.gain.setTargetAtTime(0, n, .25); this.mute = 1.2; } else { this.mute = 0; for (const s of S) if (s === S[this.k] ? s.f : s.off) this.play(s); } } if (!on) { if (this.mute && (this.mute -= dt) <= 0) { this.mute = 0; for (const s of S) s.a.pause(); } return; }
    this.bus.gain.setTargetAtTime((talk ? VOL * TALK : VOL) * (1 - show) ** 1.6, n, show ? .25 : talk ? .35 : .9); // 밤 공연에 다가가면 비켜 준다
    const at = q => this.L[`${era}_${q ? 'night' : 'day'}`] || {}, { f, x = MIX } = at(this.night), g = this.go;
    if (g) { g.t += dt; const { s, old, how } = g, back = how === 'back';
      if ((s.ok || back) && (back || how !== 'turn' || (turn ? turn.k >= LATE : g.t >= OUT * .8))) { this.go = null; if (how === 'turn' || back) this.ramp(s, 1, back ? OUT : SWELL, .1, true); else if (how === 'loop') this.ramp(s, 1, .8); else { this.ramp(s, 1, how === 'mix' ? MIX : 2.5); if (how === 'mix') { this.ramp(old, 0, MIX); old.off = MIX + .3; } } }
      else if (!s.ok && !back && g.t > (g.r ??= 8)) { g.r += 8; s.f = null; this.load(s, g.f); } } // 못 받았으면 다시 해 본다
    const s = S[this.k]; if (!f) return;
    if (f !== s.f && f !== this.go?.f) { const era1 = this.era !== era; if (!s.f) this.to(f, 'first'); else if (era1 && !turn) { if (!this.go) this.to(f, 'mix'); else return; } else this.to(f, 'turn'); this.era = era; return; } this.era = era;
    if (this.go) return; const { duration: d, currentTime: t, ended } = s.a, o = S[this.k ^ 1]; if (ended || (d > x * 2 && d - t < x)) return this.to(f, 'loop', x);
    const nx = at(!this.night).f; if (!o.off && t > 3 && d - t > 20 && nx && o.f !== nx && nx !== f) { o.f = nx; o.a.src = `./data/music/${nx}`; o.a.load(); this.seek(o, this.from(nx)); } // 다음에 쓸 곡을 미리 받아 둔다
  }
}
