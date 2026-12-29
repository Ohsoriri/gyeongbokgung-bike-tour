// 드론: 하늘을 날며 내려다보는 모드. 바로 위에서 본 높이 지도를 한 장 만들어 지붕·나무·산을 알아서 넘는다
import * as THREE from 'three';
import { V3 } from './world.js?v=962b1a6a';
const A = { x: -450, y: -600, w: 900, h: 1400, c: 1.5 }, NX = A.w / A.c, NY = Math.ceil(A.h / A.c), TOP = 700, LONG = 720, CEIL = 230, GAP = 2.4;
const clamp = THREE.MathUtils.clamp, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export class Drone {
  constructor(world) { this.w = world; this.on = false; this.x = this.y = this.a = this.v = this.vz = this.tr = this.roll = 0; this.z = 30; this.tilt = .4; this.fly = null; this.m = {}; }
  // 위에서 본 높이. hide에 준 것(탄 사람, 표시 기둥 등)과 하늘, 빛 점은 빼고 잰다
  scan(ren, scene, hide) {
    const e = this.w.era; if (this.m[e]) return; const o = new THREE.OrthographicCamera(-A.w / 2, A.w / 2, A.h / 2, -A.h / 2, 1, 1 + LONG), X = A.x + A.w / 2, Y = A.y + A.h / 2; o.position.copy(V3(X, Y, TOP)); o.up.set(0, 0, -1); o.lookAt(V3(X, Y, 0));
    const mat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'float dq=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(dq)/255.,fract(dq),0.,1.);}'); };
    const off = []; const no = m => { if (m?.visible) { m.visible = false; off.push(m); } }; hide.forEach(no); no(this.w.sky); no(this.w.cars); scene.traverse(m => m.isPoints && no(m)); for (const p of this.w.ponds) p.onBeforeRender = () => { };
    const rt = new THREE.WebGLRenderTarget(NX, NY, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Uint8Array(NX * NY * 4), old = scene.overrideMaterial, au = ren.shadowMap.needsUpdate, cc = ren.getClearColor(new THREE.Color()), ca = ren.getClearAlpha(); this.w.updateLod(X, Y);
    try { scene.overrideMaterial = mat; ren.shadowMap.needsUpdate = false; ren.setRenderTarget(rt); ren.setClearColor(0xffffff, 1); ren.clear(); ren.render(scene, o); ren.readRenderTargetPixels(rt, 0, 0, NX, NY, px); } finally { ren.setRenderTarget(null); ren.setClearColor(cc, ca); scene.overrideMaterial = old; ren.shadowMap.needsUpdate = au; for (const m of off) m.visible = true; rt.dispose(); mat.dispose(); }
    const h = new Float32Array(NX * NY), t = new Float32Array(NX * NY), g = new Float32Array(NX * NY), R = 3; for (let k = 0; k < h.length; k++) h[k] = Math.max(0, TOP - 1 - (px[k * 4] + px[k * 4 + 1] / 255) / 255 * LONG);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let v = 0; for (let d = Math.max(0, i - R); d <= Math.min(NX - 1, i + R); d++) v = Math.max(v, h[j * NX + d]); t[j * NX + i] = v; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let v = 0; for (let d = Math.max(0, j - R); d <= Math.min(NY - 1, j + R); d++) v = Math.max(v, t[d * NX + i]); g[j * NX + i] = v; } this.m[e] = { h, g };
  }
  at(k, x, y) { const M = this.m[this.w.era]; return M ? M[k][clamp(Math.floor((y - A.y) / A.c), 0, NY - 1) * NX + clamp(Math.floor((x - A.x) / A.c), 0, NX - 1)] : 0; }
  roof(x, y) { return this.at('g', x, y); }                                   // 둘레 4.5m 안에서 가장 높은 곳
  to(x, y, z, a, tilt, done) { x = clamp(x, A.x + 10, A.x + A.w - 10); y = clamp(y, A.y + 10, A.y + A.h - 10); const d = Math.hypot(x - this.x, y - this.y, z - this.z); if (!done) z = Math.max(z, this.roof(x, y) + 6); this.v = this.vz = this.tr = 0; this.fly = { p: [this.x, this.y, this.z, this.tilt], a0: this.a, da: turn(this.a, a), q: [x, y, z, tilt], t: 0, n: clamp(1.4 + d / 75, 1.8, 6), up: done ? 0 : Math.min(45, d * .1), done }; }
  start(cam, r) { const d = new THREE.Vector3(); cam.getWorldDirection(d); this.x = cam.position.x; this.y = -cam.position.z; this.z = cam.position.y; this.a = Math.atan2(-d.z, d.x); this.tilt = -Math.asin(clamp(d.y, -1, 1)); this.on = true; this.to(r.x - Math.cos(r.a) * 34, r.y - Math.sin(r.a) * 34, r.z + 44, r.a, .34); }
  // 내릴 곳: 바로 아래에서 가장 가까운, 지붕이 없고 자전거가 설 수 있는 자리
  spot() { const w = this.w; for (let d = 0; d < 90; d += .8) for (let k = 0, n = Math.max(1, Math.ceil(d * 4)); k < n; k++) { const b = k / n * 6.2832, x = this.x + Math.cos(b) * d, y = this.y + Math.sin(b) * d, h = w.ht(x, y); if (h !== null && this.at('h', x, y) < h + 1 && w.fits(x, y, h, .4)) return [x, y, h]; } return null; }
  // 가까이에 내릴 곳이 없으면 세워 둔 자전거(r)로 돌아간다
  land(r, done) { const s = this.spot() || [r.x, r.y, r.z]; this.to(s[0] - Math.cos(this.a) * 5.5, s[1] - Math.sin(this.a) * 5.5, s[2] + 2.7, this.a, .16, () => { this.on = false; done(s[0], s[1], this.a); }); }
  update(dt, inp, cam, t) {
    const { f, t: tn, u, turbo } = inp.air, F = this.fly; if (F && !F.done && (f || tn || u || inp.dx || inp.dy)) this.fly = null;
    if (this.fly) { F.t += dt; const k = Math.min(1, F.t / F.n), e = k * k * (3 - 2 * k), L = i => F.p[i] + (F.q[i] - F.p[i]) * e; this.x = L(0); this.y = L(1); this.z = L(2) + Math.sin(Math.PI * e) * F.up; this.tilt = L(3); this.a = F.a0 + F.da * e; if (!F.done || k < .55) this.z = Math.max(this.z, Math.min(this.roof(this.x, this.y) + GAP, F.p[2] + 20 + F.t * 40)); if (k >= 1) { this.fly = null; F.done?.(); if (!this.on) return; } }
    else {
      this.a -= inp.dx * .0035; this.tilt = clamp(this.tilt + inp.dy * .003, -.5, 1.5); if (inp.wheel) this.z += clamp(inp.wheel * .0006, -.25, .25) * (6 + this.z);
      const hi = Math.max(0, this.z - 4), ease = (a, b, r) => a + (b - a) * Math.min(1, dt * r); this.v = ease(this.v, f * (9 + hi * .24) * (turbo ? 2 : 1), 1.9); this.tr = ease(this.tr, tn * 1.15, 4); this.vz = ease(this.vz, u * (7 + hi * .13), 3.5); this.a += this.tr * dt;
      const c = Math.cos(this.a), s = Math.sin(this.a), nx = this.x + c * this.v * dt, ny = this.y + s * this.v * dt, X = clamp(nx, A.x + 10, A.x + A.w - 10), Y = clamp(ny, A.y + 10, A.y + A.h - 10); let need = this.roof(X, Y); const wall = need + .6 > this.z; for (const q of [.3, .6, .9]) need = Math.max(need, this.roof(X + c * this.v * q, Y + s * this.v * q)); need += GAP;
      if (!wall) { this.x = X; this.y = Y; } else this.v *= Math.exp(-dt * 5);
      this.z += this.vz * dt; if (this.z < need) { this.z += Math.min((need - this.z) * Math.min(1, dt * 5), dt * 26); this.vz = Math.max(0, this.vz); } this.z = Math.min(this.z, Math.max(CEIL, need));
    }
    this.roll += (clamp(this.tr * (.03 + Math.abs(this.v) * .004), -.16, .16) - this.roll) * Math.min(1, dt * 3); const ct = Math.cos(this.tilt); cam.position.copy(V3(this.x, this.y, this.z + Math.sin(t * 1.25) * .07)); cam.lookAt(cam.position.clone().add(V3(Math.cos(this.a) * ct, Math.sin(this.a) * ct, -Math.sin(this.tilt)))); cam.rotateZ(this.roll);
  }
}
