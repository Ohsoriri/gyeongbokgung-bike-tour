// 광화문 앞 밤 공연: 1890년대에는 사물놀이, 오늘의 서울에는 K팝 댄스. 장단·안무·무대 조명·공연 소리를 한 시계로 맞춘다
import * as THREE from 'three';
import { U, V3 } from './world.js?v=962b1a6a';
import { BPM, T0, LEN, SEQ, PLAN, WAVE } from './song.js?v=962b1a6a';
import * as PM from './pungmul.js?v=962b1a6a';
export const PLACE = { x: -5.8, y: -334 }, NIGHT = [19, 4];
const TAU = Math.PI * 2, S = -Math.PI / 2, clamp = THREE.MathUtils.clamp, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- 사물놀이: 노래의 마디(pungmul.js)에 맞춰 치고 돈다
// 치는 순간 0, 다음 타점을 기다리며 들어 올린다. b: 노래 처음부터 센 박
function lift(k, b) { const H = PM.hits[k]; let l = 0, h = H.length; while (l < h) { const m = l + h >> 1; H[m][0] <= b ? l = m + 1 : h = m; } const p = l ? H[l - 1][0] : -2, q = H[l] ?? [b + 4, .6], g = q[0] - p, u = (b - p) / g; return Math.sin(Math.PI * Math.min(1, u) ** 1.15) * Math.min(1, g / .8) * (.55 + .45 * q[1]); }
// 소고잡이 여덟의 대형. [시작 마디, 모양, 반지름, 한 마디에 도는 각도] c 원, g 모이기, l 마주 선 두 줄, f 악기 뒤로 벌린 부채꼴, s 상모 돌리기 자리
const SEC = [[0, 'c', 5.8, .5], [4, 'g', 4.1, .16], [8, 'c', 5.8, .62], [12, 'l', 0, 0], [16, 'c', 5.7, .5], [20, 'f', 0, 0], [24, 'c', 5.6, .7], [28, 'l', 0, 0], [32, 'f', 0, 0], [36, 'c', 5.7, .55], [40, 'c', 6.0, .8], [42, 'g', 4.4, .2], [44, 'l', 1, 0], [48, 's', 0, 0], [52, 'f', 0, 0], [56, 'c', 5.6, .8], [60, 'f', 0, 0], [64, 'c', 5.6, 1.1], [71.4, 'f', 0, 0]];
{ let a = 0; SEC.forEach((q, i) => { q.a = a; a += ((SEC[i + 1]?.[0] ?? 73) - q[0]) * q[3]; q.sh = 0; }); }
const SLOT = { l: j => [(j < 4 ? 1 : -1) * 4.9, (j < 4 ? j - 1.5 : 5.5 - j) * 1.75], f: j => { const q = (3.5 - j) / 3.5; return [q * 6.1, 1.9 + (1 - q * q) * 1.5]; }, s: j => [[4.7, -2.8], [4.7, 2.9], [1.6, 3.2], [-1.6, 3.2], [-4.7, 2.9], [-4.7, -2.8], [-1.6, -3.0], [1.6, -3.0]][j] };
const wr = a => a - TAU * Math.round(a / TAU), pol = ([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)];
// 대형 q에서 i번째 사람의 자리(각도, 반지름). k: 마디
function slot(q, i, k) { const j = (i + q.sh) % 8, u = k - q[0]; if (q[1] === 'c' || q[1] === 'g') return [q.a + u * q[3] + j / 8 * TAU, q[2] - (q[1] === 'g' ? .5 * Math.sin(Math.PI * Math.min(1, u / 4)) : 0)]; const [x, y] = SLOT[q[1]](j); return pol(q[1] === 'l' ? [x - Math.sign(x) * (q[2] ? -.3 : 1.1 * Math.sin(Math.PI * u / 2) ** 2), y] : [x, y]); }
// 앞 대형과 이어질 때 가장 덜 움직이도록 자리를 돌려 맡긴다
SEC.forEach((q, n) => { if (!n) return; let b = 1e9, w = 0; for (let h = 0; h < 8; h++) { q.sh = h; let c = 0; for (let i = 0; i < 8; i++) { const [a, r] = slot(SEC[n - 1], i, q[0]), [d, e] = slot(q, i, q[0]); c += (wr(d - a) * 5) ** 2 + (e - r) ** 2; } if (c < b) { b = c; w = h; } } q.sh = w; });
const secAt = k => { let n = 0; while (n < SEC.length - 1 && k >= SEC[n + 1][0]) n++; return n; };
function place(i, k) { const n = secAt(k), q = SEC[n], [a, r] = slot(q, i, k), u = n ? ss(0, 1.3, k - q[0]) : 1; if (u >= 1) return [Math.cos(a) * r, Math.sin(a) * r]; const [c, d] = slot(SEC[n - 1], i, k), A = c + wr(a - c) * u, R = mix(d, r, u); return [Math.cos(A) * R, Math.sin(A) * R]; }
const CALL = k => (k >= 20 && k < 24) || (k >= 52 && k < 56), hop = (f, n = .8) => f >= 0 && f < n ? Math.sin(Math.PI * f / n) : 0;

