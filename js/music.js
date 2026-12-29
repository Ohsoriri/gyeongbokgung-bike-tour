// 배경 음악: 시대(한양·현대)와 낮밤에 맞는 곡을 틀고, 장면이 바뀌거나 곡이 끝날 때 두 곡을 겹쳐 부드럽게 넘긴다.
// 곡 목록 data/music/list.json은 제작/웹_음악.py가 만든다. 비어 있으면 음악 없이 돌아간다.
const FADE = 4, VOL = .45, TALK = .75, NONE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
export class Music {
  constructor(list) { this.L = list || {}; this.has = !!Object.keys(this.L).length; this.night = false; this.hold = 0; this.rest = 0; }
  // 누르는 순간에 불러야 휴대폰이 재생을 허락한다. 한 번에 두 곡까지만 쓰므로 재생기도 둘이다
  start(c, now) { if (!this.has || this.c) return; this.c = c; this.bus = c.createGain(); this.bus.gain.value = VOL; this.bus.connect(c.destination); this.S = [0, 1].map(() => { const a = new Audio(), g = c.createGain(); a.preload = 'auto'; g.gain.value = 0; c.createMediaElementSource(a).connect(g).connect(this.bus); a.src = NONE; a.play().catch(() => { }); return { a, g, f: null }; }); this.k = 0; let last = performance.now(); setInterval(() => { const t = performance.now(), dt = Math.min(1.5, (t - last) / 1000); last = t; this.update(dt, ...now()); }, 200); } // 화면 그리기가 느리거나 멈춰도 음악은 이어지게 따로 돈다
  ramp(s, v, n = FADE) { const g = s.g.gain, t = this.c.currentTime, x = g.value; g.cancelScheduledValues(t); g.setValueAtTime(x, t); g.linearRampToValueAtTime(v, t + n); }
  to(f, loop) { const old = this.S[this.k], s = this.S[this.k ^= 1]; s.f = f; s.g.gain.cancelScheduledValues(0); s.g.gain.value = 0; this.busy = loop ? loop + .3 : FADE + 1; s.a.src = `./data/music/${f}`; const go = s.a.play(); go.then(() => { if (s.f !== f) return; this.ramp(s, 1, loop ? .8 : old.f ? FADE : 2.5); if (old.f) { if (!loop) { this.ramp(old, 0); old.off = FADE + .3; } old.f = null; } }).catch(e => { if (s.f !== f) return; s.f = null; this.k ^= 1; this.busy = 0; if (e.name !== 'AbortError') this.rest = 12; }); } // 못 틀면 하던 곡을 두고 잠시 뒤 다시 해 본다
  sleep(h) { if (!this.c) return; this.hid = h; for (const s of this.S) if (s.f) h ? s.a.pause() : this.on && s.a.play().catch(() => { }); }
  update(dt, era, day, talk, on) {
    if (!this.c || this.hid) return; this.busy = Math.max(0, (this.busy ?? 0) - dt); this.rest = Math.max(0, this.rest - dt); for (const s of this.S) if (s.off && (s.off -= dt) <= 0) { s.off = 0; if (!s.f) s.a.pause(); }
    const s = this.S[this.k]; if (on !== this.on) { this.on = on; if (!on) { this.bus.gain.setTargetAtTime(0, this.c.currentTime, .25); this.mute = 1.2; } else { this.mute = 0; if (s.f) s.a.play().catch(() => { }); } } if (!on) { if (this.mute && (this.mute -= dt) <= 0) { this.mute = 0; for (const s of this.S) s.a.pause(); } return; }
    this.bus.gain.setTargetAtTime(talk ? VOL * TALK : VOL, this.c.currentTime, talk ? .35 : .9);
    if (day < .3) this.night = true; else if (day > .45) this.night = false; const { f, x = FADE } = this.L[`${era}_${this.night ? 'night' : 'day'}`] || {}; if (!f || this.busy || this.rest) return;
    if (f !== s.f) { if (!s.f || (this.hold += dt) > .8) { this.hold = 0; this.to(f); } return; } this.hold = 0; const { duration: d, currentTime: t, ended } = s.a; if (ended || (d > x * 2 && d - t < x)) this.to(f, x); // 끝의 울림은 그대로 두고 그 위에 같은 곡의 처음을 겹친다
  }
}
