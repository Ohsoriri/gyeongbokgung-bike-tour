// 이벤트 촬영: 광화문 앞 공연을 여러 각도로 이어 찍은 뒤, 드론으로 떠올라 경복궁 야경과 명소를 하나씩 천천히 비춘다
import * as THREE from 'three';
import { V3 } from './world.js?v=962b1a6a';
import { PLACE } from './show.js?v=962b1a6a';
import { bar } from './song.js?v=962b1a6a';
import { bar as sbar, LEN as SLEN } from './pungmul.js?v=962b1a6a';
const clamp = THREE.MathUtils.clamp, mix = (a, b, t) => a + (b - a) * t, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, D = Math.PI / 180;
// 무대 둘레를 도는 카메라. a: 정면(남쪽)에서 잰 각도, r: 거리, h: 높이, l: 바라보는 높이, f: 화각
const O = (a, r, h, l, f, e = 0) => u => { const v = e ? u ** e : u, A = mix(a[0], a[1], v) * D, R = mix(r[0], r[1], v); return [Math.sin(A) * R, -Math.cos(A) * R, mix(h[0], h[1], v), 0, 0, mix(l[0], l[1], v), f]; };
// 옆으로 미끄러지는 카메라
const S = (x, y, h, l, f) => u => { const X = mix(x[0], x[1], u); return [X, -y, mix(h[0], h[1], u), X * .55, 0, l, f]; };
const KPOP = [[0, O([-55, -20], [9, 7], [.5, 1.1], [1.0, 1.1], 46)], [2, O([0, 0], [10, 5.2], [2.6, 1.4], [1.1, 1.1], 44)], [4, O([38, 0], [6.5, 6], [1.0, 1.6], [1.1, 1.1], 46)], [6, O([205, 160], [7.4, 7.4], [3.4, 2.7], [.9, .9], 54)], [8, S([-5, 5], 5.4, [1.3, 1.3], 1.15, 44)], [10, O([50, 15], [7, 5.6], [1.2, 1.4], [1.1, 1.1], 44)], [12, O([-10, 25], [6.5, 12], [.8, 6.5], [1.1, .6], 48)],
  [14, O([20, -20], [5, 5], [.7, .7], [1.2, 1.2], 48)], [16, O([-62, -28], [6.6, 5.6], [1.5, 1.2], [1.1, 1.1], 44)], [18, O([25, -10], [8, 11], [3.2, 5.0], [1.0, .8], 48)], [20, O([0, 0], [15, 5], [4.6, 1.3], [1.0, 1.1], 48, 2)],
  [22, O([-28, 28], [7.6, 7.6], [.9, 1.3], [1.1, 1.1], 50)], [24, O([70, 20], [6.6, 5.6], [1.6, 1.1], [1.1, 1.1], 46)], [25, O([0, 40], [3.4, 3.4], [8.5, 7.5], [.3, .3], 58)], [26, O([10, -14], [4.6, 5.6], [1.2, 1.0], [1.2, 1.2], 44)], [27, O([-75, -30], [6.6, 6.6], [2.2, 1.0], [1.1, 1.1], 46)], [28, O([-30, 150], [7.4, 7.4], [2.0, 3.2], [1.0, 1.0], 52)],
  [30, O([0, 0], [5, 11], [1.2, 2.0], [1.2, 1.0], 48)], [32, O([30, -30], [9, 9], [5.5, 3.0], [.9, 1.0], 50)], [34, S([5, -5], 5, [.8, 1.0], 1.2, 46)], [36, O([-20, 20], [12, 8], [.5, .9], [1.3, 1.1], 46)], [38, O([-35, -5], [6.6, 5.8], [1.4, 1.5], [1.1, 1.1], 44)], [40, O([25, 0], [5.6, 9], [1.5, 2.6], [1.1, 1.1], 46)]].map(([b, f]) => [b ? bar(b) : 0, f]), KEND = bar(42);
