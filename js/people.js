// 궁궐 사람들: 시대와 시간에 따라 나타나는 인물과 행사
import * as THREE from 'three';
import { Crowd, PROP } from './figure.js?v=962b1a6a';
import { NIGHT, PLACE } from './show.js?v=962b1a6a';

const PI = Math.PI, N = PI / 2, S = -PI / 2, E = 0, W = PI, TAU = PI * 2, C0 = -1; // 바라보는 방향, 궁궐 중심축
const hex = h => new THREE.Color().setHex(h), pick = (r, A) => A[r() * A.length | 0], ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const seed = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- 색
const RED = 0xa8322a, BLUE = 0x2d4a86, GREEN = 0x3f6f4c, NAVY = 0x24346b, YELLOW = 0xd9a43a, OK = 0xa9cfc4, WHITE = 0xe9e5da, FLAG = [0x2f55a8, 0xb23428, 0xe0b23a, 0xe6e1d2, 0x2e3036];
const JEOGORI = [0xf0e6da, 0xe9b7bd, 0xcfe0ea, 0xf1d98a, 0xd7c4e6, 0xbfe0cc, 0xf3f0ea], CHIMA = [0xb4304a, 0x2f4d8c, 0x7a4a94, 0xd77a8c, 0x2f7a6c, 0xe6b8c4, 0x5a77b8, 0x9c2f35], DOPO = [0xe9e5da, 0xcfdcdc, 0xb9cbd6, 0xdcd3bd, 0xe3dfe2, 0xaebfae], COAT = [0x2d3036, 0x5a4a3c, 0x8a7a64, 0x3c4a5e, 0x7c2f2f, 0xb8a98c, 0x44584a, 0xd8d3c8, 0x9aa3ac, 0xc7793f], PANTS = [0x23262c, 0x39465a, 0x4d4a45, 0x6d7a8c, 0x2c2a2a, 0x8d8577];

// ---- 자세
const POSE = {
  idle: p => { p.aL = p.aR = .06; p.eL = p.eR = .22; p.rL = p.rR = .06; }, fold: p => { p.aL = p.aR = .34; p.eL = p.eR = 1.18; p.rL = p.rR = -.86; }, pole: p => { p.aL = .04; p.eL = .16; p.rL = .08; p.aR = .30; p.eR = 1.28; p.rR = .10; }, tray: p => { p.aL = p.aR = .22; p.eL = p.eR = 1.32; p.rL = p.rR = -.02; }, lamp: p => { p.aL = .04; p.eL = .2; p.rL = .06; p.aR = .42; p.eR = .92; p.rR = .02; },
  phone: p => { p.aL = p.aR = .78; p.eL = p.eR = 1.18; p.rL = p.rR = -.34; p.hp = .02; }, vee: p => { p.aL = .06; p.eL = .22; p.rL = .06; p.aR = .62; p.eR = 2.15; p.rR = .52; }, wave: p => { p.aL = .06; p.eL = .22; p.rL = .06; p.aR = 2.55; p.eR = .35; p.rR = .30; }, horn: p => { p.aL = 1.22; p.eL = .95; p.rL = -.55; p.aR = 1.02; p.eR = 1.25; p.rR = -.62; }, drum: p => { p.aL = p.aR = .25; p.eL = p.eR = 1.0; p.rL = p.rR = .22; }, guide: p => { p.aL = .3; p.eL = 1.1; p.rL = -.3; p.aR = 2.3; p.eR = .5; p.rR = .05; }, lap: p => { p.aL = p.aR = .42; p.eL = p.eR = .95; p.rL = p.rR = -.25; }, jige: p => { p.aL = .5; p.eL = 1.9; p.rL = .10; p.aR = .30; p.eR = 1.1; p.rR = .10; },
};
const SWING = new Set(['idle']);

