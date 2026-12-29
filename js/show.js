// 광화문 앞 밤 공연: 1890년대에는 사물놀이, 오늘의 서울에는 K팝 댄스. 장단·안무·무대 조명·공연 소리를 한 시계로 맞춘다
import * as THREE from 'three';
import { U, V3 } from './world.js?v=7cfcee5a';
import { BPM, T0, LEN, SEQ, PLAN, WAVE } from './song.js?v=7cfcee5a';
export const PLACE = { x: -5.8, y: -334 }, NIGHT = [19, 4];
const TAU = Math.PI * 2, S = -Math.PI / 2, clamp = THREE.MathUtils.clamp, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const SR = 44100;

// ---------------------------------------------------------------- 사물놀이 장단
// 앞은 자진모리(12칸), 뒤는 빨라진 휘모리풍(8칸). 덩=양손, 쿵=왼손, 덕=오른손
const T1 = .172, N1 = 8, T2 = .148, N2 = 12, L1 = 12 * T1 * N1, L2 = 8 * T2 * N2; export const SAMUL = L1 + L2 + T2 * 8;
const hits = { kk: [], jing: [], jl: [], jr: [], buk: [] };   // [시각, 세기]
{ const put = (k, t, v) => hits[k].push([t, v]);
  for (let c = 0; c < N1; c++) { const o = c * 12 * T1, fill = c % 4 === 3; put('jing', o, 1); for (const s of [0, 3, 6, 9]) { put('kk', o + s * T1, s ? .8 : 1); } for (const s of fill ? [2, 5, 7, 8, 10, 11] : [2, 5, 8, 11]) put('kk', o + s * T1, .42); for (const [s, l, r] of [[0, 1, 1], [3, .8, .8], [6, .9, .9], [8, 0, .55], [9, .8, 0], [11, 0, .55]]) { l && put('jl', o + s * T1, l); r && put('jr', o + s * T1, r); } for (const [s, v] of [[0, 1], [3, .7], [6, .85], [9, .8], ...(fill ? [[10, .6], [11, .7]] : [])]) put('buk', o + s * T1, v); }
  for (let c = 0; c < N2; c++) { const o = L1 + c * 8 * T2; put('jing', o, .85); for (let s = 0; s < 8; s++) if (s !== 1 || c % 2) put('kk', o + s * T2, s % 4 === 0 ? 1 : s % 2 ? .4 : .7); for (const [s, l, r] of [[0, 1, 1], [2, 0, .7], [3, .85, 0], [5, 0, .7], [6, .85, 0]]) { l && put('jl', o + s * T2, l); r && put('jr', o + s * T2, r); } for (const [s, v] of [[0, 1], [3, .8], [6, .8]]) put('buk', o + s * T2, v); }
  { const o = L1 + L2; for (const k of ['kk', 'jl', 'jr', 'buk']) for (const s of [0, 1, 2, 4]) put(k, o + s * T2, s === 4 ? 1.1 : .8); put('jing', o + 4 * T2, 1.1); } }