// ---------------------------------------------------------------- K팝 안무: 노래의 박마다 자세를 놓고(song.js의 SEQ) 사이를 빠르게 잇는다
const beat = t => clamp((t - T0) * BPM / 60, 0, SEQ.length - .001), NONE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
const Z = { L: [.06, .3, .08], R: [.06, .3, .08], hl: 0, kl: 0, hr: 0, kr: 0, sl: .07, sr: .07, ln: 0, tw: 0, hy: 0, hp: 0, bd: 0, up: 0 }, po = o => ({ ...Z, ...o }), mir = p => ({ ...p, L: p.R, R: p.L, hl: p.hr, kl: p.kr, hr: p.hl, kr: p.kl, sl: p.sr, sr: p.sl, ln: -p.ln, tw: -p.tw, hy: -p.hy });
const M = {
  n: po({}), g: po({ L: [.75, 1.35, .10], R: [-.35, .7, .12], sl: .20, sr: .10, hl: .22, kl: .42, ln: .10, tw: .28 }),          // 어깨로 타는 리듬
  p: po({ R: [2.55, .10, .45], L: [-.18, 1.55, .62], sl: .16, sr: .20, ln: .16, tw: -.12, hy: -.35, hp: -.22 }),                 // 하늘 가리키기
  c: po({ R: [.95, .35, -.55], L: [-.18, 1.55, .62], sl: .20, sr: .16, ln: -.12, tw: .30, hy: .25, hp: .15 }),                    // 가로질러 내리기
  e: po({ L: [.25, .55, 1.95], R: [.25, .55, 1.95], sl: .22, sr: .22, hl: .30, kl: .55, hr: .30, kr: .55, hp: -.12 }),               // 처마: 두 팔로 기와지붕 선
  o: po({ L: [.55, .15, .80], R: [.55, .15, .80], sl: .12, sr: .12, hp: -.05 }),                                                  // 활짝 열기
  h: po({ L: [2.75, .85, .10], R: [2.75, .85, .10], sl: .10, sr: .10, hp: -.18 }),                                                // 머리 위로 모으기
  k: po({ L: [1.35, .15, .05], R: [-.45, 1.25, .15], hl: 1.15, kl: 1.30, ln: -.08, tw: -.25 }),                                    // 무릎 들며 지르기
  s: po({ L: [.80, 1.10, .30], R: [.80, 1.10, .30], sl: .34, sr: .34, hl: .70, kl: 1.10, hr: .70, kr: 1.10, bd: .30, hp: -.20 }),    // 낮게 앉기
  j: po({ L: [2.70, .05, .55], R: [2.70, .05, .55], hl: .35, kl: .95, hr: .15, kr: .75, up: .30, hp: -.25 }),                       // 뛰어오르기
  w: po({ L: [.10, .15, 1.45], R: [.10, 1.30, 1.10], sl: .16, sr: .16, ln: -.14, hy: .45 }),                                       // 옆으로 물결
  r: po({ L: [.95, 1.55, .08], R: [-.55, 1.45, .10], hl: .05, kl: .15, hr: 1.10, kr: 1.45, bd: .14, hp: -.05, tw: .16 }),                       // 제자리 달리기
  b: po({ L: [1.25, .40, -.06], R: [1.25, .40, -.06], sl: .05, sr: .05, hl: 1.00, kl: 1.30, hr: .22, kr: .45, bd: .22, hp: -.12 }),       // 자전거 손잡이 잡고 페달 밟기
  t: po({ L: [.55, 1.75, -.30], R: [.55, 1.75, -.30], sl: .04, sr: .04 }),                                                       // 돌기
};
for (const k of Object.keys(M)) M[k.toUpperCase()] = mir(M[k]);
const FORM = [ // [옆, 앞]
  [[0, 1.6], [-1.7, .7], [1.7, .7], [-3.4, -.2], [3.4, -.2], [-1.1, -1.5], [1.1, -1.5]], [[0, .2], [-1.6, .2], [1.6, .2], [-3.2, .2], [3.2, .2], [-4.8, .2], [4.8, .2]],
  [[0, 2.0], [-1.5, 1.0], [1.5, 1.0], [-3.0, 0], [3.0, 0], [-4.5, -1.0], [4.5, -1.0]], [[0, -1.6], [-1.4, 1.4], [1.4, 1.4], [-2.8, -.1], [2.8, -.1], [-4.3, 1.4], [4.3, 1.4]] ];