// 자리들을 부드럽게 잇는 카메라. K: [앞 자리에서 걸리는 비율 끝(0~1), 눈 x·y·높이, 볼 곳 x·y·높이]
const PATH = (K, f) => u => { let i = 1; while (i < K.length - 1 && u > K[i][0]) i++; const a = K[i - 1], b = K[i], d = b[0] - a[0], t = clamp((u - a[0]) / d, 0, 1), sl = (n, k) => n && n < K.length - 1 ? (K[n + 1][k] - K[n - 1][k]) / (K[n + 1][0] - K[n - 1][0]) : 0, t2 = t * t, t3 = t2 * t, at = k => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * d * sl(i - 1, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * d * sl(i, k); return [at(1), at(2), at(3), at(4), at(5), at(6), f, 1]; };
// "드론을 띄워라, 지붕을 넘어라, 북악산 아래로 궁궐이 다 보인다": 무대에서 떠올라 광화문 지붕을 넘는다
const AIR = PATH([[0, 1, -10, 1.8, 0, 0, 1.5], [.25, 3, -15, 15, 0, 4, 2], [.5, 4, -2, 33, 2, 60, 16], [1, 6, 44, 44, 5, 190, 18]], 52);
const SAM = [[0, O([-40, -10], [12, 10], [.6, 1.4], [1.2, 1.1], 46)], [2, O([60, 25], [9, 8.4], [.8, 1.2], [1.2, 1.1], 46)], [4, O([0, 0], [13, 8], [5, 1.5], [1, 1.2], 46, .8)], [6, O([40, 12], [7.8, 7.2], [1.1, 1.5], [1.2, 1.2], 42)], [8, O([35, -25], [3.5, 3.4], [1.2, 1.4], [1.2, 1.2], 52)], [10, O([0, 30], [3, 6.5], [10, 9], [.2, .2], 58)],
  [12, O([-60, -25], [9, 8], [1.0, 1.6], [1.1, 1.1], 46)], [14, S([-4, 4], 5.4, [1.0, 1.3], 1.2, 46)], [16, O([65, 25], [8.6, 8.2], [.6, 1.0], [1.3, 1.2], 44)], [18, O([0, 0], [7.6, 11], [2.4, 4.2], [1.1, .9], 48)],
  [20, O([-18, 18], [6.4, 6.0], [.9, 1.2], [1.3, 1.3], 50)], [22, O([55, 15], [8.2, 7], [.7, 1.4], [1.3, 1.2], 46)], [24, O([200, 165], [8.4, 8.4], [2.6, 3.2], [.9, .9], 54)], [26, O([-8, 8], [4.2, 3.9], [.8, .9], [1.5, 1.4], 56)], [27, O([-40, -15], [9.5, 8.4], [2.6, 1.6], [1.1, 1.1], 46)],
  [28, O([-20, 0], [5.0, 4.6], [1.3, 1.4], [1.2, 1.2], 46)], [30, O([72, 40], [9, 8.4], [1.0, 1.4], [1.1, 1.1], 44)], [32, O([12, -14], [6, 5.4], [1.2, 1.3], [1.2, 1.2], 46)], [34, O([-75, -38], [8.8, 8], [1.2, 1.8], [1.1, 1.1], 46)], [36, O([-15, 18], [3.4, 3.4], [1.3, 1.3], [1.2, 1.2], 52)], [38, O([45, 5], [9.4, 8.2], [.5, .9], [1.3, 1.2], 46)],
  [40, AIR], [44, O([-10, 12], [3.9, 3.9], [1.0, 1.3], [1.2, 1.2], 56)], [46, O([0, 0], [6.6, 5.4], [1.1, 1.2], [1.2, 1.2], 44)], [47, O([38, 22], [4.6, 4.4], [1.4, 1.3], [1.2, 1.2], 40)], [48, O([-35, -8], [8.4, 7.4], [.6, 1.0], [1.3, 1.3], 46)], [50, O([0, 25], [2.4, 3.4], [9.5, 8.5], [.2, .2], 60)], [51, O([64, 44], [8.6, 7.8], [.8, 1.2], [1.3, 1.2], 44)],
  [52, O([22, -18], [6.6, 6.2], [.8, 1.1], [1.3, 1.3], 50)], [54, O([-60, -25], [8.4, 7.4], [1.0, 1.4], [1.2, 1.2], 46)], [56, O([212, 150], [8.4, 8.4], [2.4, 3.2], [.9, .9], 54)], [58, O([0, 0], [10, 7], [3, .8], [1.1, 1.4], 48)], [59, O([-34, -18], [8.6, 7.8], [1.2, 1.4], [1.2, 1.2], 46)],
  [60, O([-12, -2], [6.4, 5.4], [1.0, 1.2], [1.2, 1.2], 42)], [61, O([36, 20], [8, 7.2], [.7, .9], [1.3, 1.3], 46)], [62, O([10, 0], [6.2, 5.2], [1.4, 1.2], [1.2, 1.2], 42)], [63, O([-64, -46], [8.8, 8.2], [1.4, 1.4], [1.1, 1.1], 46)], [64, O([-30, 25], [3.4, 3.4], [1.2, 1.3], [1.2, 1.2], 54)], [66, O([60, 5], [9, 8.4], [.6, 1.2], [1.3, 1.2], 46)], [68, O([0, 50], [3, 5], [9.5, 8.5], [.2, .2], 58)], [69.5, O([-70, -22], [8.8, 8.4], [1.2, 1.6], [1.1, 1.1], 46)], [71.2, O([0, 0], [8.4, 11], [1.1, 2.6], [1.3, 1.1], 46, .6)]].map(([b, f]) => [b ? sbar(b) : 0, f]), SEND = SLEN - .1;
// 비행: [명소, 앞 자리에서 오는 데 걸리는 초, 눈 x·y·높이, 볼 곳 x·y·높이]
const [X0, Y0] = [PLACE.x, PLACE.y];
const FLY = [['street', 7.5, -6, -455, 44, -6, -330, 10], ['gwanghwamun', 7.5, -36, -368, 25, -6, -316, 11], ['heungnyemun', 9, 24, -238, 22, -2, -183, 8], ['yeongjegyo', 7.5, 20, -167, 14, -1, -143, 1], ['geunjeongmun', 6, -18, -139, 15, -1, -97, 7], ['geunjeongjeon', 8, -36, -84, 22, -1, -8, 13], ['throne', 7.5, -1, -58, 8.5, -1, -8, 8],
  ['corridor', 7, 22, -64, 11, 54, -38, 4], ['donggung', 8.5, 58, 4, 25, 90, 50, 3], ['sajeongjeon', 8, 26, 16, 23, -1, 54, 6], ['gangnyeongjeon', 7, -24, 68, 22, -1, 104, 6], ['gyotaejeon', 7, 24, 116, 23, -5, 160, 4], ['jagyeongjeon', 7.5, 62, 148, 22, 92, 191, 4], ['gyeonghoeru', 11, -44, 82, 18, -95, 122, 8], ['sujeongjeon', 9, -62, 0, 20, -94, 38, 6],
  ['gwannae', 7.5, -106, -30, 25, -150, 12, 0], [null, 11, -196, 190, 52, -215, 420, 6], ['taewonjeon', 11, -232, 380, 34, -266, 436, 5], ['sinmumun', 10, -180, 498, 26, -149, 544, 8], ['jibokjae', 8, -78, 494, 21, -103, 534, 8], ['geoncheonggung', 8, -36, 448, 25, -4, 494, 5], ['hyangwonjeong', 8.5, -44, 386, 12, -10, 420, 5], [null, 7.5, -84, 470, 56, -6, 372, 3], [null, 9, -10, 566, 116, -2, 80, 0], [null, 12, -4, 480, 126, -2, -90, 0]];
export class Cine {
  constructor(world, show, drone) { this.w = world; this.show = show; this.dr = drone; this.on = false; this.x = this.y = this.a = this.v = 0; this.z = 2; this.spot = null; }
  get flying() { return this.on && this.t >= this.cut; }
  begin(id, done) {
    this.id = id; this.t = 0; this.done = done; this.shots = id === 'kpop' ? KPOP : SAM; this.cut = id === 'kpop' ? KEND : SEND; this.dir = null; this.fov = 46; this.spot = null;
    const [ex, ey, ez, lx, ly, lz] = this.shots[this.shots.length - 1][1](1); let t = 0; const N = this.N = [{ t: 0, e: [X0 + ex, Y0 + ey, ez], l: [X0 + lx, Y0 + ly, lz] }]; for (const [n, d, a, b, c, p, q, r] of FLY) N.push({ id: n, t: t += d, e: [a, b, c], l: [p, q, r] }); this.end = t;
    // 자리마다 느려졌다가 다시 흐르도록 속도를 정한다
    N.forEach((n, i) => { const p = N[i - 1], q = N[i + 1]; n.v = p && q ? n.e.map((_, k) => (q.e[k] - p.e[k]) / (q.t - p.t) * .5) : [0, 0, 0]; });
    // 지붕과 나무 위로 지나도록 높이 길을 미리 다듬는다: 앞뒤 2초 안에서 가장 높은 곳을 넘고, 부드럽게 오르내린다
    const H = this.H = [], dt = this.hd = .2, n = Math.ceil(t / dt) + 1, need = []; for (let i = 0; i < n; i++) { const [x, y, z] = this.at(i * dt); H.push(z); need.push(this.dr.roof(x, y) + 3.2); } const g = n => need[clamp(n, 0, need.length - 1)], up = H.map((z, i) => { let m = z; for (let k = -10; k <= 10; k++) m = Math.max(m, i < 12 ? z : g(i + k)); return m - z; }); let q = up; for (let r = 0; r < 3; r++) q = q.map((_, i) => { let s = 0, c = 0; for (let k = -7; k <= 7; k++) { s += q[clamp(i + k, 0, n - 1)]; c++; } return s / c; }); for (let i = 0; i < n; i++) H[i] += q[i];
    this.on = true; this.pose(0); // 화면 크기가 바뀌어도 화각은 update가 다시 맞춘다
  }
  seg(t) { const N = this.N; let i = 1; while (i < N.length - 1 && t > N[i].t) i++; return [N[i - 1], N[i], clamp((t - N[i - 1].t) / (N[i].t - N[i - 1].t), 0, 1)]; }
  at(t) { const [a, b, u] = this.seg(t), d = b.t - a.t, u2 = u * u, u3 = u2 * u; return a.e.map((_, k) => (2 * u3 - 3 * u2 + 1) * a.e[k] + (u3 - 2 * u2 + u) * d * a.v[k] + (3 * u2 - 2 * u3) * b.e[k] + (u3 - u2) * d * b.v[k]); }
  update(dt, cam, T) {
    // 노래가 나오는 동안은 노래 위치를, 그 뒤는 제 시계를 따른다
    const k = this.show; if (!k.done && k.ev) { const e = k.kt - this.t; this.t = Math.abs(e) > .3 ? k.kt : this.t + dt + e * Math.min(1, dt * 3); } else this.t += dt;
    this.pose(dt); const c = cam, p = c.aspect < 1, tn = Math.tan(this.fov * D / 2) * (p ? Math.min(1.12, 1 / c.aspect ** .5) : 1), fov = 2 * Math.atan(tn) / D; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
    c.position.copy(V3(this.x + Math.sin(T * .7) * .02, this.y, this.z + Math.sin(T * 1.1) * .02)); c.up.set(0, 1, 0); c.lookAt(c.position.clone().add(V3(...this.dir)));
    if (this.t > this.cut + this.end) this.done?.();
  }
  pose(dt) {
    const t = this.t; let e, l;
    if (t < this.cut) { let i = 0; while (i < this.shots.length - 1 && t >= this.shots[i + 1][0]) i++; const a = this.shots[i][0], b = this.shots[i + 1]?.[0] ?? this.cut, q = this.shots[i][1]((t - a) / (b - a)), far = innerWidth < innerHeight && !q[7] && Math.hypot(q[0], q[1]) > 4.2 && q[1] < 0 ? 1.1 : 1; const g = this.w.ht(X0, Y0) ?? 0; e = [X0 + q[0] * far, Y0 + q[1] * far, g + q[2]]; l = [X0 + q[3], Y0 + q[4], g + q[5]]; this.fov = q[6]; this.dir = null; this.spot = null; }
    else { const f = Math.min(this.end, t - this.cut), [a, b, u] = this.seg(f), i = Math.min(this.H.length - 2, Math.floor(f / this.hd)), w = f / this.hd - i, s = ss((u - .06) / .88); e = this.at(f); e[2] = mix(this.H[i], this.H[i + 1], Math.min(1, w)); l = a.l.map((v, k) => mix(v, b.l[k], s)); this.fov = mix(46, 52, ss(f / 4)); const n = this.N.find(n => n.id && f > n.t - 2.6 && f < n.t + 2.4); this.spot = n?.id ?? null; }
    [this.x, this.y, this.z] = e; const d = l.map((v, k) => v - e[k]), m = Math.hypot(...d), v = d.map(c => c / m);
    if (!this.dir || !dt) this.dir = v; else { const r = 1 - Math.exp(-dt * 1.7); this.dir = this.dir.map((c, k) => c + (v[k] - c) * r); const q = Math.hypot(...this.dir); this.dir = this.dir.map(c => c / q); } this.a = Math.atan2(this.dir[1], this.dir[0]);
  }
}