// 치는 순간 0, 다음 박을 기다리며 들어 올린다
function lift(k, t) { const H = hits[k]; let a = 0, b = H.length; while (a < b) { const m = a + b >> 1; H[m][0] <= t ? a = m + 1 : b = m; } const p = H[(a || H.length) - 1][0] - (a ? 0 : SAMUL), q = H[a % H.length], n = q[0] + (a === H.length ? SAMUL : 0), g = n - p, u = (t - p) / g; return Math.sin(Math.PI * Math.min(1, u) ** 1.15) * Math.min(1, g / .42) * (.55 + .45 * q[1]); }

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
  constructor(world) { this.w = world; this.lv = 0; this.s = 0; this.t = 0; this.z = 0; this.kt = 0; this.ev = null; this.done = false; this.g = new THREE.Group(); world.root.add(this.g); this.set = {}; }
  get id() { const h = this.w.h; return h >= NIGHT[0] || h < NIGHT[1] ? this.w.era === 'past' ? 'samul' : 'kpop' : null; }
  // 공연 시각(초). 사물놀이는 소리 시계, K팝은 노래의 재생 위치를 따른다
  time(id) { if (id === 'kpop') return this.kt; const t = (this.c && this.c.state === 'running' ? this.c.currentTime : this.t) - this.z; return ((t % SAMUL) + SAMUL) % SAMUL; }

  // ---- 사람들
  cast(P) {
    const R = P.R, { x: X, y: Y } = PLACE, D = P.dens, H = NIGHT;
    // 사물놀이패 넷과 소고잡이 여덟
    const g = P.group('past', H, (g, t, dt) => { const s = this.time('samul'), fast = s > L1, beat = fast ? (s - L1) / (T2 * 4) : s / (T1 * 3), end = s > L1 + L2 + T2 * 4;
      for (const p of g.P) { const by = Math.abs(Math.sin(Math.PI * beat)), dip = end ? .2 : .10 + .16 * (1 - by);
        if (p.role) { P.to(p, X + p.px, Y + p.py, S + Math.sin(beat * Math.PI / 4 + p.i) * .18, dt); p.hl = p.hr = dip; p.kl = p.kr = dip * 2; p.sl = p.sr = .08; p.ln = Math.sin(beat * Math.PI / 2 + p.i) * .07; p.hy = Math.sin(beat * Math.PI / 2) * .22; p.hp = .08 + .10 * (1 - by);
          if (p.role === 'kk' || p.role === 'jing') { const q = lift(p.role, s), big = p.role === 'jing'; p.aL = big ? .95 : .62; p.eL = big ? .62 : 1.10; p.rL = -.42; p.aR = (big ? .55 : .50) + q * (big ? -.45 : -.10); p.eR = (big ? .95 : 1.05) + q * (big ? .45 : .25); p.rR = -.34 + q * (big ? .75 : .85); }
          else { const l = p.role === 'buk' ? 0 : lift('jl', s), r = lift(p.role === 'buk' ? 'buk' : 'jr', s); p.aL = .30 + l * .55; p.eL = 1.0 + l * .45; p.rL = p.role === 'buk' ? .12 : .30 + l * .40; p.aR = .34 + r * .85; p.eR = .95 + r * .60; p.rR = .28 + r * .35; } }
        else { const v = fast ? 1.75 : 1.25, a = g.ang + p.i / p.n * TAU, rr = 5.6 + Math.sin(s * .5) * .35, sp = ss(.72, .80, (s / SAMUL * 2 + p.i / p.n) % 1) * (1 - ss(.92, 1, (s / SAMUL * 2 + p.i / p.n) % 1)); p.x = X + Math.cos(a) * rr; p.y = Y + Math.sin(a) * rr; p.z = this.w.ht(p.x + p.ox, p.y + p.oy) ?? p.z; p.a = a + Math.PI / 2 + .25 + sp * TAU * 2 * ((s * .9) % 1); p.init = true; P.gait(p, v, dt); p.bend = .10 + sp * .25; const q = Math.abs(Math.sin(Math.PI * beat)); p.aL = 1.15 + .45 * Math.sin(Math.PI * beat / 2); p.eL = .55; p.rL = -.10; p.aR = 1.05 + .45 * Math.sin(Math.PI * beat / 2) + q * .2; p.eR = .65 + q * .4; p.rR = -.05 + q * .35; p.hy = Math.sin(U.uTime.value * 7.4) * .16; p.hp = Math.cos(U.uTime.value * 7.4) * .13; }
        p.dz = Math.max(foot(p.hl || 0, p.kl || 0, p.sl || 0), foot(p.hr || 0, p.kr || 0, p.sr || 0)) - .92; }
      g.ang = (g.ang ?? 0) + dt * (end ? .1 : fast ? 1.75 : 1.25) / 5.6; }, X, Y, 14);
    [['kk', 'kkwaeng', 3, -1.0, 1.2, 0x23262c], ['janggu', 'janggu', 2, -2.7, .2, 0xb8322a], ['buk', 'buk', 2, 1.0, 1.2, 0x2c4a94], ['jing', 'jing', 2, 2.7, .2, 0x23262c]].forEach(([role, prop, v, px, py, c1], i) => P.man(g, 'pung', { role, prop, v, px, py: py - .6, c1, i, glow: .85, shy: .4, s: 1 }));
    for (let i = 0; i < 8; i++) P.man(g, 'pung', { i, n: 8, prop: 'sogo', v: 1, c1: i % 2 ? 0x2c4a94 : 0x23262c, glow: .8, shy: .5, s: .97 + R() * .05 });
    const ring = (era, n, f, up) => { const q = P.group(era, H, up, X, Y, 16); for (let i = 0; i < n; i++) { const row = i % 3, a = mix(-.12, Math.PI + .12, (i + .3 + R() * .4) / n), r = 9.0 + row * 1.0 + R() * .4, [k, o] = f(); P.stand(q, k, X + Math.cos(a) * r * 1.12, Y + Math.sin(a) * r * .92, a + Math.PI, { ...o, look: 0, glow: .55, shy: .8 }); } return q; };
    const folk = () => { const q = R(); return q < .38 ? ['scholar', { c1: [0xe9e5da, 0xcfdcdc, 0xb9cbd6, 0xdcd3bd][R() * 4 | 0], c2: 0x2f4d6c, pose: 'idle' }] : q < .72 ? ['folk', { c1: [0xe9e5da, 0xd8cfb8, 0xc9bfa6][R() * 3 | 0], v: R() < .6 ? 1 : 2, pose: 'idle' }] : ['woman', { c1: [0xe9e5da, 0xe8dcc0, 0xa9cfc4, 0xe3c4b8][R() * 4 | 0], c2: [0x44557e, 0x8e8a7e, 0x6d4a52][R() * 3 | 0], v: 1, pose: R() < .5 ? 'fold' : 'idle' }]; };
    ring('past', Math.round(30 * D), folk, (g, t) => { const s = this.time('samul'), b = s > L1 ? (s - L1) / (T2 * 4) : s / (T1 * 3); for (const p of g.P) { const q = Math.sin(Math.PI * b + p.r * .15), w = p.r % 3 < 1; p.ln = q * .05; p.hy = q * .10; if (w) { p.aL = .55 + q * .35; p.aR = .55 - q * .35; p.eL = p.eR = .75; p.rL = p.rR = 1.0; } } });   // 셋 중 하나는 어깨춤
    // K팝 댄서 일곱
    const k = P.group('modern', H, (g, t, dt) => { const b = beat(this.time('kpop')), ph = Math.floor(b / 8), A = FORM[PLAN[Math.max(0, ph - 1)]], B = FORM[PLAN[ph]], u = ss(0, 3.2, b - ph * 8), mv = A !== B && u > 0 && u < 1;
      for (const p of g.P) { const q = pose(b, p.i), x = mix(A[p.i][0], B[p.i][0], u), y = mix(A[p.i][1], B[p.i][1], u), bo = .10 * (1 - Math.abs(Math.sin(Math.PI * b))); p.x = X + x; p.y = Y - y; p.z = this.w.ht(p.x + p.ox, p.y + p.oy) ?? p.z; p.init = true; p.a = S + q.spin;
        [p.aL, p.eL, p.rL] = q.L; [p.aR, p.eR, p.rR] = q.R; p.hl = q.hl + bo; p.kl = q.kl + bo * 2; p.hr = q.hr + bo; p.kr = q.kr + bo * 2; p.sl = q.sl; p.sr = q.sr; p.ln = q.ln; p.tw = q.tw; p.hy = q.hy; p.hp = q.hp; p.bend = q.bd;
        if (mv && Math.hypot(A[p.i][0] - B[p.i][0], A[p.i][1] - B[p.i][1]) > .3) { const w = Math.sin(Math.PI * b), e = Math.sin(Math.PI * u) * .55; p.hl += w * e; p.hr -= w * e; p.kl += Math.max(0, -w) * e * 1.4; p.kr += Math.max(0, w) * e * 1.4; }
        p.dz = Math.max(foot(p.hl, p.kl, p.sl), foot(p.hr, p.kr, p.sr)) - .92 + q.air; } }, X, Y, 14);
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
  // 누르는 순간에 불러야 휴대폰이 노래 재생을 허락한다. song: 노래 파일 주소(없으면 소리 없이 춤만 춘다)
  start(c, song) { this.c = c; this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(c.destination); this.song = song; if (!song) return; const a = this.a = new Audio(); a.preload = 'auto'; this.kg = c.createGain(); c.createMediaElementSource(a).connect(this.kg).connect(this.bus); a.src = NONE; a.play().catch(() => { }); }
  sleep(h) { const a = this.a; if (!a) return; if (h) { this.was = this.src?.id === 'kpop' && !a.paused; a.pause(); } else if (this.was) a.play().catch(() => { }); }
  // 이벤트: 공연을 처음부터 시작하고, 끝날 때까지 멀리서도 소리가 들리게 한다
  event(id) { this.ev = id; this.done = false; this.wait = 0; if (!id) return; if (this.src) this.cut(.25); this.kt = 0; this.t = 0; this.z = this.c ? this.c.currentTime + .05 : 0; }
  // 사물 소리를 계산으로 만들어 장단대로 한 바퀴를 녹음해 둔다
  samul() {
    const L = Math.round(SAMUL * SR), o = new Float32Array(L), P = (sec, f) => { const a = new Float32Array(sec * SR | 0); for (let i = 0; i < a.length; i++) a[i] = f(i / SR); return a; }, si = (f, t) => Math.sin(TAU * f * t), no = () => Math.random() * 2 - 1; let q = 0; const lp = (v, k) => q += (v - q) * k;
    const put = (a, t, g) => { let i = Math.round((t + (Math.random() - .5) * .007) * SR); if (i < 0) i += L; for (let k = 0; k < a.length; k++) { o[i] += a[k] * g; if (++i >= L) i = 0; } };
    const KK = [[1, 1], [1.52, .7], [2.09, .55], [2.74, .5], [3.41, .32], [4.27, .2]], kk = P(.34, t => { let v = 0; for (const [m, g] of KK) v += si(905 * m * (1 + .004 * Math.exp(-t * 30)), t) * g * Math.exp(-t * (9 + m * 4)); return v * .30 * Math.min(1, t * 2500) + no() * Math.exp(-t * 260) * .20; }), kd = P(.10, t => { let v = 0; for (const [m, g] of KK) v += si(925 * m, t) * g * Math.exp(-t * (34 + m * 9)); return v * .26 + no() * Math.exp(-t * 300) * .14; });
    const jing = P(3.0, t => { const b = 1 + .022 * Math.exp(-t * 2.2); let v = 0; for (const [f, g, d] of [[196, 1, 1.25], [297, .42, 1.7], [398, .38, 2.0], [571, .22, 3], [812, .14, 4.4], [1190, .08, 7]]) v += si(f * b, t) * g * Math.exp(-t * d); return v * .5 * Math.min(1, t * 160) * (1 + .14 * si(4.6, t) * Math.min(1, t * 2)); });
    const kung = P(.42, t => (Math.sin(TAU * (96 * t - 52 * Math.exp(-t * 26) / 26)) * Math.exp(-t * 9) + lp(no(), .08) * Math.exp(-t * 60) * 1.4) * .85), deok = P(.16, t => (si(430 + 150 * Math.exp(-t * 60), t) * Math.exp(-t * 34) * .45 + si(1010, t) * Math.exp(-t * 60) * .22 + no() * Math.exp(-t * 130) * .38)), buk = P(.55, t => (Math.sin(TAU * (72 * t - 48 * Math.exp(-t * 20) / 20)) * Math.exp(-t * 7) + si(148, t) * Math.exp(-t * 16) * .35 + lp(no(), .12) * Math.exp(-t * 50) * 1.6) * .95);
    for (const [t, v] of hits.kk) put(v < .5 ? kd : kk, t, v * .52); for (const [t, v] of hits.jing) put(jing, t, v * .26); for (const [t, v] of hits.jl) put(kung, t, v * .40); for (const [t, v] of hits.jr) put(deok, t, v * .85); for (const [t, v] of hits.buk) put(buk, t, v * .36);
    for (let i = 0; i < L; i++) o[i] = Math.tanh(o[i] * 1.15); const b = this.c.createBuffer(1, L, SR); b.copyToChannel(o, 0); return b;
  }
  cut(n = 1.4) { const { id, n: b, g } = this.src, t = this.c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + n); if (id === 'samul') b.stop(t + n + .1); else this.off = n + .1; this.src = null; this.lv = 0; }
  // 공연 소리를 바꾼다. 사물 소리는 시계와 같은 자리부터 되풀이하고, 노래는 처음부터 튼다
  sound(id) {
    if (this.src?.id === id) return; if (this.src) this.cut(); if (!id) return;
    if (id === 'kpop') { const a = this.a; if (!a) return; if (!a.src.endsWith(this.song.split('/').pop())) a.src = this.song; this.off = 0; const t = this.c.currentTime; this.kg.gain.cancelScheduledValues(t); this.kg.gain.setValueAtTime(LOUD.kpop, t); this.kt = 0; try { a.currentTime = 0; } catch { } a.loop = !this.ev; a.play().catch(() => { }); this.src = { id, g: this.kg }; return; }
    if (this.buf === undefined) this.buf = this.samul(); const n = this.c.createBufferSource(), t = Math.max(this.c.currentTime + .05, this.z), g = this.c.createGain(); n.buffer = this.buf; n.loop = true; g.gain.value = LOUD.samul; n.connect(g).connect(this.bus); n.start(t, (((t - this.z) % SAMUL) + SAMUL) % SAMUL); this.src = { id, n, g };
  }
  // s: 배경 음악을 얼마나 비켜 줄지(0~1). 가까울수록 공연이 커지고 배경 음악은 작아진다
  update(dt, me, on, talk, people) {
    this.t += dt; const id = people ? this.id : null, ev = id && this.ev === id, d = Math.hypot(me.x - PLACE.x, me.y - PLACE.y, Math.max(0, me.z - 5)), k = !ev ? ss(95, 15, d) : id === 'kpop' ? (this.done ? 0 : 1) : me.flying ? Math.max(0, 1 - (me.t - me.cut) / 7) : 1 /* 풍물은 드론이 떠오르는 동안 한 번만 잦아들고, 무대 위를 다시 지나도 되살아나지 않는다 */; this.now = id; for (const q in this.set) this.set[q].visible = q === id && d < 420; const s = id && on ? k : 0;
    if (this.c) {
      if (this.off && (this.off -= dt) <= 0) { this.off = 0; if (this.src?.id !== 'kpop') this.a.pause(); }
      if (id === 'samul' && on && d < 200 && this.buf === undefined) this.buf = this.samul();
      const near = s > .002 ? id : null; if (near || this.lv < .004) this.sound(near); const to = this.src && this.src.id === near ? s : 0;
      this.lv += clamp(to - this.lv, -dt * .7, dt * (ev ? 1.6 : .28)); this.s = this.lv; /* 길게 커지고 조금 더 빨리 사라진다. 이벤트는 노래 첫머리가 들리게 바로 커진다 */ this.bus.gain.setTargetAtTime(.45 * this.lv ** 1.6 * (talk ? .75 : 1), this.c.currentTime, .12);
    }
    if (id === 'kpop') { // 춤 시계를 귀에 들리는 노래 위치에 맞춘다. 블루투스 이어폰처럼 늦게 들리는 만큼 뺀다
      const a = this.a, play = this.src?.id === 'kpop' && !a.paused && a.readyState > 2 && a.currentTime > 0, hold = this.src?.id === 'kpop' && !play && !a.ended && this.kt < .05 && (this.wait = (this.wait || 0) + dt) < 8;
      if (play) { this.wait = 0; const g = Math.max(0, a.currentTime - Math.min(.4, this.c.outputLatency || 0)), e = g - this.kt; this.kt = Math.abs(e) > .2 ? g : this.kt + dt + e * Math.min(1, dt * 4); } else if (!hold) this.kt += dt;
      if (this.kt >= LEN || (ev && a?.ended)) { if (ev) this.done = true; this.kt = 0; if (!ev && a?.ended) a.play().catch(() => { }); } if (this.done) this.kt = Math.min(this.kt, LEN);
    }
    if (!id || d > 420) return; const t = this.time(id), T = U.uTime.value;
    if (id === 'samul') { this.fl.value = .86 + .09 * Math.sin(T * 9.1) + .07 * Math.sin(T * 14.7 + 1); }
    else { const b = beat(t), h = Math.floor(b / 8) * .137 + T * .012; this.bt.value = b; const hue = v => .50 + .45 * (.5 + .5 * Math.sin(v)); this.c1.value.setHSL(hue(h * 6 + 1.4), .85, .58); this.c2.value.setHSL(hue(h * 6 - 1.5), .85, .56); /* 청록에서 보라, 분홍까지만 */ U.uStage.value.copy(this.c1.value).lerp(this.c2.value, .5 + .5 * Math.sin(b * Math.PI / 4)).lerp(new THREE.Color(1, .92, .84), .62).multiplyScalar(1.15); this.beams.forEach((m, i) => { const q = (i - 3.5) / 3.5; m.rotation.set(-.10 - .16 * Math.sin(b * Math.PI / 8 + i * .8), q * .42 + .26 * Math.sin(b * Math.PI / 8 + (i % 2 ? 1.6 : 0)), 0); }); }
  }
}
const LOUD = { samul: .63, kpop: 1 }; // 배경 음악과 같은 크기로 들리게 재서 맞춘 값(노래는 웹_음악.py가 파일에서 맞춘다)