function pose(b, i) { const w = WAVE.find(w => b >= w[0] && b < w[1]); if (w) b = Math.max(w[0], b - i * .11); const k = Math.floor(b), f = b - k, A = M[SEQ[Math.max(0, k - 1)]], B = M[SEQ[k]], up = B === M.j || B === M.J ? .34 : (B === M.r || B === M.R) ? .07 : 0, u = 1 - (1 - Math.min(1, f / (up > .1 ? .55 : .46))) ** 3, r = {}; for (const q in Z) r[q] = q === 'L' || q === 'R' ? A[q].map((v, m) => mix(v, B[q][m], u)) : mix(A[q], B[q], u); r.air = Math.sin(Math.PI * Math.min(1, f / .8)) * up; const t = SEQ[k] === 't' ? (SEQ[k - 1] === 't' ? 1 + f : f) / 2 : 0; r.spin = ss(0, 1, t) * TAU; return r; }
const foot = (h, k, s) => (.43 * Math.cos(h) + .49 * Math.cos(h - k)) * Math.cos(s);

export class Show {
  constructor(world) { this.w = world; this.lv = 0; this.s = 0; this.kt = 0; this.ev = null; this.done = false; this.aft = 0; this.g = new THREE.Group(); world.root.add(this.g); this.set = {}; }
  // 공연은 이벤트를 켰을 때만 나온다. 노래가 끝나면 인사하고 조금 뒤에 물러난다
  get id() { const h = this.w.h, q = this.w.era === 'past' ? 'samul' : 'kpop'; return this.ev === q && (h >= NIGHT[0] || h < NIGHT[1]) && !(this.done && this.aft > 24) ? q : null; }
  // 공연 시각(초). 노래의 재생 위치를 따른다
  time() { return this.kt; }