// ---- 행사 설명(자막만, 음성 없음)
export const EVENTS = [
  { id: 'e_guardP', era: 'past', h: [8, 17.5], go: 10, x: C0, y: -245, r: 26, a: N, ko: '수문군 교대', en: 'Changing of the Gate Guard', tko: ['궁궐 문을 지키는 군사를 수문군, 그 책임자를 수문장이라고 합니다.', '문을 여닫고 드나드는 사람을 살피는 일이 이들의 몫이었습니다. 북소리에 맞춰 새 근무조가 들어옵니다.'], ten: ['The soldiers who guarded the palace gates were called sumungun, and their officer was the sumunjang.', 'They opened and closed the gates and checked everyone who passed. A new watch marches in to the sound of the drum.'] },
  { id: 'e_guardM', era: 'modern', h: [9.6, 15.8], show: '10:00 · 14:00', go: 10, x: C0, y: -245, r: 26, a: N, ko: '수문장 교대의식', en: 'Royal Guard Changing Ceremony', tko: ['수문장 교대의식을 본뜬 장면입니다. 수문군이 근무를 넘겨주고 넘겨받는 절차를 되살린 행사입니다.', '실제 경복궁에서도 흥례문 앞 광장에서 오전 10시와 오후 2시에 열립니다. 화요일은 쉬며, 시간은 바뀔 수 있습니다.'], ten: ['This scene is modelled on the Royal Guard Changing Ceremony, a re-enactment of one watch handing over to the next.', 'At the real palace it is held in front of Heungnyemun at 10 a.m. and 2 p.m. There is none on Tuesdays, and times may change.'] },
  { id: 'e_court', era: 'past', h: [6, 11.6], go: 9, x: C0, y: -60, r: 22, a: N, ko: '근정전 조회', en: 'Royal Audience at Geunjeongjeon', tko: ['신하들이 임금께 예를 올리는 조회입니다. 문관은 동쪽, 무관은 서쪽에 섰습니다.', '마당의 품계석에는 벼슬의 등급이 새겨져 있어, 저마다 자기 품계에 맞는 자리를 찾아 섰습니다.', '서울의 관리가 함께 모이는 조참은 대략 닷새나 열흘에 한 번 열렸습니다.'], ten: ['Officials pay their respects to the king. Civil officials stood on the east side and military officials on the west.', 'The stone markers in the courtyard are carved with ranks, so each man knew exactly where to stand.', 'The larger assembly for officials across the capital was held roughly every five or ten days.'] },
  { id: 'e_ladies', era: 'past', h: [6, 19], go: 11, x: 6, y: 113, r: 12, a: W, ko: '궁녀들의 하루', en: 'Ladies of the Court', tko: ['궁녀들이 줄지어 음식을 나르고 있습니다. 나인은 남색 치마에 옥색 저고리를 입었습니다.', '초록 웃옷을 입고 앞장선 사람이 상궁입니다. 어려서 궁에 들어와 오랜 세월을 보낸 뒤에야 오를 수 있는 자리였습니다.'], ten: ['Court ladies carry dishes in a line. They wore navy skirts with pale jade jackets.', 'The woman in green at the front is a sanggung, a senior court lady. It took many years of service to reach that rank.'] },
  { id: 'e_street', era: 'past', h: [6, 19.5], go: 12, x: -6, y: -386, r: 13, a: N, ko: '육조거리 사람들', en: 'People of Six Ministries Street', tko: ['광화문 앞 육조거리에는 여러 관청이 늘어서 있었습니다.', '갓을 쓴 선비와 관원, 지게에 짐을 진 짐꾼이 오갑니다.'], ten: ['Government offices lined the street in front of Gwanghwamun.', 'Scholars in horsehair hats, officials and porters with A-frame carriers pass by.'] },
  { id: 'e_patrol', era: 'past', h: [19.5, 5], go: 22, lead: 'patrol', r: 11, ko: '순라군의 밤', en: 'The Night Watch', tko: ['순라군이 등불을 들고 밤길을 돌고 있습니다.', '조선 시대에는 밤 열 시 무렵 종을 스물여덟 번 치면 통행이 막히고, 새벽 네 시 무렵 서른세 번 치면 풀렸습니다.'], ten: ['The night watch makes its rounds by lantern light.', 'In Joseon times, a bell rang twenty-eight times around ten at night to begin the curfew, and thirty-three times around four in the morning to end it.'] },
  { id: 'e_star', era: 'modern', h: [18.4, 22.5], go: 20, lead: 'star', r: 13, ko: '청사초롱 야행', en: 'Lantern Walk by Night', tko: ['청사초롱을 든 사람들이 밤의 궁궐을 걷고 있습니다. 경복궁 별빛야행을 본뜬 장면입니다.', '실제 행사는 정해진 기간에 예약한 사람들이 해설과 함께 궁궐 북쪽을 둘러봅니다.'], ten: ['Visitors walk through the palace at night with red and blue lanterns, in a scene modelled on the Starlight Tour.', 'The real event runs in set seasons, with booked guests exploring the northern palace alongside a guide.'] },
  { id: 'e_samul', stage: true, era: 'past', h: NIGHT, go: 21, x: PLACE.x, y: PLACE.y, r: 18, a: N, ko: '광화문 앞 사물놀이', en: 'Samulnori at Gwanghwamun', tko: ['꽹과리, 징, 장구, 북이 어우러지고, 소고잡이들이 상모의 긴 띠를 돌리며 둘레를 돕니다.', '이 시대에는 풍물이나 농악이라 불렀습니다. 네 악기를 가려 뽑은 사물놀이라는 이름은 1978년에 생겼습니다.', '궁궐 앞의 밤 공연은 상상하여 꾸민 장면입니다.'], ten: ['A small gong, a large gong, an hourglass drum and a barrel drum play together while dancers circle, spinning long ribbons from their hats.', 'In this era the music was called pungmul or nongak. The name samulnori, for the four instruments alone, dates from 1978.', 'A night performance in front of the palace is an imagined scene.'] },
  { id: 'e_kpop', stage: true, era: 'modern', h: NIGHT, go: 21, x: PLACE.x, y: PLACE.y, r: 18, a: N, ko: '광화문 앞 K팝 무대', en: 'K-pop Stage at Gwanghwamun', tko: ['저고리 깃과 고름을 살린 무대 옷을 입은 댄서 일곱 명이 광화문 앞에서 춤을 춥니다.', '두 팔을 들어 내리는 동작은 궁궐 처마의 곡선을 본떴습니다. 이 투어를 위해 상상하여 꾸민 무대입니다.'], ten: ['Seven dancers perform in front of Gwanghwamun, in stage outfits that keep the collar and ribbon of the hanbok jacket.', 'The raised arms trace the curve of the palace eaves. This stage was imagined for the tour.'] },
];
const within = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;
export const isOn = (e, w) => e.era === w.era && within(w.h, e.h) && !(e.id === 'e_guardM' && w.h > 11.7 && w.h < 13.7);