  // ---- 사람들
  cast(P) {
    const R = P.R, { x: X, y: Y } = PLACE, D = P.dens, H = NIGHT;
    // 사물놀이패 넷과 소고잡이 여덟
    const g = P.group('past', H, (g, t, dt) => { const T = this.time('samul'), k = PM.barAt(T), b = k * 4, B = Math.floor(k), f = b - B * 4, by = Math.abs(Math.sin(Math.PI * b)), hit = PM.HIT.includes(B), roll = PM.ROLL.includes(B), call = CALL(k), end = k >= 72, run = k >= 64 && k < 71.4, bow = this.done ? ss(.8, 1.8, this.aft) * (1 - ss(3.2, 4.4, this.aft)) : 0, sec = SEC[secAt(k)];
      const st = hit ? Math.max(...[0, 1, 2, 3, 3.5].map(q => f >= q ? Math.exp(-(f - q) * 7) : 0)) : 0;   // 덩 덩 쿵따 쿵: 다 함께 발을 구른다
      for (const p of g.P) { p.init = p.init || false; let air = 0; const dip = end ? .10 : .09 + .16 * (1 - by) + st * .22;
        if (p.role) { const fw = ss(43.6, 44.6, k) * (1 - ss(47.4, 48.4, k)), tn = run ? ss(0, 1, ((k - 64) / 2 - p.i * .25) % 4) * TAU : 0, out = call && f < 2 ? .5 * Math.sin(Math.PI * f / 2) : 0; P.to(p, X + p.px * (1 - fw * .22), Y + p.py - fw * 1.3 - out, S + (end ? 0 : Math.sin(b * Math.PI / 4 + p.i) * .18), dt); p.fa = p.a; p.sp = tn; p.hl = p.hr = dip; p.kl = p.kr = dip * 2; p.sl = p.sr = .08; p.ln = end ? 0 : Math.sin(b * Math.PI / 2 + p.i) * .08; p.hy = end ? 0 : Math.sin(b * Math.PI / 2) * .22; p.hp = .08 + .10 * (1 - by) - (call && f < 2 ? .22 : 0); p.bend = bow * .75; air = call && f >= 2 ? hop(f - 2) * .16 : 0;
          if (p.role === 'kk' || p.role === 'jing') { const q = lift(p.role, b), big = p.role === 'jing'; p.aL = big ? .95 : .62; p.eL = big ? .62 : 1.10; p.rL = -.42; p.aR = (big ? .55 : .50) + q * (big ? -.45 : -.10); p.eR = (big ? .95 : 1.05) + q * (big ? .45 : .25); p.rR = -.34 + q * (big ? .75 : .85); if (p.role === 'kk' && (end || (call && f < 1.6))) { const u = end ? 1 : Math.sin(Math.PI * f / 1.6); p.aR = mix(p.aR, 2.7, u); p.eR = mix(p.eR, .2, u); p.rR = mix(p.rR, .25, u); } }
          else { const l = p.role === 'buk' ? 0 : lift('jl', b), r = lift(p.role === 'buk' ? 'buk' : 'jr', b); p.aL = .30 + l * .55; p.eL = 1.0 + l * .45; p.rL = p.role === 'buk' ? .12 : .30 + l * .40; p.aR = .34 + r * .85; p.eR = .95 + r * .60; p.rR = .28 + r * .35; if (end) { p.aR = 2.6; p.eR = .25; p.rR = .3; } } }
        else { const [x, y] = place(p.i, k), e = .02, [x0, y0] = place(p.i, k - e), [x1, y1] = place(p.i, k + e), v = this.done ? 0 : Math.hypot(x1 - x0, y1 - y0) / (e * 2 * (PM.bar(B + 1) - PM.bar(B))), form = sec[1], face = form === 'g' ? Math.atan2(-y, -x) : form === 'l' ? mix(S, x > 0 ? -Math.PI : 0, sec[2] ? .25 : .45) : S;
          P.to(p, X + x, Y + y, v > .75 ? Math.atan2(y1 - y0, x1 - x0) : face, dt); p.fa = (p.fa ?? p.a) + wr((v > .75 ? Math.atan2(y1 - y0, x1 - x0) + .2 : face) - (p.fa ?? p.a)) * Math.min(1, dt * 7); P.gait(p, v, dt);
          // 원으로 돌 때는 한 사람씩 차례로 두 바퀴를 감아 돌고, 상모 대목에서는 모두 제자리에서 돈다
          const w = form === 'c' ? ((b / (run ? 8 : 16) + p.i / 8) % 1) : 0, sp = w > .78 && v > .75 ? (w - .78) / .22 : 0, sol = form === 's' && k - sec[0] > .9 ? 1 : 0; p.sp = sp ? ss(0, 1, sp) * TAU * 2 : sol ? (b / 2 - Math.floor(b / 2 / 1e3) * 1e3) * TAU : 0;
          let up = call && f >= 1.8 ? Math.min(1, (f - 1.8) * 5) : (B === 26 || B === 58) ? .9 : form === 'g' ? .55 + .35 * by : end ? 1 : sol ? .35 : 0; if (this.done) up *= 1 - bow; if (call && f >= 2) air = hop(f - 2) * .34 + hop(f - 3) * .20; if ((B === 26 || B === 58) && f < 1) air = hop(f) * .38; if (sol) air = Math.abs(Math.sin(Math.PI * b)) * .13; const kn = B >= 44 && B < 48 ? 1 : 0;
          const lo = (call && f < 1.8 ? .30 : 0) + st * .26 + (kn ? .22 : 0), q = by; p.hl = (p.hl0 = lo + (v < .6 ? .05 + .10 * (1 - by) : 0)); p.hr = p.hl; p.kl = p.kr = p.hl * 2; p.bend = .10 + (sp || sol ? .20 : 0) + bow * .75;
          const sw = Math.sin(Math.PI * b / 2); p.aL = mix(1.15 + .45 * sw, 2.65, up); p.eL = mix(.55, .25, up); p.rL = mix(-.10, .30, up); p.aR = mix(1.05 + .45 * sw + q * .2, 2.65, up); p.eR = mix(.65 + q * .4, .25 + q * .2, up); p.rR = mix(-.05 + q * .35, .30, up); if (roll) { p.rR = -.1 + Math.abs(Math.sin(Math.PI * b * 1.5)) * .5; p.eR = 1.0; } p.hy = this.done ? 0 : Math.sin(U.uTime.value * 7.4) * .16; p.hp = this.done ? 0 : Math.cos(U.uTime.value * 7.4) * .13; }
        p.a = p.fa + p.sp; p.dz = Math.max(foot(p.hl || 0, p.kl || 0, p.sl || 0), foot(p.hr || 0, p.kr || 0, p.sr || 0)) - .92 + air; } }, X, Y, 14); g.on = () => this.id === 'samul';
    [['kk', 'kkwaeng', 3, -1.0, 1.2, 0x23262c], ['janggu', 'janggu', 2, -2.7, .2, 0xb8322a], ['buk', 'buk', 2, 1.0, 1.2, 0x2c4a94], ['jing', 'jing', 2, 2.7, .2, 0x23262c]].forEach(([role, prop, v, px, py, c1], i) => P.man(g, 'pung', { role, prop, v, px, py: py - .6, c1, i, glow: .85, shy: .4, s: 1 }));
    for (let i = 0; i < 8; i++) P.man(g, 'pung', { i, n: 8, prop: 'sogo', v: 1, c1: i % 2 ? 0x2c4a94 : 0x23262c, glow: .8, shy: .5, s: .97 + R() * .05 });
    const ring = (era, n, f, up) => { const q = P.group(era, H, up, X, Y, 16); q.on = () => this.id === (era === 'past' ? 'samul' : 'kpop'); for (let i = 0; i < n; i++) { const row = i % 3, a = mix(-.12, Math.PI + .12, (i + .3 + R() * .4) / n), r = 9.0 + row * 1.0 + R() * .4, [k, o] = f(); P.stand(q, k, X + Math.cos(a) * r * 1.12, Y + Math.sin(a) * r * .92, a + Math.PI, { ...o, look: 0, glow: .55, shy: .8 }); } return q; };
    const folk = () => { const q = R(); return q < .38 ? ['scholar', { c1: [0xe9e5da, 0xcfdcdc, 0xb9cbd6, 0xdcd3bd][R() * 4 | 0], c2: 0x2f4d6c, pose: 'idle' }] : q < .72 ? ['folk', { c1: [0xe9e5da, 0xd8cfb8, 0xc9bfa6][R() * 3 | 0], v: R() < .6 ? 1 : 2, pose: 'idle' }] : ['woman', { c1: [0xe9e5da, 0xe8dcc0, 0xa9cfc4, 0xe3c4b8][R() * 4 | 0], c2: [0x44557e, 0x8e8a7e, 0x6d4a52][R() * 3 | 0], v: 1, pose: R() < .5 ? 'fold' : 'idle' }]; };
    ring('past', Math.round(30 * D), folk, (g, t) => { const k = PM.barAt(this.time('samul')), b = this.done ? 0 : k * 4, f = b % 4; for (const p of g.P) { const q = Math.sin(Math.PI * b + p.r * .15), w = p.r % 3 < 1; if (!w && p.pose === 'idle' && ((CALL(k) && f >= 2) || k >= 72 || Math.floor(k) === 26 || Math.floor(k) === 58)) { p.aL = p.aR = 2.5; p.eL = p.eR = .3; p.rL = p.rR = .25; } else if (!w && p.pose === 'idle') { p.aL = p.b[0]; p.aR = p.b[2]; p.eL = p.b[1]; p.eR = p.b[3]; p.rL = p.b[4]; p.rR = p.b[5]; } p.ln = q * .05; p.hy = q * .10; if (w) { p.aL = .55 + q * .35; p.aR = .55 - q * .35; p.eL = p.eR = .75; p.rL = p.rR = 1.0; } } });   // 셋 중 하나는 어깨춤
    // K팝 댄서 일곱
    const k = P.group('modern', H, (g, t, dt) => { const b = beat(this.time('kpop')), ph = Math.floor(b / 8), A = FORM[PLAN[Math.max(0, ph - 1)]], B = FORM[PLAN[ph]], u = ss(0, 3.2, b - ph * 8), mv = A !== B && u > 0 && u < 1;
      for (const p of g.P) { const q = pose(b, p.i), x = mix(A[p.i][0], B[p.i][0], u), y = mix(A[p.i][1], B[p.i][1], u), bo = .10 * (1 - Math.abs(Math.sin(Math.PI * b))); p.x = X + x; p.y = Y - y; p.z = this.w.ht(p.x + p.ox, p.y + p.oy) ?? p.z; p.init = true; p.a = S + q.spin;
        [p.aL, p.eL, p.rL] = q.L; [p.aR, p.eR, p.rR] = q.R; p.hl = q.hl + bo; p.kl = q.kl + bo * 2; p.hr = q.hr + bo; p.kr = q.kr + bo * 2; p.sl = q.sl; p.sr = q.sr; p.ln = q.ln; p.tw = q.tw; p.hy = q.hy; p.hp = q.hp; p.bend = q.bd;
        if (mv && Math.hypot(A[p.i][0] - B[p.i][0], A[p.i][1] - B[p.i][1]) > .3) { const w = Math.sin(Math.PI * b), e = Math.sin(Math.PI * u) * .55; p.hl += w * e; p.hr -= w * e; p.kl += Math.max(0, -w) * e * 1.4; p.kr += Math.max(0, w) * e * 1.4; }
        p.dz = Math.max(foot(p.hl, p.kl, p.sl), foot(p.hr, p.kr, p.sr)) - .92 + q.air; } }, X, Y, 14); k.on = () => this.id === 'kpop';
    [[0xd8304f, 2], [0xf1ece0, 1], [0xf1ece0, 4], [0xd8304f, 3], [0xd8304f, 1], [0xf1ece0, 2], [0xf1ece0, 3]].forEach(([c1, v], i) => P.man(k, 'idol', { i, c1, c2: i % 2 ? 0x1b1c22 : 0x23252d, v, glow: 1.9, shy: .35, s: .98 + (i % 3) * .02 }));
    ring('modern', Math.round(34 * D), () => { const [q, o] = P.dress(), r = R(), z = r < .55 ? { prop: 'cheer', pose: 'wave' } : r < .8 ? { prop: 'phone', pose: 'phone' } : { pose: 'idle' }; return [q, { ...o, ...z }]; }, (g, t) => { const b = beat(this.time('kpop')); for (const p of g.P) { const q = Math.sin(Math.PI * b / 2 + p.r * .06), j = Math.abs(Math.sin(Math.PI * b / 1 + p.r * .1)); if (p.pose === 'wave') { p.aR = 2.45 + j * .15; p.eR = .45; p.rR = .18 + q * .32; } p.ln = q * .06; p.hl = p.hr = .06 * j; p.kl = p.kr = .12 * j; p.dz = foot(.06 * j, .12 * j, 0) - .92; } });
  }

  // ---- 무대
  build() {
    const { x, y } = PLACE, z = (this.w.ht(x, y) ?? 0), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }, on = U.uOn, t = U.uTime, vs = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const disc = (r, frag, un) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.ShaderMaterial({ ...add, uniforms: { on, t, ...un }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform float on,t;${frag}` })); m.position.set(x, y, z + .05); m.renderOrder = 2; return m; };
    const A = this.set.samul = new THREE.Group(), B = this.set.kpop = new THREE.Group(); this.g.add(A, B); A.visible = B.visible = false;
    // 사물놀이: 화톳불 넷과 바닥에 번지는 불빛
    const fl = this.fire = { v: 1 }, F = []; for (const s of [-1, 1]) for (const q of [-1, 1]) F.push([x + s * 8.2, y + q * 5.4 - .8]); this.fires = F; A.add(disc(13, 'uniform float f;void main(){float r=length(u-.5)*2.;gl_FragColor=vec4(vec3(1.,.46,.14)*pow(max(0.,1.-r),1.5)*.30*on*f,1.);}', { f: this.fl = { value: 1 } }));
    const iron = new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: .8, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: 0x3a2010, roughness: 1, emissive: 0xff5a14, emissiveIntensity: .8 }), fg = new THREE.PlaneGeometry(.95, 1.5); fg.rotateX(Math.PI / 2);
    const fm = new THREE.ShaderMaterial({ ...add, uniforms: { on, t }, vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x+modelMatrix[3].z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying float s;uniform float on,t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float k=n(vec2(u.x*4.+s,u.y*3.-t*2.6))*.6+n(vec2(u.x*9.,u.y*7.-t*4.6+s))*.4,w=abs(u.x-.5+(k-.5)*.34*u.y)*2.,a=smoothstep(1.,.0,w/(.72*(1.-u.y*.82)))*smoothstep(1.,.25,u.y+(k-.5)*.5)*smoothstep(0.,.08,u.y);gl_FragColor=vec4(mix(vec3(1.,.24,.03),vec3(1.,.80,.36),a*a)*a*1.5*on,1.);}' });
    for (const [X, Y] of F) { const h = this.w.ht(X, Y) ?? z, G = new THREE.Group(); G.position.set(X, Y, h); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, l = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .95, 6), iron); l.position.set(Math.cos(a) * .20, Math.sin(a) * .20, .45); l.rotation.set(Math.PI / 2 - Math.sin(a) * .28, 0, 0); l.rotation.order = 'ZXY'; G.add(l); } const b = new THREE.Mesh(new THREE.CylinderGeometry(.34, .20, .30, 14, 1, true), iron); b.rotation.x = Math.PI / 2; b.position.z = .98; b.castShadow = true; G.add(b); for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, .55, 6), wood); l.position.set(Math.cos(k * 1.3) * .08, Math.sin(k * 1.3) * .08, 1.10); l.rotation.set(1.2 + k * .2, k * 1.1, k); G.add(l); } for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(fg, fm); m.position.z = 1.78; m.rotation.z = r; m.renderOrder = 3; G.add(m); } A.add(G); }
    // K팝: 색이 도는 바닥 조명, 하늘로 오르는 빛줄기, 조명 상자
    const c1 = this.c1 = { value: new THREE.Color() }, c2 = this.c2 = { value: new THREE.Color() }, bt = this.bt = { value: 0 };
    B.add(disc(10, 'uniform vec3 c1,c2;uniform float b;void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x),q=1.-fract(b),w=smoothstep(.10,.0,abs(r-(1.-q)*.95))*q;float ray=.55+.45*sin(a*8.+t*1.1);vec3 c=mix(c1,c2,.5+.5*sin(a*2.+t*.7+r*3.)*smoothstep(0.,.35,r));ray=mix(.6,ray,smoothstep(.05,.4,r));float e=smoothstep(1.,.72,r);gl_FragColor=vec4(c*e*(.16+.20*q*q+.14*ray*(1.-r)+w*.55)*on,1.);}', { c1, c2, b: bt }));
    const len = 17, bg = new THREE.CylinderGeometry(1.25, .10, len, 18, 1, true); bg.translate(0, len / 2, 0); bg.rotateX(Math.PI / 2); this.beams = []; const box = new THREE.BoxGeometry(.42, .34, .30), dark = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: .6 });
    for (let i = 0; i < 8; i++) { const X = x + (i - 3.5) * 2.5, Y = y + 5.6 + Math.abs(i - 3.5) * -.25, h = this.w.ht(X, Y) ?? z, m = new THREE.Mesh(bg, new THREE.ShaderMaterial({ ...add, uniforms: { on, t, c: i % 2 ? c1 : c2, b: bt }, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u;varying float f;uniform float on,t,b;uniform vec3 c;void main(){float a=pow(1.-u.y,1.5)*smoothstep(0.,.75,f);gl_FragColor=vec4(c*a*(.34+.26*(1.-fract(b)))*on,1.);}' })); m.position.set(X, Y, h + .32); m.renderOrder = 3; const o = new THREE.Mesh(box, dark); o.position.set(X, Y, h + .16); this.beams.push(m); B.add(m, o); }
  }

  // ---- 소리
  // 누르는 순간에 불러야 휴대폰이 노래 재생을 허락한다. L: { samul, kpop } 노래 파일 주소(없으면 소리 없이 춤만 춘다)
  start(c, L) { this.c = c; this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(c.destination); this.tr = {}; for (const id in L) { const a = new Audio(), g = c.createGain(); a.preload = 'auto'; c.createMediaElementSource(a).connect(g).connect(this.bus); a.src = NONE; a.play().catch(() => { }); this.tr[id] = { id, a, g, url: L[id], off: 0 }; } }
  get a() { return this.src?.a ?? null; }
  sleep(h) { const a = this.a; if (h) { this.was = a && !a.paused ? a : null; a?.pause(); } else { this.was?.play().catch(() => { }); this.was = null; } }
  // 이벤트: 공연을 처음부터 시작한다. id가 없으면 공연과 노래를 끝낸다
  event(id) { this.ev = id; this.done = false; this.aft = 0; this.wait = 0; if (this.src) this.cut(id ? .25 : .9); this.kt = 0; }
  cut(n = 1.4) { const s = this.src, t = this.c.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + n); s.off = n + .1; this.src = null; this.lv = 0; }
  // 공연 노래를 처음부터 튼다
  sound(id) {
    if (this.src?.id === id) return; if (this.src) this.cut(); const s = this.tr?.[id]; if (!s) return;
    if (!s.a.src.endsWith(s.url.split('/').pop())) s.a.src = s.url; s.off = 0; const t = this.c.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(1, t); this.kt = 0; try { s.a.currentTime = 0; } catch { } s.a.play().catch(() => { }); this.src = s;
  }
  // s: 배경 음악을 얼마나 비켜 줄지(0~1). 가까울수록 공연이 커지고 배경 음악은 작아진다
  update(dt, me, on, talk, people) {
    const id = people ? this.id : null, d = Math.hypot(me.x - PLACE.x, me.y - PLACE.y, Math.max(0, me.z - 5)); if (this.done) this.aft += dt; this.now = id; for (const q in this.set) this.set[q].visible = q === id && d < 420; const s = id && on && !this.done ? 1 : 0;
    if (this.c) {
      for (const k in this.tr) { const r = this.tr[k]; if (r.off && (r.off -= dt) <= 0) { r.off = 0; if (this.src !== r) r.a.pause(); } }
      const near = s ? id : null; if (near || this.lv < .004) this.sound(near); const to = this.src && this.src.id === near ? s : 0;
      this.lv += clamp(to - this.lv, -dt * .7, dt * 1.6); this.s = this.lv; /* 노래 첫머리가 들리게 바로 커지고, 끝나면 배경 음악이 이어받는다 */ this.bus.gain.setTargetAtTime(.45 * this.lv ** 1.6 * (talk ? .75 : 1), this.c.currentTime, .12);
    }
    if (id && !this.done) { // 춤 시계를 귀에 들리는 노래 위치에 맞춘다. 블루투스 이어폰처럼 늦게 들리는 만큼 뺀다
      const a = this.a, play = a && !a.paused && a.readyState > 2 && a.currentTime > 0, hold = a && !play && !a.ended && this.kt < .05 && (this.wait = (this.wait || 0) + dt) < 8, end = id === 'kpop' ? LEN : PM.LEN;
      if (play) { this.wait = 0; const g = Math.max(0, a.currentTime - Math.min(.4, this.c.outputLatency || 0)), e = g - this.kt; this.kt = Math.abs(e) > .2 ? g : this.kt + dt + e * Math.min(1, dt * 4); } else if (!hold) this.kt += dt;
      if (this.kt >= end - .05 || (a?.ended && this.kt > 1)) { this.done = true; this.kt = end; }
    }
    if (!id || d > 420) return; const t = this.time(id), T = U.uTime.value;
    if (id === 'samul') { const b = PM.barAt(t) * 4, k = Math.floor(b / 4), p = Math.exp(-(b % 1) * 3.5); this.fl.value = (.86 + .09 * Math.sin(T * 9.1) + .07 * Math.sin(T * 14.7 + 1)) * (1 + (this.done ? 0 : PM.HIT.includes(k) ? .55 : CALL(k) || k >= 56 ? .32 : .12) * p); /* 화톳불이 박마다 일렁인다 */ }
    else { const b = beat(t), h = Math.floor(b / 8) * .137 + T * .012; this.bt.value = b; const hue = v => .50 + .45 * (.5 + .5 * Math.sin(v)); this.c1.value.setHSL(hue(h * 6 + 1.4), .85, .58); this.c2.value.setHSL(hue(h * 6 - 1.5), .85, .56); /* 청록에서 보라, 분홍까지만 */ U.uStage.value.copy(this.c1.value).lerp(this.c2.value, .5 + .5 * Math.sin(b * Math.PI / 4)).lerp(new THREE.Color(1, .92, .84), .62).multiplyScalar(1.15); this.beams.forEach((m, i) => { const q = (i - 3.5) / 3.5; m.rotation.set(-.10 - .16 * Math.sin(b * Math.PI / 8 + i * .8), q * .42 + .26 * Math.sin(b * Math.PI / 8 + (i % 2 ? 1.6 : 0)), 0); }); }
  }
}