// ---- 길: 꺾은선 위의 위치와 방향
class Route {
  constructor(p, loop) { this.p = p; this.loop = loop; const n = p.length / 2, l = this.l = new Float32Array(n); for (let i = 1; i < n; i++) l[i] = l[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); this.L = l[n - 1]; }
  at(s, o) { const { p, l } = this; let a = 0, b = l.length - 1; while (b - a > 1) { const m = a + b >> 1; l[m] <= s ? a = m : b = m; } const d = l[b] - l[a] || 1, t = Math.min(1, Math.max(0, (s - l[a]) / d)), dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1]; o.x = p[a * 2] + dx * t; o.y = p[a * 2 + 1] + dy * t; o.a = Math.atan2(dy, dx); return o; }
}
const ring = (cx, cy, w, h, r) => { const p = [], q = [[cx + w / 2 - r, cy + h / 2 - r, N], [cx + w / 2 - r, cy - h / 2 + r, 0], [cx - w / 2 + r, cy - h / 2 + r, S], [cx - w / 2 + r, cy + h / 2 - r, W]]; for (const [x, y, a] of q) for (let k = 0; k <= 8; k++) { const g = a - k / 8 * N; p.push(x + Math.cos(g) * r, y + Math.sin(g) * r); } const x0 = cx + 8; return [x0, cy + h / 2, ...p, x0, cy + h / 2]; };

export class People {
  constructor(world, dens, show) { this.show = show; this.w = world; this.dens = dens; this.G = []; this.far = 30; this.max = 175; this.R = seed(1395); this.crowd = new Crowd(world.root, world.q.shadow > 0); this.t = 0; this.lead = {}; this.o = {}; this.count = 0; }
  // 사람 하나
  man(g, k, o = {}) { const p = { k, x: 0, y: 0, z: 0, a: 0, c1: hex(WHITE), c2: hex(WHITE), prop: 0, v: 0, s: .95 + this.R() * .08, amp: 0, ph: this.R() * TAU, sit: 0, bend: 0, aL: 0, eL: 0, aR: 0, eR: 0, rL: 0, rR: 0, hy: 0, hp: 0, fade: 0, glow: 0, ox: 0, oy: 0, r: this.R() * 100, pose: 'idle', shy: 1, init: false, ...o }; if (typeof o.c1 === 'number') p.c1 = hex(o.c1); if (typeof o.c2 === 'number') p.c2 = hex(o.c2); if (typeof o.prop === 'string') p.prop = PROP[o.prop] ?? 0; POSE[p.pose](p); p.b = [p.aL, p.eL, p.aR, p.eR, p.rL, p.rR]; g.P.push(p); return p; }
  group(era, h, up, x = 0, y = 0, R = 60) { const g = { era, h, up, P: [], x, y, R, f: 0 }; this.G.push(g); return g; }
  spot(era, x, y, r = .3) { const e = this.w.era; this.w.era = era; const q = this.w.nearest(x, y, r); this.w.era = e; return q; }
  stand(g, k, x, y, a, o) { const e = g.era === 'both' ? 'modern' : g.era, [X, Y, Z] = this.spot(e, x, y), p = this.man(g, k, o); p.x = X; p.y = Y; p.z = Z; p.a = p.a0 = a; p.init = true; g.x ||= X; g.y ||= Y; return p; }
  // 길을 오가는 사람: 가다 서다를 되풀이한다
  walk(g, k, route, s0, v, lat, o = {}, rest = 0) { const p = this.man(g, k, o); p.rt = route; p.s0 = s0; p.v1 = v; p.lat = lat; p.rest = rest; return p; }
  walker(p, t, dt) {
    const T = p.rest ? 16 + p.r % 9 : 0; let u = t, stop = 0; if (T) { const q = (t + p.r * 3) / (T + p.rest), f = Math.floor(q), z = (q - f) * (T + p.rest); u = f * T + Math.min(z, T); stop = z > T ? 1 : ss(T, T - .6, z) < 1 ? 1 - ss(T, T - .6, z) : 1 - ss(0, .6, z); }
    const r = p.rt; let s = p.s0 + u * p.v1, back = false; if (r.loop) { s = ((s % r.L) + r.L) % r.L; } else { s = ((s % (2 * r.L)) + 2 * r.L) % (2 * r.L); if (s > r.L) { s = 2 * r.L - s; back = true; } } const o = r.at(s, this.o), a = back ? o.a + PI : o.a; this.to(p, o.x - Math.sin(a) * p.lat, o.y + Math.cos(a) * p.lat, a + (stop > .5 ? Math.sin(p.r * 7 + Math.floor(t / 7)) * .9 : 0), dt); this.gait(p, p.v1 * (1 - stop), dt); if (stop > .5) p.hy = Math.sin(t * .5 + p.r) * .5;
  }
  to(p, x, y, a, dt) { const h = this.w.ht(x + p.ox, y + p.oy); if (!p.init || Math.hypot(x - p.x, y - p.y) > 3) { p.a = a; p.z = h ?? p.z; p.init = true; } p.x = x; p.y = y; p.a += wrap(a - p.a) * Math.min(1, dt * 5); if (h !== null) p.z += (h - p.z) * Math.min(1, dt * 11); }
  gait(p, v, dt) { const A = Math.min(.50, v * .36); p.amp += (A - p.amp) * Math.min(1, dt * 7); p.ph += dt * PI * v / (.30 + .42 * Math.min(1.2, v)) / p.s; if (SWING.has(p.pose)) { const q = Math.sin(p.ph) * p.amp; p.aL = p.b[0] - q * .85; p.aR = p.b[2] + q * .85; p.eL = p.eR = p.b[1] + p.amp * .5; } else if (p.pose === 'pole' || p.pose === 'lamp') { p.aL = p.b[0] - Math.sin(p.ph) * p.amp * .8; } p.hy *= 1 - Math.min(1, dt * 3); }
  breathe(p, t) { const q = Math.sin(t * 1.5 + p.r) * .012; p.aL = p.b[0] + q; p.aR = p.b[2] + q; p.hy = p.look ? Math.sin(t * .23 + p.r * 5) * .45 * p.look : 0; }

  load(routes) {
    const rt = {}; for (const e of ['past', 'modern']) { rt[e] = {}; for (const [n, { loop, p }] of Object.entries(routes[e])) rt[e][n] = new Route(p, !!loop); } this.rt = rt; const R = this.R, D = this.dens, n = k => Math.max(1, Math.round(k * D));
    this.guards(); this.ceremony(); this.court(); this.ladies(n); this.patrol(); this.townPast(n); this.visitors(n); this.star(n); this.townNow(n); this.show?.cast(this);
    const cnt = {}; for (const g of this.G) for (const p of g.P) cnt[p.k] = (cnt[p.k] || 0) + 1; for (const [k, c] of Object.entries(cnt)) this.crowd.room(k, c); this.crowd.build(); this.total = Object.values(cnt).reduce((a, b) => a + b, 0);
  }
  // 1. 문을 지키는 수문군
  guards() {
    const st = (p, t) => { this.breathe(p, t); }, mk = (era, h, L) => { for (const [x, y, a, prop, cap] of L) { const g = this.group(era, h, (g, t) => { for (const p of g.P) st(p, t); }, x, y, 3); this.stand(g, 'guard', x, y, a, cap ? { c1: NAVY, pose: 'fold', look: .5, s: 1.02 } : { c1: RED, prop, pose: 'pole', look: .3 }); } };
    const G = [[-9.4, -309.5, S, 'spear'], [-2.2, -309.5, S, 'spear'], [-18, -310, S, 'blade'], [6.4, -310, S, 'blade'], [-8, -311.5, S, '', 1], [-9.4, -286, N, 'spear'], [-2.2, -286, N, 'spear']]; mk('both', [6, 19], G); mk('past', [19, 6], G.slice(0, 4));
    mk('past', [0, 24], [[-9.5, -191.5, S, 'spear'], [7.5, -191.5, S, 'spear'], [-7.5, -118, S, 'blade'], [5.5, -118, S, 'blade'], [-147, 510, S, 'spear'], [-142, 510, S, 'spear'], [-6, 27, S, 'spear'], [4, 27, S, 'spear']]);
  }
  // 2. 교대의식: 두 부대가 같은 고리를 번갈아 돈다
  ceremony() {
    const P = new Route(ring(C0, -224, 46, 24, 4), true), v = 1.05, LEN = 16.5, Tw = P.L / v, Td = (P.L - 2 * LEN - 6) / v, T = Tw + Td;
    const cols = [['captain'], ['flag', 0], ['flag', 1], ['horn'], ['drum'], ['drum'], ['flag', 2], ['spear'], ['spear'], ['blade'], ['flag', 3], ['spear']], beat = .30 + .42 * v;
    for (const [era, h] of [['past', [8, 17.5]], ['modern', [9.6, 11.7]], ['modern', [13.7, 15.8]]]) {
      const g = this.group(era, h, (g, t, dt) => {
        for (const p of g.P) {
          const q = (((t + p.B * T / 2) % T) + T) % T, walk = q < Tw, S0 = walk ? q * v : 0; let s = S0 - p.off; const o = P.at(((s % P.L) + P.L) % P.L, this.o), lat = p.lat, x = o.x - Math.sin(o.a) * lat, y = o.y + Math.cos(o.a) * lat; const d = q - Tw, face = walk ? 0 : ss(.4, 1.6, d) * (1 - ss(Td - 1.6, Td - .3, d)); this.to(p, x, y, face > .02 ? o.a + wrap(S - o.a) * face : o.a, dt); this.gait(p, walk ? v : 0, dt); if (walk) p.ph = q * PI / beat;
          p.bend = 0; if (!walk) { const k = d % 24, up = ss(5, 6, k) * (1 - ss(9, 10, k)); if (p.cap) p.bend = .5 * ss(12, 13, k) * (1 - ss(15, 16, k)); else if (p.prop === PROP.spear || p.prop === PROP.blade) { p.aR = p.b[2] + up * .55; p.eR = p.b[3] - up * .25; } }
          if (p.prop === PROP.drum) { const b = q * PI / beat, play = walk || d < 3; for (const [A, e, f] of [['aL', 'eL', 0], ['aR', 'eR', PI]]) { const z = play ? Math.max(0, Math.sin(b + f)) : 0; p[A] = .18 + z * .45; p[e] = 1.0 + z * .45; } }
        }
        const q = ((t % (T / 2)) + T / 2) % (T / 2), b = Math.floor(q / beat); if (g.beat !== b) { g.beat = b; if (q < Tw) this.snd?.(b % 8 === 7 ? 'rest' : b % 4 === 0 ? 'boom' : 'tok', C0, -224); if (b === 0) this.snd?.('horn', C0, -224); }
      }, C0, -224, 32);
      for (const B of [0, 1]) cols.forEach(([k, f], i) => { for (const s of k === 'captain' ? [0] : [-.85, .85]) { const o = { B, off: i * 1.5, lat: s, shy: .6, s: .99 + this.R() * .03 }; if (k === 'captain') this.man(g, 'guard', { ...o, c1: NAVY, pose: 'idle', cap: true, s: 1.03 }); else this.man(g, 'guard', { ...o, c1: k === 'horn' || k === 'drum' ? YELLOW : B ? BLUE : RED, c2: FLAG[((f || 0) * 2 + (s > 0)) % 5], prop: k, pose: k === 'horn' || k === 'drum' ? k : 'pole' }); } });
      if (era === 'modern') { const a = this.group(era, h, (g, t) => { for (const p of g.P) this.breathe(p, t); }, C0, -246, 30); for (let i = 0; i < Math.round(30 * this.dens); i++) this.visitor(a, -25 + this.R() * 48, -242 - this.R() * this.R() * 9, N + (this.R() - .5) * .5, this.R() < .55 ? 'phone' : 'idle'); }
    }
  }
  // 3. 근정전 조회
  court() {
    const T = 34, g = this.group('past', [6, 11.6], (g, t) => { const k = t % T; for (const p of g.P) { if (p.sit) continue; if (p.off) { let b = 0; for (let i = 0; i < 4; i++) { const z = k - 8 - i * 4.4 - p.row * .035; b = Math.max(b, ss(0, 1.3, z) * (1 - ss(2.1, 3.4, z))); } p.bend = b * .95; p.hp = .12 + b * .25; } else this.breathe(p, t); } const c = Math.floor((k - 8) / 4.4); if (c !== g.c) { g.c = c; if (c >= 0 && c < 4) this.snd?.('bak', C0, -30); } }, C0, -62, 45);
    for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const y = -48.5 - k * 3.05 - (k > 2 ? 1.2 : 0) - .9, c = k < 5 ? RED : k < 9 ? BLUE : GREEN; for (let j = 0; j < 3; j++) this.stand(g, 'official', C0 + s * (8.7 + j * 1.5), y + (this.R() - .5) * .16, N, { c1: c, c2: s > 0 ? 0x3e5f9a : 0x7a3a34, prop: 'hol', pose: 'fold', v: 1, off: 1, row: k, shy: .7 }); }
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) this.stand(g, 'guard', C0 + s * 19, -50 - k * 6, s > 0 ? W : E, { c1: k % 2 ? YELLOW : RED, c2: FLAG[(k + (s > 0 ? 0 : 3)) % 5], prop: 'flag', pose: 'pole' });
    for (const s of [-1, 1]) { this.stand(g, 'guard', C0 + s * 5.2, -34, S, { c1: RED, prop: 'sunshade', pose: 'pole' }); this.stand(g, 'guard', C0 + s * 9, -34, S, { c1: NAVY, prop: 'blade', pose: 'pole' }); this.stand(g, 'official', C0 + s * 3.4, -8.3, S, { c1: GREEN, c2: GREEN, pose: 'fold', v: 1 }); this.stand(g, 'woman', C0 + s * 5.0, -7.4, S, { c1: OK, c2: NAVY, pose: 'fold', v: 1 }); }
    this.king = this.man(g, 'official', { c1: 0xb3241f, c2: 0xd2a63c, pose: 'lap', v: 2, sit: 1, x: C0, y: -4.35, z: 4.55, a: S, init: true, shy: 0, s: 1 }); 
  }
  // 4. 궁녀와 상궁, 내관
  ladies(n) {
    const rt = this.rt.past, H = [6, 19], line = (r, s0, k, tray, v = .82) => { const g = this.group('past', H, (g, t, dt) => { for (const p of g.P) this.walker(p, t, dt); }, 0, 0, 9e9); for (let i = 0; i < k; i++) this.walk(g, 'woman', rt[r], s0 - i * 1.35, v, 0, i ? { c1: OK, c2: NAVY, v: 1, prop: tray ? 'tray' : '', pose: tray ? 'tray' : 'fold', hp: .16 } : { c1: 0x3f7d55, c2: NAVY, v: 3, pose: 'fold', s: 1 }); return g; };
    line('교태2', 20, 5, true); line('교태1', 60, 4, false); line('소주방', 10, 5, true); line('자경', 70, 4, false); line('궁녀긴길', 120, 4, true); line('향원', 40, 3, false); line('동궁길', 20, 3, true); line('회랑동', 30, 3, false);
    const st = this.group('past', [5, 21], (g, t) => { for (const p of g.P) this.breathe(p, t); }, 20, 130, 70); for (const [x, y, a] of [[-5, 113, S], [3, 113, S], [-4, 75.5, S], [2, 75.5, S], [84, 160, S], [95, 160, S]]) this.stand(st, 'woman', x, y, a, { c1: OK, c2: NAVY, v: 1, pose: 'fold', look: .3 });
    const of = this.group('past', [6, 18.5], (g, t, dt) => { for (const p of g.P) this.walker(p, t, dt); }, 0, 0, 9e9); for (const [r, k] of [['수정전앞', 5], ['궐내', 7], ['축1', 4], ['축2', 4], ['회랑서', 3], ['영추', 4], ['태원', 2], ['북길', 3]]) for (let i = 0; i < n(k); i++) this.walk(of, 'official', rt[r], this.R() * 200, .75 + this.R() * .2, (this.R() - .5) * .9, { c1: pick(this.R, [RED, BLUE, BLUE, GREEN, GREEN]), c2: 0x3e5f9a, v: 1, pose: this.R() < .6 ? 'fold' : 'idle' }, 6);
  }
  // 5. 순라군
  patrol() {
    const L = [['순라근정', 0], ['순라북', 60], ['광장길4', 10], ['영추', 40], ['교태1', 90], ['축1', 20]]; this.lead.patrol = []; for (const [r, s0] of L) { const g = this.group('past', [19.5, 5], (g, t, dt) => { for (const p of g.P) { this.walker(p, t, dt); p.hy = Math.sin(t * .4 + p.r) * .4; } }, 0, 0, 9e9); for (let i = 0; i < 4; i++) { const p = this.walk(g, 'guard', this.rt.past[r], s0 - i * 1.5, .85, 0, { c1: i ? RED : NAVY, prop: i === 0 || i === 2 ? 'lamp' : i === 1 ? 'club' : 'spear', pose: i === 0 || i === 2 ? 'lamp' : 'pole', glow: i === 0 || i === 2 ? 1.3 : .7 }); if (!i) this.lead.patrol.push(p); } }
  }
  // 6. 옛 거리
  townPast(n) {
    const g = this.group('past', [5.5, 20], (g, t, dt) => { for (const p of g.P) p.rt ? this.walker(p, t, dt) : this.breathe(p, t); }, 0, -375, 120), R = this.R, one = () => { const q = R(); return q < .40 ? ['scholar', { c1: pick(R, DOPO), c2: pick(R, [0x7a2f2a, 0x2f4d6c, 0x3a3a38]), pose: R() < .5 ? 'fold' : 'idle' }, 1] : q < .62 ? ['folk', { c1: pick(R, [WHITE, 0xd8cfb8, 0xc9bfa6]), c2: WHITE, v: R() < .6 ? 1 : 2, pose: 'idle' }, 1.1] : q < .78 ? ['folk', { c1: pick(R, [WHITE, 0xcabd9f]), c2: WHITE, v: 1, prop: 'jige', pose: 'jige', bend: .22 }, .9] : ['woman', { c1: pick(R, [WHITE, 0xe8dcc0, OK, 0xe3c4b8]), c2: pick(R, [WHITE, 0x44557e, 0x8e8a7e, 0x6d4a52]), v: 1, pose: 'fold' }, .9]; };
    for (const [r, k] of [['광장길1', 9], ['광장길2', 7], ['광장길3', 6], ['광장길4', 10]]) for (let i = 0; i < n(k); i++) { const [kind, o, v] = one(); this.walk(g, kind, this.rt.past[r], R() * 400, v * (.9 + R() * .2), (R() - .5) * 1.0, o, R() < .4 ? 7 : 0); }
    for (const [x, y, k] of [[-21, -372, 4], [9, -388, 4], [-17, -402, 3], [11, -368, 3]]) this.talk(g, x, y, k, () => one().slice(0, 2));
  }
  talk(g, x, y, k, f, r0 = .85) { for (let i = 0; i < k; i++) { const a = i / k * TAU + this.R() * .5, [kind, o] = f(); if (o.prop === 'jige') o.prop = '', o.pose = 'idle', o.bend = 0; this.stand(g, kind, x + Math.cos(a) * r0, y + Math.sin(a) * r0, a + PI, { ...o, look: .7 }); } }
  // 7. 오늘의 관람객
  dress() { const R = this.R, q = R(); if (q < .24) return ['woman', { c1: pick(R, JEOGORI), c2: pick(R, CHIMA), v: R() < .6 ? 2 : 1 }]; if (q < .34) return ['scholar', { c1: pick(R, [0x9db7c8, 0x7a8fb0, 0xd9cfe2, 0x54688c, 0xe9e5da]), c2: pick(R, [0x7a2f2a, 0x2b3550]) }]; const kid = R() < .10; return ['now', { c1: pick(R, COAT), c2: pick(R, PANTS), v: R() < .48 ? 2 : R() < .75 ? 1 : 3, prop: !kid && R() < .35 ? 'pack' : '', ...(kid ? { s: .66 + R() * .12, c1: pick(R, [0xd0553c, 0x3f78b5, 0xe0b23a]) } : {}) }]; }
  visitor(g, x, y, a, pose) { const [k, o] = this.dress(); return this.stand(g, k, x, y, a, { ...o, ...(pose === 'phone' ? { prop: 'phone' } : {}), pose, look: pose === 'idle' ? .8 : .12 }); }
  visitors(n) {
    const R = this.R, rt = this.rt.modern, H = [9, 18.6], up = (g, t, dt) => { for (const p of g.P) p.rt ? this.walker(p, t, dt) : this.breathe(p, t); };
    const go = (h, L) => { for (const [r, k] of L) { const g = this.group('modern', h, up, 0, 0, 9e9); for (let i = 0; i < n(k); i++) { const s = R() * 500, v = .8 + R() * .35, two = R() < .5, rest = R() < .6 ? 9 : 0; for (let j = 0; j < (two ? 2 : 1); j++) { const [kind, o] = this.dress(), p = this.walk(g, kind, rt[r], s, v, two ? (j ? .42 : -.42) : (R() - .5) * .8, { ...o, pose: 'idle' }, rest); if (j) { const q = g.P[g.P.length - 2]; p.r = q.r; } } } } };
    go(H, [['축1', 6], ['축2', 6], ['광장길1', 5], ['광장길2', 4], ['조정1', 6], ['조정2', 5], ['회랑동', 3], ['회랑서', 3], ['경회루못가', 5], ['수정전앞', 3], ['교태2', 3], ['교태1', 4], ['자경', 4], ['소주방', 3], ['동궁길', 3], ['향원', 6], ['건청', 3], ['북길', 3], ['궐내', 3]]); go([18.6, 21.5], [['조정1', 5], ['조정2', 4], ['축1', 4], ['경회루못가', 5], ['교태2', 2]]);
    const at = (h, x, y, a, k, w = 3.5) => { const g = this.group('modern', h, up, x, y, 8); for (let i = 0; i < n(k); i++) this.visitor(g, x + (R() - .5) * w * 2, y + (R() - .5) * w, a + (R() - .5) * .7, R() < .42 ? 'phone' : 'idle'); }, pair = (h, x, y, a) => { const g = this.group('modern', h, up, x, y, 5), c = Math.cos(a), s = Math.sin(a); this.visitor(g, x, y, a + PI, 'phone'); for (const d of [-.45, .45]) { const p = this.visitor(g, x + c * 3.1 - s * d, y + s * 3.1 + c * d, a + PI, R() < .5 ? 'vee' : R() < .4 ? 'wave' : 'idle'); p.look = .1; } };
    const DN = [9, 21.5]; at(DN, -10, -46, N, 5); at(H, 9, -62, N, 5); at(DN, -53.5, 118, W, 6, 5); at(H, -10, 466, S, 5); at(H, -1, 30, N, 4); at(H, -4, 72, N, 3); at(H, 88, 160, N, 4); at(H, -97, 488, N, 3); at(H, -6, -334, N, 6, 5); at(H, -86, 14, N, 3); at(H, 72, 24, N, 3);
    for (const [x, y, a] of [[-12, -72, N], [14, -52, N], [-53, 130, S], [4, -128, N], [-14, -326, N], [22, 462, W], [92, 158, N], [-62, 14, W]]) pair(H, x, y, a); pair([18.6, 21.5], -52.5, 126, S); pair([18.6, 21.5], 8, -58, N);
    // 해설사와 단체 관람
    const g = this.group('modern', H, up, -14, -58, 8); this.stand(g, 'now', -14, -52, S, { c1: 0x2f5f8f, c2: 0x23262c, v: 2, prop: 'guide', pose: 'guide', look: .8 }); for (let i = 0; i < n(12); i++) { const a = -PI * (.12 + .76 * (i % 6) / 5), r = 2.6 + (i / 6 | 0) * 1.1; this.visitor(g, -14 + Math.cos(a) * r, -52 + Math.sin(a) * r, a + PI, R() < .2 ? 'phone' : 'idle').look = .2; }
  }
  // 8. 청사초롱 야행
  star(n) { const r = this.rt.modern['야행'], g = this.group('modern', [18.4, 22.5], (g, t, dt) => { for (const p of g.P) this.walker(p, t, dt); }, 0, 0, 9e9), v = .72; this.lead.star = [this.walk(g, 'woman', r, 260, v, 0, { c1: 0x3f7d55, c2: NAVY, v: 3, prop: 'chosa', pose: 'lamp', glow: 1.3, s: 1 })]; for (let i = 0; i < n(20); i++) { const [k, o] = this.dress(); this.walk(g, k, r, 260 - 2.2 - (i >> 1) * 1.45, v, i % 2 ? .48 : -.48, { ...o, prop: 'chosa', pose: 'lamp', glow: 1.2 }); } }
  // 9. 광화문광장
  townNow(n) { const R = this.R, rt = this.rt.modern; for (const [h, m] of [[[6.5, 20], 1], [[20, 24], .45]]) { const g = this.group('modern', h, (g, t, dt) => { for (const p of g.P) p.rt ? this.walker(p, t, dt) : this.breathe(p, t); }, 0, -375, 120); for (const [r, k] of [['광장길4', 10], ['광장길3', 7]]) for (let i = 0; i < n(k * m); i++) { const [kind, o] = this.dress(); this.walk(g, kind, rt[r], R() * 300, 1 + R() * .3, (R() - .5) * 1.0, { ...o, pose: 'idle' }, R() < .25 ? 8 : 0); } this.talk(g, -20, -396, n(4 * m), () => this.dress()); this.talk(g, 9, -372, n(3 * m), () => this.dress()); } }

  setDens(on) { this.off = !on; }
  event(x, y) { if (this.off) return null; for (const e of EVENTS) { if (e.stage || !isOn(e, this.w)) continue; const q = this.where(e, x, y); if (q && Math.hypot(q.x - x, q.y - y) < e.r) return e; } return null; }
  where(e, x = 0, y = 0) { if (!e.lead) return e; let b = null, d = 1e9; for (const p of this.lead[e.lead]) { const l = Math.hypot(p.x - x, p.y - y); if (l < d) { d = l; b = p; } } return b; }
  // 움직이는 행사로 갈 때는 일행 앞쪽 길 위에 세운다
  goTo(e) { if (!e.lead) return [e.x, e.y - (e.id.startsWith('e_guard') ? 5 : e.id === 'e_court' ? 34 : e.stage ? 13.5 : 0), e.a]; const p = this.lead[e.lead][0]; this.walker(p, this.t, 1); const r = p.rt; let s = p.s0 + this.t * p.v1, dir = 1; if (r.loop) s = ((s % r.L) + r.L) % r.L; else { s = ((s % (2 * r.L)) + 2 * r.L) % (2 * r.L); if (s > r.L) { s = 2 * r.L - s; dir = -1; } } let q = s + dir * 9; q = r.loop ? ((q % r.L) + r.L) % r.L : Math.min(r.L, Math.max(0, q)); if (Math.abs(q - s) < 4) q = s - dir * 12; const o = r.at(Math.min(r.L, Math.max(0, q)), {}); return [o.x - Math.sin(o.a) * 1.6, o.y + Math.cos(o.a) * 1.6, Math.atan2(p.y - o.y, p.x - o.x)]; }

  update(dt, rider, cam) {
    this.t += dt; const t = this.t, w = this.w, K = this.crowd, cx = cam.x, cy = cam.y; K.begin(); this.count = 0; const v = rider ? Math.abs(rider.v) : 0, rc = rider ? Math.cos(rider.a) : 0, rs = rider ? Math.sin(rider.a) : 0;
    if (!this.off) for (const g of this.G) {
      if (g.era !== 'both' && g.era !== w.era) { g.f = 0; continue; } const on = g.on ? g.on() : within(w.h, g.h); g.f = on ? Math.min(1, g.f + dt * 1.6) : Math.max(0, g.f - dt * 1.6); if (g.f <= 0) continue; if (g.R < 1e9 && Math.hypot(g.x - cx, g.y - cy) - g.R > this.max) continue; g.up(g, t, dt);
      for (const p of g.P) {
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d > this.max || (d > 9 && dx * cam.dx + dy * cam.dy < -.15 * d - 4)) continue;
        if (rider && p.shy && d < 40) { const ex = p.x + p.ox - rider.x, ey = p.y + p.oy - rider.y, l = Math.hypot(ex, ey), f = ex * rc + ey * rs, sd = -ex * rs + ey * rc, reach = 1.1 + v * .42, high = rider.air && rider.z - p.z > 1.0; let want = 0; if (!high && (l < .95 || (f > -.4 && f < reach && Math.abs(sd) < 1.0 && v > .4))) want = 1; if (want) { const side = sd >= 0 ? 1 : -1, k = dt * (l < 1.1 ? 5.5 : 2.6) * p.shy, nx = p.ox - rs * side * k, ny = p.oy + rc * side * k; if (w.ht(p.x + nx, p.y + ny) !== null && Math.hypot(nx, ny) < 2.2) { p.ox = nx; p.oy = ny; } p.hy = THREE.MathUtils.clamp(wrap(Math.atan2(-ey, -ex) - p.a), -1, 1); } else if (l > 2.4 && (p.ox || p.oy)) { const k = Math.min(1, dt * .9); p.ox -= p.ox * k; p.oy -= p.oy * k; if (Math.abs(p.ox) + Math.abs(p.oy) < .01) p.ox = p.oy = 0; } else if (l < 6 && !p.bend) p.hy += (THREE.MathUtils.clamp(wrap(Math.atan2(-ey, -ex) - p.a), -.9, .9) - p.hy) * Math.min(1, dt * 2) * (p.shy > .9 ? 1 : .2); }
        p.fade = g.f * (1 - ss(this.max * .86, this.max, d)) * (d < 1.6 ? ss(.65, 1.5, d) : 1); if (p.fade < .02) continue; K.put(p, d > this.far); this.count++;
      }
    }
    K.end();
  }
}
