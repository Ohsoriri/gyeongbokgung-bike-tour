// 경복궁 세계: 자료 읽기, 재질, 하늘, 땅과 물, 나무, 옛 한양과 현대 서울
import * as THREE from 'three';
import { Reflector } from '../three/jsm/objects/Reflector.js';

const LAYERS = ['plain','tile','tileend','door','win','upwin','wall','solid','changbang','ilwol','blocks','sago','brick','bakseok','ground','grass','gable','straw','asphalt'];
const LI = Object.fromEntries(LAYERS.map((n, i) => [n, i]));
const TY = { i2: Int16Array, u2: Uint16Array, u4: Uint32Array, i1: Int8Array, u1: Uint8Array, f4: Float32Array };
const DATA = './data/';
export const V3 = (x, y, z) => new THREE.Vector3(x, z, -y);      // 궁궐 좌표(동,북,위) → three 좌표

export async function loadPack(name, onBytes) {
  const r = await fetch(`${DATA}${name}.bin?v=e02eda34`); if (!r.ok) throw new Error(`${name} ${r.status}`);
  const rd = r.body.getReader(), cs = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; cs.push(value); onBytes?.(value.length); }
  let buf = new Blob(cs); const h2 = new Uint8Array(await buf.slice(0, 2).arrayBuffer());
  buf = h2[0] === 31 && h2[1] === 139 ? await new Response(buf.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await buf.arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
  head.get = ([o, c, t]) => new TY[t](buf, base + o, c); return head;
}

// ---------------------------------------------------------------- 공통 유니폼
export const U = {
  uTex: { value: null }, uNrm: { value: null }, uLm: { value: null }, uMod: { value: 0 }, uPast: { value: 0 }, uWin: { value: new THREE.Vector2(0, 0) },
  uModC: { value: new THREE.Color(1.0, .66, .36) }, uPastC: { value: new THREE.Color(1.0, .52, .20) }, uEra: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 }, uOn: { value: 0 }, uStage: { value: new THREE.Color(1, 1, 1) }, uSun: { value: new THREE.Vector3(0, 1, 0) },
};
const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const TBN = `mat3 tbn(vec3 p,vec3 N,vec2 uv){vec3 a1=dFdx(p),a2=dFdy(p);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(a2,N),b=cross(N,a1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float m=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);return mat3(T*m,B*m,N);}`;
export const LM = `vec3 lmap(vec2 p){vec2 u=vec2((p.x+320.)/620.,(p.y+480.)/1080.);vec3 t=texture2D(uLm,u).rgb;float e=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);return mix(vec3(1.,0.,0.),t,e);}`;

export function palaceMaterial({ us = 1024, map = null, ground = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, side: ground ? THREE.FrontSide : THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.customProgramCacheKey = () => `pal${map ? 1 : 0}${ground ? 1 : 0}`;
  m.onBeforeCompile = s => { // 면 가장자리에서는 전달값이 범위를 벗어날 수 있어 clamp로 묶는다(검은 사각형·번쩍임 방지)
    Object.assign(s.uniforms, U, { uUs: { value: us }, uMap: { value: map } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCol;attribute vec4 aMeta;attribute vec2 aUv;uniform float uUs;varying vec4 vCol;varying vec3 vLit;flat varying float vLay;varying vec2 vT;varying vec3 vWp;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);vT=aUv/uUs;vCol=aCol;vLay=aMeta.x;vLit=aMeta.yzw/255.;
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;vCol.a=fract(instanceMatrix[3].x*.373+instanceMatrix[3].y*.717);
      #endif
      vWp=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${map ? '#define ASSET' : ''}\n${ground ? '#define GROUND' : ''}
      precision highp sampler2DArray;uniform sampler2DArray uTex,uNrm;uniform sampler2D uMap,uLm;uniform float uMod,uPast,uEra,uNight,uTime;uniform vec2 uWin;uniform vec3 uModC,uPastC;
      varying vec4 vCol;varying vec3 vLit;flat varying float vLay;varying vec2 vT;varying vec3 vWp;
      ${NOISE}${TBN}${LM}
      vec3 T(float l,vec2 u){return texture(uTex,vec3(u.x,1.-u.y,l)).rgb;}`)
      .replace('#include <map_fragment>', `
      int lay=int(vLay+.5);bool lmf=lay>=64;if(lmf)lay-=64;vec3 zp=vec3(vWp.x,-vWp.z,vWp.y);vec3 lit=clamp(vLit,0.,1.);vec2 nuv=vT;float nl=float(lay),nk=1.;
      #ifdef GROUND
        lit=lmap(zp.xy);float d=(lit.z-.5)*80.;lit.z=lit.y;vec2 g=zp.xy;float n0=vn2(g*.045),n1=vn2(g*.31+7.),n2=vn2(g*.012+3.);
        vec3 dirt=mix(T(14.,g/14.),T(14.,g.yx/5.3),.45);vec3 gr=T(15.,g/5.)*mix(.75,1.1,n0);
        float ga=smoothstep(.50,.72,n0*.55+n2*.55+n1*.12+smoothstep(180.,520.,g.y)*.16);
        vec3 c;nl=14.;nuv=g/5.3;
        if(uEra<.5){ // 과거: 흙마당과 풀
          c=mix(dirt,gr*.9+dirt*.12,ga*.75*step(-26.,d+step(300.,g.y)*30.)); if(d<0.)c=mix(c,dirt*mix(.86,1.05,n1),smoothstep(26.,18.,-d)*.9);
          if(g.y<-300.&&abs(g.x+6.)<34.)c=dirt*1.08;
        }else{ // 현대: 잔디밭·화강석·아스팔트
          float lawn=smoothstep(.40,.50,n2*.8+n0*.35)*step(3.,d);lawn*=1.-step(abs(g.x+1.),66.)*step(g.y,192.);
          lawn*=1.-step(-262.,g.x)*step(g.x,-60.)*step(1.,g.y)*step(g.y,15.);
          c=mix(dirt*1.04,gr,lawn*.92);
          vec3 gn=T(10.,g/vec2(3.2,3.2))*vec3(1.25,1.2,1.12),as=T(18.,g/4.)*vec3(1.,1.,1.02);
          float road=0.,pave=0.;
          if(d<-.6){pave=1.;
            if(g.y>-285.){float r=-d;road=step(9.,r)*step(r,24.);if(r>24.)pave=step(r,30.);}
            else {road=step(-394.,g.y)*step(g.y,-362.);if(g.y<=-394.){road=step(4.,g.x)*step(g.x,46.);pave=step(abs(g.x+6.),62.);}}
            if(d<-39.&&g.y>-285.)pave=0.;
            float line=0.;if(road>.5){vec2 q=g;if(g.y>-394.&&g.y<-362.){float k=fract((g.y+394.)/3.55);line=step(k,.045)*step(fract(g.x/9.),.45);line=max(line,step(abs(g.y+378.),.22)*step(.12,abs(g.y+378.)));}else if(g.y<=-394.){float k=fract((g.x-4.)/3.5);line=step(k,.045)*step(fract(g.y/9.),.45);}else{line=step(abs(-d-16.5),.09);}}
            vec3 far=mix(as*2.2,gr*.7,step(.62,n0));
            c=mix(far,mix(gn,as,road),max(pave,road));c=mix(c,vec3(.72,.70,.62),line*.8);nuv=mix(g/3.2,g/4.,road);nl=road>.5?18.:10.;
          }
        }
        diffuseColor.rgb=c*mix(.86,1.1,vn2(g*.9));nk=.7;
      #else
        #ifdef ASSET
          vec3 tx=texture2D(uMap,vT).rgb;diffuseColor.rgb=tx*1.12;nk=0.;
        #else
          vec3 tx=T(float(lay),vT);diffuseColor.rgb=tx*pow(clamp(vCol.rgb,0.,1.),vec3(2.2));
          float mv=vn3(zp*.55)*.6+vn3(zp*2.7)*.4;diffuseColor.rgb*=mix(.80,1.16,mv);
        #endif
        if(lmf)lit=lmap(zp.xy).xyy;
      #endif`)
      .replace('#include <normal_fragment_maps>', `
      #ifndef ASSET
      {vec3 nt=texture(uNrm,vec3(nuv.x,1.-nuv.y,nl)).xyz*2.-1.;normal=normalize(tbn(-vViewPosition,normal,nuv)*vec3(nt.xy*nk,max(nt.z,.2)));}
      #endif`)
      .replace('#include <aomap_fragment>', `
      float ao=max(lit.x*lit.x,1e-4);reflectedLight.indirectDiffuse*=pow(ao,.58)*1.02+.07;reflectedLight.indirectSpecular*=ao;
      float dk=smoothstep(.004,.10,ao);reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk*.6;
      totalEmissiveRadiance+=diffuseColor.rgb*(uModC*(uMod*lit.y*lit.y)+uPastC*(uPast*lit.z*lit.z));
      #if !defined(GROUND) && !defined(ASSET)
      if(lay>=3&&lay<=5){float w=smoothstep(.30,.48,tx.g);if(lay==4)w*=step(.34,fract(vT.y));float on=smoothstep(uWin.y-.05,uWin.y+.05,vCol.a);totalEmissiveRadiance+=vec3(1.,.56,.22)*tx*w*uWin.x*on*(.55+.45*vCol.a);}
      #endif`);
    m.userData.s = s;
  }; return m;
}

// ---------------------------------------------------------------- 텍스처
async function img(u) { const b = await (await fetch(u)).blob(); return createImageBitmap(b); }
// 그림은 한 장씩 열어 곧바로 그래픽 메모리로 보내고 비운다. 여러 장을 한꺼번에 펼치면 휴대폰에서 메모리가 모자라 불러오기가 멈춘다
async function layerTextures(size, aniso, tick, up) {
  const n = LAYERS.length, out = [], cv = document.createElement('canvas'); cv.width = cv.height = size; const cx = cv.getContext('2d', { willReadFrequently: true });
  for (const k of ['c', 'n']) {
    const d = new Uint8Array(size * size * 4 * n), one = async i => { const x = await img(`${DATA}tex/${String(i).padStart(2, '0')}_${k}.webp`); cx.drawImage(x, 0, 0, size, size); d.set(cx.getImageData(0, 0, size, size).data, i * size * size * 4); x.close(); tick?.(); };
    let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < n) await one(i++); }));
    const t = new THREE.DataArrayTexture(d, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (k === 'c') t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; up(t); t.image.data = null; out.push(t);
  } cv.width = cv.height = 1; return out;
}
async function tex2d(u, srgb, aniso, up) {
  const b = await (await fetch(u)).blob(), s = URL.createObjectURL(b), im = new Image(); im.src = s;
  try { await Promise.race([im.decode(), new Promise((_, f) => setTimeout(f, 15000, new Error('그림 열기 시간 초과')))]); const t = new THREE.Texture(im); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; up(t); t.image = { width: im.width, height: im.height }; return t; } finally { im.src = ''; URL.revokeObjectURL(s); }
}

// 휴대폰용: 먼 건물은 큰 면만 그리도록 굵은 면 묶음을 넓이 순으로 다시 늘어놓는다
function bigFirst(g, c, cut, p) { // 기와지붕·담벽처럼 잔 조각이 모여 넓은 면은 조각이 작아도 남긴다(빼면 선만 남아 보인다)
  const ix = g.index.array, P = g.attributes.position.array, n = c.lod[1] / 3 | 0, n0 = c.lod[0] / 3 | 0, k = c.s / 32767, A = new Float32Array(n), L = p.get(c.meta), sum = bigFirst.h ??= new Float32Array(1 << 18), id = new Int32Array(n), out = new ix.constructor(n * 3), ct = new Array(cut.length + 2).fill(0), cls = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const a = ix[i * 3] * 4, b = ix[i * 3 + 1] * 4, d = ix[i * 3 + 2] * 4, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2]; A[i] = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * .5 * k * k; const l = L[a] & 63; if (l && l !== 2 && l !== 8) { const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx), f = nz > nx && nz > ny ? 0 : nx > ny ? 1 : 2, w = v => ((P[a + v] + P[b + v] + P[d + v]) / 3 * k + 400) / 2.5 | 0; sum[id[i] = ((((w(0) * 73 + w(1)) * 61 + w(2)) * 3 + f) * 19 + l) % 262144] += A[i]; } else id[i] = -1; }
  for (let i = 0; i < n; i++) { const S = id[i] < 0 ? A[i] : Math.max(A[i], sum[id[i]] > 1.6 ? 9 : 0); let q = 0; while (q < cut.length && S < cut[q]) q++; if (q === cut.length && i >= n0) q++; cls[i] = q; ct[q]++; }
  for (let i = 0; i < n; i++) if (id[i] >= 0) sum[id[i]] = 0;
  const at = []; let s = 0; for (const q of ct) { at.push(s); s += q; } for (let i = 0; i < n; i++) { const o = at[cls[i]]++ * 3; out[o] = ix[i * 3]; out[o + 1] = ix[i * 3 + 1]; out[o + 2] = ix[i * 3 + 2]; } ix.set(out, 0); return [(ct[0] + ct[1] + ct[2]) * 3, (ct[0] + ct[1]) * 3, ct[0] * 3]; // 기둥처럼 좁고 긴 면도 넓으면 남는다
}
function chunkMesh(p, c, mat, few) {
  const g = new THREE.BufferGeometry(), a = (k, n, s, z) => g.setAttribute(k, new THREE.BufferAttribute(p.get(c[n]), s, z));
  a('position', 'pos', 4, true); a('normal', 'nrm', 4, true); a('aUv', 'uv', 2, false); a('aCol', 'col', 4, true); a('aMeta', 'meta', 4, false);
  g.setIndex(new THREE.BufferAttribute(p.get(c.ix), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), c.rad ?? 1.5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
  const m = new THREE.Mesh(g, mat); m.position.set(...c.c); m.scale.setScalar(c.s); m.castShadow = m.receiveShadow = true;
  if (c.lod) { const n = c.ix[1]; m.userData = { x: c.c[0], y: c.c[1], r: c.s * (c.rad ?? 1.5), n: [n, c.lod[1], ...(few ? bigFirst(g, c, [.55, .14], p) : [c.lod[0]])], l: 0 }; let keep; m.onBeforeShadow = () => { keep = g.drawRange.count; if (m.userData.d > 12) g.setDrawRange(0, Math.min(keep, c.lod[1])); }; m.onAfterShadow = () => g.setDrawRange(0, keep); }
  return m;
}
// ---------------------------------------------------------------- 간단한 메시 만들기(궁궐 재질과 같은 형식)
class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; }
  quad(a, b, c, d, lay, col = [255, 255, 255], uv = [[0, 0], [1, 0], [1, 1], [0, 1]], sky = 225) {
    const o = this.p.length / 3, A = new THREE.Vector3(...a), n = new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...d).sub(A)); if (n.lengthSq() < 1e-9) n.set(...c).sub(A).cross(new THREE.Vector3(...d).sub(A)); n.normalize();
    [a, b, c, d].forEach((q, k) => { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.u.push(...uv[k]); this.c.push(...col, 255); this.m.push(LI[lay], sky, 0, 0); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  box(x0, x1, y0, y1, z0, z1, lay, col, s = 1, bottom = false) {
    const q = (a, b, c, d, w, h) => this.quad(a, b, c, d, lay, col, [[0, 0], [w * s, 0], [w * s, h * s], [0, h * s]]), X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], X, Z); q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], Y, Z); q([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], X, Z); q([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], Y, Z); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], X, Y); if (bottom) q([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], X, Y);
  }
  geo() { const g = new THREE.BufferGeometry(), a = (k, d, s, T, z) => g.setAttribute(k, new THREE.BufferAttribute(new T(d), s, z)); a('position', this.p, 3, Float32Array); a('normal', this.n, 3, Float32Array); a('aUv', this.u, 2, Float32Array); a('aCol', this.c, 4, Uint8Array, true); a('aMeta', this.m, 4, Uint8Array); g.setIndex(this.i); return g; }
}
function roofG(b, x0, x1, y0, y1, z, h, lay, col, hip = 0) { // 맞배/우진각 지붕, 살짝 오목한 두 단
  const W = x1 - x0, D = y1 - y0, al = W >= D, L = al ? W : D, w = (al ? D : W) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, T = (u, v, q) => al ? [cx + u, cy + v, q] : [cx - v, cy + u, q], k = lay === 'tile' ? 1 / 1.44 : 1 / 2.5, p = [[0, 0], [.55, .40], [1, 1]];
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const [t0, h0] = p[i], [t1, h1] = p[i + 1], e = t => L / 2 - hip * w * t, sl = Math.hypot(w, h);
    b.quad(T(-s * e(t0), -s * w * (1 - t0), z + h * h0), T(s * e(t0), -s * w * (1 - t0), z + h * h0), T(s * e(t1), -s * w * (1 - t1), z + h * h1), T(-s * e(t1), -s * w * (1 - t1), z + h * h1), lay, col, [[-e(t0) * k, t0 * sl * k], [e(t0) * k, t0 * sl * k], [e(t1) * k, t1 * sl * k], [-e(t1) * k, t1 * sl * k]]);
    if (hip) b.quad(T(s * e(t0), -s * w * (1 - t0) , z + h * h0), T(s * e(t0), s * w * (1 - t0), z + h * h0), T(s * e(t1), s * w * (1 - t1), z + h * h1), T(s * e(t1), -s * w * (1 - t1), z + h * h1), lay, col, [[-w * (1 - t0) * k, t0 * sl * k], [w * (1 - t0) * k, t0 * sl * k], [w * (1 - t1) * k, t1 * sl * k], [-w * (1 - t1) * k, t1 * sl * k]]);
    else b.quad(T(s * (e(t0) - .7), -s * w * (1 - t0), z + h * h0), T(s * (e(t0) - .7), s * w * (1 - t0), z + h * h0), T(s * (e(t1) - .7), s * w * (1 - t1), z + h * h1), T(s * (e(t1) - .7), -s * w * (1 - t1), z + h * h1), 'plain', [170, 160, 140]); }
  const e = L / 2 - hip * w; const a = T(-e, -.2, 0), c = T(e, .2, 0); b.box(Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[1], c[1]), z + h - .12, z + h + .28, 'plain', lay === 'tile' ? [97, 97, 99] : [150, 125, 85]);
  b.quad(T(-L / 2, -w, z - .02), T(-L / 2, w, z - .02), T(L / 2, w, z - .02), T(L / 2, -w, z - .02), 'plain', [90, 80, 66], undefined, 90);
}
const SH = [[[-7, 7, 1, 7], [-7, -1.5, -7, 3]], [[-8, 8, 2, 8], [2.5, 8, -7, 4], [-8, -2.5, -7, 4]], [[-7.5, 7.5, -3, 3]]];
function houseGeo(shape, straw) {
  const b = new GB(); for (const [x0, x1, y0, y1] of shape) { const al = x1 - x0 >= y1 - y0, n = .8;
    const w = (a, c, l) => { const k = Math.max(1, Math.round(l / 2.8)); for (let i = 0; i < k; i++) { const f = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], A = f(i / k), B = f((i + 1) / k); if (straw) b.quad([...A, -1.5], [...B, -1.5], [...B, 2.6], [...A, 2.6], 'plain', [196, 180, 150]); b.quad([...A, straw ? .5 : -1], [...B, straw ? .5 : -1], [...B, straw ? 2.2 : 2.7], [...A, straw ? 2.2 : 2.7], straw ? (i % 2 ? 'win' : 'plain') : (i % 3 === 1 ? 'win' : 'wall'), straw && !(i % 2) ? [196, 180, 150] : [255, 255, 255]); } };
    const X0 = x0 + n, X1 = x1 - n, Y0 = y0 + n, Y1 = y1 - n; w([X0, Y0], [X1, Y0], X1 - X0); w([X1, Y0], [X1, Y1], Y1 - Y0); w([X1, Y1], [X0, Y1], X1 - X0); w([X0, Y1], [X0, Y0], Y1 - Y0); roofG(b, x0, x1, y0, y1, 2.5, (al ? y1 - y0 : x1 - x0) / 2 * .66, straw ? 'straw' : 'tile', [255, 255, 255], straw ? .8 : 0); }
  return b.geo();
}
// ---------------------------------------------------------------- 나무
function leafTexture(needle) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let s = needle ? 5 : 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (needle ? 1500 : 420); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (needle ? 112 : 108), px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d * (needle ? .8 : 1), l = 105 + r() * 150 | 0; x.save(); x.translate(px, py); x.rotate(needle ? a + (r() - .5) * 1.6 : r() * 6.3); x.fillStyle = x.strokeStyle = `rgb(${l},${l},${l})`; if (needle) { x.lineWidth = 1.7; x.beginPath(); x.moveTo(0, 0); x.lineTo(17 + r() * 9, 0); x.stroke(); } else { x.beginPath(); x.ellipse(0, 0, 10 + r() * 5, 5 + r() * 3, 0, 0, 6.3); x.fill(); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
function treeGeo(kind, seed, k = 1) {
  let s = seed * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, nr = () => (r() + r() + r() - 1.5) * .8, P = [], N = [], UV = [], I = [], tp = [], tn = [], ti = [];
  const rod = (a, b, r0, r1, n = 6) => { const d = b.clone().sub(a).normalize(), u = Math.abs(d.z) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), e = d.clone().cross(u).normalize(), f = d.clone().cross(e), o = tp.length / 3; for (let i = 0; i < n; i++) { const t = i / n * 6.2832, v = e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, Math.sin(t)); for (const [q, w] of [[a, r0], [b, r1]]) { tp.push(q.x + v.x * w, q.y + v.y * w, q.z + v.z * w); tn.push(v.x, v.y, v.z); } } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ti.push(o + i * 2, o + i * 2 + 1, o + j * 2 + 1, o + i * 2, o + j * 2 + 1, o + j * 2); } };
  const card = (c, sz, up, ctr) => { const n = new THREE.Vector3(nr(), nr(), nr() + up).normalize(), a = new THREE.Vector3(r() - .5, r() - .5, (r() - .5) * .5).cross(n).normalize(), b = n.clone().cross(a), o = P.length / 3, m = c.clone().sub(ctr).multiplyScalar(1).add(new THREE.Vector3(0, 0, .8)).normalize(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => { P.push(c.x + (a.x * u + b.x * v) * sz, c.y + (a.y * u + b.y * v) * sz, c.z + (a.z * u + b.z * v) * sz); N.push(m.x, m.y, m.z); UV.push((u + 1) / 2, (v + 1) / 2); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (kind === 'pine') { const h = 9, q = [V(0, 0, -.3)]; for (let i = 1; i < 7; i++) q.push(V(q[i - 1].x + nr() * .55, q[i - 1].y + nr() * .55, i / 6 * h * .88)); for (let i = 0; i < 6; i++) rod(q[i], q[i + 1], .27 * (1 - i / 7), .27 * (1 - (i + 1) / 7));
    for (let j = 0; j < 10; j++) { const i = 3 + j % 4, a = r() * 6.28, d = (.9 + r() * 1.5) * (1.35 - i / 7), c = V(q[i].x + Math.cos(a) * d, q[i].y + Math.sin(a) * d, q[i].z + .2 + r() * .5); rod(q[i], c, .07, .03, 4); for (let n = 0; n < 9 * k; n++) card(V(c.x + nr() * 1.25, c.y + nr() * 1.25, c.z + nr() * .38), .62 + r() * .35, 1.7, V(c.x, c.y, c.z - .9)); }
    for (let n = 0; n < 14 * k; n++) card(V(q[6].x + nr() * 1.2, q[6].y + nr() * 1.2, q[6].z + .2 + nr() * .5), .7, 1.4, q[5]);
  } else { const h = kind === 'big' ? 10 : 8; rod(V(0, 0, -.3), V(.1, .1, h * .45), .25, .14, 7); const C = V(0, 0, h * .55);
    for (let j = 0; j < 9; j++) { const c = V(nr() * h * .24, nr() * h * .24, h * (.45 + r() * .42)); rod(V(.05, .05, h * .33), c, .09, .03, 4); for (let n = 0; n < 11 * k; n++) card(V(c.x + nr() * h * .17, c.y + nr() * h * .17, c.z + nr() * h * .13), .62 + r() * .4, .4, C); } }
  const mk = (p, n, i, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); return g; }; return [mk(P, N, I, UV), mk(tp, tn, ti)];
}
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

function inst(geo, mat, F, colorFn, scaleK = 1) { // F: x y z 크기 회전 종류
  const n = F.length, m = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 0, 1), c = new THREE.Color();
  F.forEach((f, i) => { q.setFromAxisAngle(ax, f[4]); M.compose(new THREE.Vector3(f[0], f[1], f[2]), q, new THREE.Vector3(1, 1, 1).multiplyScalar(f[3] * scaleK)); m.setMatrixAt(i, M); if (colorFn) m.setColorAt(i, colorFn(f, i, c)); }); m.computeBoundingSphere(); return m;
}
const rows = (a, k = 6) => Array.from({ length: a.length / k }, (_, i) => a.subarray(i * k, i * k + k));
function cells(F, size) { const m = new Map(); for (const f of F) { const k = Math.floor(f[0] / size) + '_' + Math.floor(f[1] / size); (m.get(k) || m.set(k, []).get(k)).push(f); } return [...m.values()]; }

// ---------------------------------------------------------------- 하늘
function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, night: U.uNight, t: U.uTime, glow: { value: 0 }, cl: { value: 1 } },
    vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `uniform vec3 zen,hor,sunC,sun,moon;uniform float night,t,glow,cl;varying vec3 d;${NOISE}
    float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn2(p);p=p*2.03+17.;a*=.5;}return r;}
    void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hor,zen,pow(clamp(h*1.25,0.,1.),.52));float s=max(dot(v,sun),0.);
      c+=sunC*(pow(s,900.)*18.+pow(s,60.)*.35+pow(s,7.)*.16)*step(-.06,sun.y);
      c+=vec3(1.,.55,.25)*glow*exp(-h*7.)*.16;
      if(night>.01){vec3 q=v*210.;vec3 i=floor(q);float r=h31(i);float st=step(.9972,r)*smoothstep(.55,.0,length(fract(q)-.5));c+=st*night*(.5+.5*sin(t*2.+r*900.))*vec3(.9,.95,1.)*2.2*smoothstep(.02,.3,h)*(1.-glow*.45);
        float m=dot(v,moon);float disc=smoothstep(.99955,.99968,m);c+=night*(disc*vec3(1.5,1.42,1.2)*(.75+.35*vn3(v*140.))+pow(max(m,0.),600.)*.35*vec3(.7,.8,1.)+pow(max(m,0.),24.)*.05*vec3(.6,.7,1.));}
      if(v.y>.015){vec2 p=v.xz/(v.y+.12)*1.15+t*.004;float n=fb(p*1.3)+.35*fb(p*4.1)-.18;float k=smoothstep(.52,.86,n)*cl*smoothstep(.015,.16,v.y);vec3 cc=mix(mix(hor*1.12,vec3(1.)*max(hor.g,.02)*1.35,.5),sunC*1.1,pow(s,5.)*.55);c=mix(c,cc,k*.62);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
// ---------------------------------------------------------------- 물
const waterShader = { name: 'pond', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, t: U.uTime, deep: { value: new THREE.Color(.012, .024, .020) }, amb: { value: new THREE.Color() }, fogColor2: { value: new THREE.Color() } },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 w;void main(){vUv=textureMatrix*vec4(position,1.);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 deep,amb;uniform float t;varying vec4 vUv;varying vec3 w;${NOISE}
  float H(vec2 p){return vn2(p*.55+t*.11)*.6+vn2(p*1.7-t*.19)*.28+vn2(p*4.3+t*.33)*.12;}
  void main(){vec2 p=w.xz;float e=.12;vec2 g=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e);vec3 V=normalize(cameraPosition-w);float ds=length(cameraPosition-w);vec3 N=normalize(vec3(-g.x*.10,1.,-g.y*.10));float f=.04+.96*pow(clamp(1.-dot(N,V),0.,1.),4.2);
    vec4 u=vUv;u.xy+=g*vec2(.022,.05)*u.w;vec3 r=texture2DProj(tDiffuse,u).rgb;vec3 c=mix(deep+amb*.09,r*.92,clamp(f*1.25+.10,0.,.95));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` };

// ---------------------------------------------------------------- 현대 도시 재질
function cityMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNight: U.uOn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vNo;flat varying vec4 vI;').replace('#include <project_vertex>', `#include <project_vertex>
      vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sc;vNo=normal;vI=vec4(sc,fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].y*78.233)*43758.5453));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;varying vec3 vNo;flat varying vec4 vI;uniform float uNight;${NOISE}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vNo.z)<.5){float r=vI.w;vec2 u=vec2(abs(vNo.x)>.5?vL.y:vL.x,vL.z);float tall=step(26.,vI.z);vec2 cs=mix(vec2(2.6,3.1),vec2(1.7,3.7),tall);vec2 c=floor(u/cs),f=fract(u/cs);
        float wd=mix(step(.22,f.x)*step(f.x,.80)*step(.28,f.y)*step(f.y,.78),step(.07,f.x)*step(f.x,.95)*step(.20,f.y),tall);if(tall>.5&&r>.55)wd=step(.24,f.y);
        float fw=clamp(fwidth(u.x)/cs.x*1.2+fwidth(u.y)/cs.y*1.2,0.,1.);wd=mix(wd,.5,smoothstep(.35,1.,fw));
        float h=h21(c+floor(r*997.));float on=smoothstep(.0,.02,h-mix(.70,.52+.25*r,tall));vec3 wc=mix(vec3(1.,.74,.44),vec3(.82,.92,1.),step(.62,fract(h*7.+r)*(.5+.5*tall)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.10,.13),wd*.80);{float fr=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);totalEmissiveRadiance+=fogColor*wd*(.07+.42*fr)*(.75+.5*h);}totalEmissiveRadiance+=wc*wd*on*uNight*(.12+.42*fract(h*31.));}`); };
  return m;
}
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
function glows(pts, color, size) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.PointsMaterial({ map: glows.t ||= glowTex(), color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; return p; }

// ================================================================ 세계 조립
export class World {
  constructor(scene, q, aniso) { this.scene = scene; this.q = q; this.aniso = aniso; this.root = new THREE.Group(); this.root.rotation.x = -Math.PI / 2; scene.add(this.root); this.both = new THREE.Group(); this.past = new THREE.Group(); this.modern = new THREE.Group(); this.root.add(this.both, this.past, this.modern); this.era = 'past'; this.fx = []; }
  async load(onP, up) {
    const q = this.q; let got = 0, steps = 0; const tick = () => { steps++; onP(got, steps); }, by = n => { got += n; onP(got, steps); };
    const [jp, w, both, past, assets, tx, lp, lm] = await Promise.all([loadPack('jump', by), loadPack('world', by), loadPack('both', by), loadPack('past', by), loadPack('assets', by), layerTextures(q.tex, this.aniso, tick, up), tex2d(`${DATA}tex/lm_past.webp`, false, 4, up), tex2d(`${DATA}tex/lm_modern.webp`, false, 4, up)]);
    [U.uTex.value, U.uNrm.value] = tx; this.lm = { past: lp, modern: lm }; U.uLm.value = lp; this.w = w; const mat = palaceMaterial();
    for (const c of both.chunks) this.both.add(chunkMesh(both, c, mat, q.few)); for (const c of past.chunks) this.past.add(chunkMesh(past, c, mat, q.few)); tick();
    const am = {}; for (const t of new Set(assets.chunks.map(c => c.tag))) { const f = z => tex2d(`${DATA}tex/${t}_${z}.webp`, true, this.aniso, up); am[t] = palaceMaterial({ us: 32767, map: await f(q.asset).catch(e => { if (q.asset <= 2048) throw e; q.asset = 2048; return f(2048); }) }); tick(); } for (const c of assets.chunks) this.both.add(chunkMesh(assets, c, am[c.tag]));
    const g = k => w.get(w.data[k]); this.walk = { past: { v: g('walk_past'), e: g('edge_past') }, modern: { v: g('walk_modern'), e: g('edge_modern') } }; this.W = w.walk; const j = k => jp.get(jp.data[k]); this.low = { past: { v: j('lo_past'), e: j('le_past') }, modern: { v: j('lo_modern'), e: j('le_modern') } }; this.drop = 1.9; this.lamps = { past: g('lamp_past'), modern: g('lamp_modern') };
    this.gen = palaceMaterial({ us: 1 }); this.ground(g); this.terrain(g); this.trees(g); this.water(); this.oldCity(g); this.newCity(g); this.lampObjects(); this.sky = sky(); this.scene.add(this.sky); this.lights(); tick();
  }
  ground(g) {
    const p = g('ground').slice(), G = new THREE.BufferGeometry(), n = p.length / 3; for (let i = 0; i < n; i += 3) { const a = i * 3, z = (p[a + 3] - p[a]) * (p[a + 7] - p[a + 1]) - (p[a + 4] - p[a + 1]) * (p[a + 6] - p[a]); if (z < 0) for (let k = 0; k < 3; k++) { const t = p[a + 3 + k]; p[a + 3 + k] = p[a + 6 + k]; p[a + 6 + k] = t; } }
    G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); G.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); G.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); G.setAttribute('aMeta', new THREE.BufferAttribute(new Uint8Array(n * 4), 4));
    const m = new THREE.Mesh(G, palaceMaterial({ us: 1, ground: true })); m.receiveShadow = true; m.frustumCulled = false; this.root.add(m);
  }
  terrain(g) {
    const X = g('tx'), Y = g('ty'), Z = g('tz'), R = g('rock'), nx = X.length, ny = Y.length, p = new Float32Array(nx * ny * 3), ix = []; this.T = { X, Y, Z, nx, ny };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const k = i * ny + j, z = Z[k]; p[k * 3] = X[i]; p[k * 3 + 1] = Y[j]; p[k * 3 + 2] = Math.abs(X[i]) < 905 && Y[j] > -1010 && Y[j] < 910 && z < .4 ? -6 : z - .45; if (i < nx - 1 && j < ny - 1) ix.push(k, k + ny, k + ny + 1, k, k + ny + 1, k + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length), 3)); this.terr = G; this.rock = R;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      float a=vn3(vP*.05),b=vn3(vP*.19),c=vn2(vP.xy*.011);diffuseColor.rgb*=mix(.45,1.55,a*.45+b*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.55,1.12,.75),smoothstep(.55,.8,c)*step(diffuseColor.r,diffuseColor.g));`); };
    const M = new THREE.Mesh(G, m); M.frustumCulled = false; this.root.add(M);
  }
  terrainColor(mod) { const c = this.terr.attributes.color.array, Z = this.T.Z, R = this.rock; for (let k = 0; k < Z.length; k++) { const h = Math.min(1, Math.max(0, (Z[k] - 2) / 9)), r = R[k] / 255, f = [.045 + (.27 - .045) * r, .068 + (.25 - .068) * r, .022 + (.215 - .022) * r], s = mod ? [.13, .132, .135] : [.215, .18, .105]; for (let i = 0; i < 3; i++) c[k * 3 + i] = s[i] + (f[i] - s[i]) * h; } this.terr.attributes.color.needsUpdate = true; }
  H(x, y) { const { X, Y, Z, ny } = this.T, f = (A, v) => { let a = 0, b = A.length - 1; while (b - a > 1) { const m = a + b >> 1; A[m] <= v ? a = m : b = m; } return [a, (v - A[a]) / (A[a + 1] - A[a])]; }, [i, u] = f(X, x), [j, v] = f(Y, y), k = i * ny + j; return (Z[k] * (1 - u) + Z[k + ny] * u) * (1 - v) + (Z[k + 1] * (1 - u) + Z[k + ny + 1] * u) * v; }
  trees(g) {
    const T = rows(g('trees')), C = rows(g('cityTrees')), tn = leafTexture(true), tl = leafTexture(false), k = this.q.leaf, bark = new THREE.MeshStandardMaterial({ color: 0x5b4232, roughness: 1 });
    const fade = (s, d) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(${(d * .45).toFixed(2)},${d.toFixed(2)},length(vViewPosition)))discard;`); }; bark.onBeforeCompile = s => fade(s, 4);
    const wind = (m, a) => { m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.3+instanceMatrix[3].y*.2;transformed.xy+=vec2(sin(uTime*1.3+ph+position.z*.5),cos(uTime*1.1+ph+position.x))*${a.toFixed(3)}*max(position.z-1.5,0.)*.12;`); fade(s, 7.5); }; return m; };
    const lf = t => wind(new THREE.MeshStandardMaterial({ map: t, alphaTest: .42, side: THREE.DoubleSide, roughness: .9 }), .16), mn = lf(tn), ml = lf(tl), col = { 0: [.17, .26, .11], 1: [.16, .25, .10], 2: [.19, .27, .12], 3: [.34, .42, .13], 4: [.30, .40, .12], 5: [.78, .52, .11], 6: [.72, .22, .09] };
    this.blob = this.blobMesh(T);
    const mk = (F, geoK, group, sh) => { for (let t = 0; t < 7; t++) { const A = F.filter(f => f[5] === t); if (!A.length) continue; const [L, B] = treeGeo(t < 3 ? 'pine' : t === 3 ? 'big' : 'mid', t + 1, geoK), r = rnd(t * 97 + 5); for (const S of cells(A, 170)) { const a = inst(L, t < 3 ? mn : ml, S, (f, i, c) => { const v = .72 + r() * .6; return c.setRGB(col[t][0] * v * (.9 + r() * .2), col[t][1] * v, col[t][2] * v); }), b = inst(B, bark, S); a.castShadow = b.castShadow = sh; a.receiveShadow = true; group.add(a, b); } } };
    mk(T, k, this.both, true); const near = C.filter(f => Math.abs(f[0]) < 520 && f[1] > -620); mk(near.filter((_, i) => i % this.q.city === 0), .45, this.past, false); mk(near.filter((f, i) => i % (this.q.city * 3) === 0), .45, this.modern, false);
    // 산 숲: 멀리서 보는 간단한 나무
    const b = new THREE.ConeGeometry(2.1, 7, 5, 1, true); b.rotateX(Math.PI / 2); b.translate(0, 0, 3.6); const o = new THREE.IcosahedronGeometry(2.6, 0); o.scale(1, 1, 1.15); o.translate(0, 0, 3.6); const F = rows(g('forest')).filter((_, i) => i % this.q.forest === 0), r = rnd(77), fm = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
    const cc = (A) => (f, i, c) => { const v = .6 + r() * .8, a = r(); return A ? (a > .72 ? c.setRGB(.26 * v, .17 * v, .045 * v) : a > .62 ? c.setRGB(.24 * v, .09 * v, .035 * v) : c.setRGB(.085 * v, .115 * v, .035 * v)) : c.setRGB(.040 * v, .068 * v, .028 * v); }; this.root.add(inst(b, fm, F.filter(f => f[5] === 0), cc(0)), inst(o, fm, F.filter(f => f[5] === 1), cc(1)));
  }
  blobMesh(T) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = inst(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .75 }), T.filter(f => f[2] < 1).map(f => [f[0], f[1], .03, f[3], 0, 0])); this.root.add(m); return m; }
  water() {
    const P = [[-95.5 - 65, 120, 150, 140, -1.15], [-14, 412, 110, 110, -.9]]; this.ponds = P.map(([x, y, w, h, z], i) => { const s = this.q.refl; const m = new Reflector(new THREE.PlaneGeometry(w, h), { shader: waterShader, textureWidth: s, textureHeight: s, clipBias: .02, multisample: 0 }); m.position.set(x + (i ? 0 : 30), y, z); m.userData = { c: new THREE.Vector2(x + (i ? 0 : 30), y), r: i ? 150 : 175, f: m.onBeforeRender }; this.root.add(m); return m; });
    // 금천
    const s = new THREE.Mesh(new THREE.PlaneGeometry(97, 5.4), new THREE.MeshStandardMaterial({ color: 0x1c2b27, roughness: .12 })); s.position.set(-1.7, -145.5, -1.1); this.root.add(s);
  }
  updateWater(px, py) { for (const m of this.ponds) { const d = Math.hypot(px - m.userData.c.x, py - m.userData.c.y); m.onBeforeRender = d < m.userData.r && this.q.refl ? m.userData.f : () => { }; } }
  oldCity(g) {
    const H = rows(g('houses')).filter((f, i) => i % this.q.city === 0 || Math.hypot(f[0], f[1] + 60) < 700); this.sites = rows(g('houses')); const G = [houseGeo(SH[0], 0), houseGeo(SH[1], 0), houseGeo(SH[2], 0), houseGeo(SH[0], 1), houseGeo(SH[2], 1)]; for (let k = 0; k < 5; k++) for (const S of cells(H.filter(f => f[5] === k), 700)) { const m = inst(G[k], this.gen, S); this.past.add(m); }
  }
  newCity() {
    const r = rnd(2026), B = [], used = new Set(), M = this.modern;
    for (const f of this.sites) { const [x, y, z] = f, k = Math.floor(x / 33) + '_' + Math.floor(y / 33); if (used.has(k)) continue; if (Math.abs(x + 6) < 118 && y < -290) continue; used.add(k); const south = y < -330, q = r(); let h = y > -330 ? 7 + r() * 9 : y > -640 ? 14 + r() * 34 : 22 + r() * 70 * (q > .35 ? 1 : .4); if (y < -760 && q > .86) h = 110 + r() * 90; const w = Math.min(28, 13 + r() * 13 + (h > 60 ? 6 : 0)), d = Math.min(28, 13 + r() * 13); B.push([x, y, z - 1, w, d, h, q, r()]); }
    for (const [x, y, w, d, h] of [[-86, -492, 34, 62, 84], [-84, -590, 40, 92, 26], [-84, -700, 38, 58, 92], [66, -470, 32, 44, 38], [68, -540, 30, 60, 34], [68, -640, 34, 40, 72], [70, -725, 40, 62, 98], [72, -430, 34, 26, 30], [-84, -420, 44, 40, 30]]) B.push([x, y, 0, w, d, h, .5, .3]);
    for (let i = 0; i < 90; i++) { const x = -1500 + r() * 3000, y = -1500 - r() * 1300; if (this.H(x, y) > 14) continue; B.push([x, y, 0, 26 + r() * 20, 26 + r() * 20, 60 + r() * 150, .4, r()]); }
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, .5); const mat = cityMaterial(), pal = [[.52, .49, .44], [.60, .58, .54], [.42, .40, .38], [.36, .22, .17], [.30, .35, .40], [.66, .64, .60]]; const m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (const S of cells(B, 900)) { const m = new THREE.InstancedMesh(g, mat, S.length); S.forEach((b, i) => { m4.makeScale(b[3], b[4], b[5]).setPosition(b[0], b[1], b[2]); m.setMatrixAt(i, m4); const p = pal[(b[5] > 60 ? [1, 4, 4, 5] : [0, 1, 2, 3, 5])[b[7] * (b[5] > 60 ? 4 : 5) | 0]]; m.setColorAt(i, c.setRGB(...p)); }); m.computeBoundingSphere(); M.add(m); }
    // 청와대 본관(개략)과 남산 서울타워(개략)
    const b = new GB(), bx = -195, by = 868, bz = this.H(-195, 868) - .5; b.box(bx - 60, bx + 60, by - 40, by + 36, bz - 22, bz + .4, 'grass', [255, 255, 255], .2); for (const [x, w, d, h] of [[0, 52, 26, 11], [-44, 24, 16, 6.5], [44, 24, 16, 6.5]]) { b.box(bx + x - w / 2 + 3, bx + x + w / 2 - 3, by - d / 2 + 3, by + d / 2 - 3, bz, bz + h, 'plain', [236, 230, 216], .3); roofG(b, bx + x - w / 2, bx + x + w / 2, by - d / 2, by + d / 2, bz + h, d * .30, 'tile', [150, 205, 255], .55); }
    const tz = this.H(990, -3095) - 2; b.box(983, 997, -3102, -3088, tz, tz + 60, 'plain', [215, 215, 215]); b.box(974, 1006, -3111, -3079, tz + 118, tz + 142, 'plain', [225, 225, 230]); b.box(985, 995, -3100, -3090, tz + 60, tz + 118, 'plain', [215, 215, 215]); b.box(988, 992, -3097, -3093, tz + 142, tz + 226, 'plain', [200, 120, 110]); const bm = new THREE.Mesh(b.geo(), this.gen); bm.frustumCulled = false; M.add(bm);
    this.tower = glows([990, -3095, tz + 130, 990, -3095, tz + 90, 990, -3095, tz + 180], 0x66b8ff, 170); M.add(this.tower);
    // 자동차
    const n = this.q.cars, cg = new GB(); cg.box(-2.2, 2.2, -.9, .9, .35, .95, 'plain', [255, 255, 255]); cg.box(-1.2, 1.3, -.8, .8, .95, 1.45, 'plain', [40, 44, 50]); this.cars = new THREE.InstancedMesh(cg.geo(), this.gen, n); this.cars.frustumCulled = false; const lanes = [[0, -366, 1], [0, -370, 1], [0, -373.5, 1], [0, -382, -1], [0, -386, -1], [0, -390, -1], [1, 8, -1], [1, 12, -1], [1, 18, -1], [1, 30, 1], [1, 36, 1], [1, 42, 1]]; this.carD = Array.from({ length: n }, (_, i) => ({ l: lanes[i % lanes.length], p: r(), v: 9 + r() * 5 })); this.carL = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6).map((_, i) => [1, .93, .8, 1, .06, .03][i % 6]), 3)), new THREE.PointsMaterial({ size: 2.6, map: glows.t, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.carL.frustumCulled = false; const pc = [[230, 230, 230], [40, 42, 46], [150, 152, 156], [120, 26, 22], [34, 54, 96]]; for (let i = 0; i < n; i++) this.cars.setColorAt(i, c.setRGB(...pc[i % 5].map(v => (v / 255) ** 2.2))); M.add(this.cars, this.carL);
  }
  updateLod(x, y, z = 0) { const k = this.q.lod ?? 1; for (const G of [this.both, this[this.era]]) for (const m of G.children) { const u = m.userData; if (!u.n) continue; const d = u.d = Math.max(0, Math.hypot(x - u.x, y - u.y, z) - u.r * .8), t = u.l, l = u.n[3] !== undefined && d > (t > 3 ? 160 : 172) * k * 1.1 ? 4 : u.n[3] !== undefined && d > (t > 2 ? 74 : 80) * k * 1.1 ? 3 : d > (t > 1 ? 105 : 115) * k * (u.n[3] !== undefined ? .6 : 1) ? 2 : d > (t > 0 ? 42 : 50) * k ? 1 : 0; u.l = l; m.geometry.setDrawRange(0, u.n[l]); } }
  updateCars(dt) { if (this.era !== 'modern') return; const m = new THREE.Matrix4(), P = this.carL.geometry.attributes.position.array; this.carD.forEach((c, i) => { const [v, o, s] = c.l, L = v ? 900 : 1500; c.p = (c.p + c.v * dt / L) % 1; const t = (c.p - .5) * L * s, x = v ? o : t, y = v ? -396 - (c.p * s < 0 ? 0 : 0) - (s > 0 ? (1 - c.p) : c.p) * L : o, a = v ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI), ca = Math.cos(a), sa = Math.sin(a); m.makeRotationZ(a).setPosition(x, y, .02); this.cars.setMatrixAt(i, m); P.set([x + ca * 2.3, y + sa * 2.3, .75, x - ca * 2.3, y - sa * 2.3, .8], i * 6); }); this.cars.instanceMatrix.needsUpdate = true; this.carL.geometry.attributes.position.needsUpdate = true; }
  lampObjects() {
    for (const e of ['past', 'modern']) { const L = rows(this.lamps[e], 3), b = new GB(), e2 = new THREE.MeshBasicMaterial({ color: 0xffffff }), F = L.map((l, i) => [l[0], l[1], l[2], 1, i * 1.7, 0]); let eg, pts;
      if (e === 'past') { b.box(-.035, .035, -.035, .035, 0, 2.15, 'plain', [70, 45, 32]); b.box(-.035, .42, -.025, .025, 2.08, 2.15, 'plain', [70, 45, 32]); b.box(-.2, .2, -.2, .2, 0, .10, 'plain', [150, 145, 135]); eg = new THREE.CylinderGeometry(.13, .13, .36, 10, 3); eg.rotateX(Math.PI / 2); eg.translate(.36, 0, 1.78); const c = [], z = eg.attributes.position; for (let i = 0; i < z.count; i++) { const t = z.getZ(i); c.push(...(t > 1.9 ? [1, .16, .08] : t < 1.68 ? [.10, .22, .75] : [1, .82, .55])); } eg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); e2.vertexColors = true; pts = L.flatMap((l, i) => { const a = i * 1.7; return [l[0] + Math.cos(a) * .36, l[1] + Math.sin(a) * .36, l[2] + 1.78]; }); }
      else { b.box(-.07, .07, -.07, .07, 0, .80, 'plain', [70, 66, 62]); b.box(-.10, .10, -.10, .10, .94, .99, 'plain', [60, 56, 52]); eg = new THREE.BoxGeometry(.12, .12, .13); eg.translate(0, 0, .87); pts = L.flatMap(l => [l[0], l[1], l[2] + .87]); }
      const p = inst(b.geo(), this.gen, F), g = inst(eg, e2, F); p.castShadow = true; const s = glows(pts, e === 'past' ? 0xff8a3c : 0xffb870, e === 'past' ? 2.3 : 1.7); this[e].add(p, g, s); this.fx.push({ e, g: e2, s }); }
  }
  lights() { this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = this.q.shadow > 0; const s = this.sun.shadow; s.mapSize.setScalar(this.q.shadow || 512); const R = this.R = this.q.shR; Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 520 }); s.bias = -.0005; s.normalBias = .05; this.scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(this.hemi); this.scene.fog = new THREE.FogExp2(0xffffff, .0003); }
  setEra(e) { this.era = e; const m = e === 'modern'; this.past.visible = !m; this.modern.visible = m; U.uEra.value = m ? 1 : 0; U.uLm.value = this.lm[e]; this.terrainColor(m); this.setTime(this.h ?? 10); }
  dayAt(h) { const a = h >= 6 && h < 18.6 ? Math.PI * (h - 6) / 12.6 : Math.PI + Math.PI * ((h - 18.6 + 24) % 24) / 11.4, t = Math.min(1, Math.max(0, (V3(Math.cos(a), -Math.sin(a) * .62, Math.sin(a) * .80).normalize().y + .10) / .35)); return t * t * (3 - 2 * t); } // 그 시각의 밝기(0 밤 ~ 1 낮)
  setTime(h) {
    this.h = h; const day = h >= 6 && h < 18.6, a = day ? Math.PI * (h - 6) / 12.6 : Math.PI + Math.PI * ((h - 18.6 + 24) % 24) / 11.4, sd = V3(Math.cos(a), -Math.sin(a) * .62, Math.sin(a) * .80).normalize(), sz = sd.y, ss = (x, y, v) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t); };
    const D = ss(-.10, .25, sz), N = 1 - ss(-.20, .02, sz), dusk = Math.exp(-((sz - .02) ** 2) / .018), mod = this.era === 'modern', C = (a, b, t) => a.clone().lerp(b, t), c = (r, g, b) => new THREE.Color(r, g, b), sk = this.sky.material.uniforms;
    let zen = C(c(.006, .011, .030), c(.115, .27, .62), D), hor = C(mod ? c(.050, .044, .052) : c(.014, .021, .042), c(.62, .74, .88), D); zen.lerp(c(.16, .17, .36), dusk * .55); hor.lerp(c(.98, .50, .26), dusk * .72); sk.zen.value = zen; sk.hor.value = hor; sk.sun.value.copy(sd); const moon = V3(.45, -.62, .58).normalize(); sk.moon.value.copy(moon); const sc = C(c(1, .48, .20), c(1, .90, .76), ss(.02, .42, sz)); sk.sunC.value = sc; sk.glow.value = mod ? N : 0; sk.cl.value = .35 + .65 * D;
    U.uNight.value = N; U.uSun.value.copy(sd); const on = 1 - ss(-.05, .10, sz); U.uOn.value = on; U.uMod.value = mod ? on * 2.9 : 0; U.uPast.value = mod ? 0 : on * 2.1; U.uWin.value.set(on * (mod ? .55 : 1.0), mod ? .62 : -.06);
    const L = this.sun; if (sz > -.03) { L.color.copy(sc); L.intensity = 4.3 * ss(-.02, .22, sz); this.ld = sd.clone(); if (this.ld.y < .07) { this.ld.y = .07; this.ld.normalize(); } } else { L.color.setRGB(.55, .70, 1); L.intensity = .42 * N; this.ld = moon; }
    this.hemi.color.copy(C(c(.10, .15, .30), c(.62, .78, 1.0), D)).lerp(c(.75, .55, .55), dusk * .4); this.hemi.groundColor.copy(C(c(.05, .06, .09), c(.62, .52, .40), D)); this.hemi.intensity = .95 + 1.35 * D + .35 * dusk; const f = this.scene.fog; f.color.copy(hor).lerp(zen, .12); f.density = .00016 + .00007 * N + .00008 * dusk; this.exposure = 1.0 + .22 * N; this.bloom = .16 + .42 * on; this.on = on; this.day = D; this.night = N; if (this.ponds) for (const p of this.ponds) p.material.uniforms.amb.value.copy(hor); if (this.tower) this.tower.material.opacity = on; if (this.carL) this.carL.material.opacity = on; if (this.blob) this.blob.material.opacity = .25 + .35 * D;
    for (const x of this.fx) { x.g.color.setScalar(x.e === 'past' ? .55 + 2.6 * on : .45 + 3.4 * on); x.s.material.opacity = on * .75; x.s.visible = on > .02; } this.dirty = true;
  }
  // 하늘에서는 그림자가 닿는 넓이를 넓힌다
  shadeR(k) { const R = this.q.shR * k; if (R === this.R) return; this.R = R; const c = this.sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); }
  followSun(p) { const s = this.sun, t = 2 * this.R / (this.q.shadow || 512), g = this._g ||= new THREE.Object3D(); g.position.set(0, 0, 0); g.lookAt(this.ld); g.updateMatrixWorld(); const inv = g.matrixWorld.clone().invert(), v = p.clone().applyMatrix4(inv); v.x = Math.round(v.x / t) * t; v.y = Math.round(v.y / t) * t; v.applyMatrix4(g.matrixWorld); s.target.position.copy(v); s.position.copy(v).addScaledVector(this.ld, 260); s.target.updateMatrixWorld(); }
  // ---------------- 충돌
  cell(x, y) { const w = this.W, i = Math.floor((x - w.x0) / w.c), j = Math.floor((y - w.y0) / w.c); return i < 0 || j < 0 || i >= w.nx || j >= w.ny ? -1 : i * w.ny + j; }
  raw(x, y) { const k = this.cell(x, y); return k < 0 ? 0 : this.walk[this.era].v[k]; }
  // z를 주면 낮은 장애물의 윗면도 바닥으로 친다(뛰어올랐을 때)
  ht(x, y, z) { const k = this.cell(x, y); if (k < 0) return null; const v = this.walk[this.era].v[k]; if (v >= 4) return (v - 4) * .02 - .1; if (z !== undefined) { const q = this.low[this.era].v[k]; if (q) { const h = (q - 4) * .02 - .1; if (z >= h - .12) return h; } } return null; }
  step(x0, y0, x1, y1, z, up = .52) { // 한 칸 이내 이동이 가능한가
    const w = this.W, i0 = Math.floor((x0 - w.x0) / w.c), j0 = Math.floor((y0 - w.y0) / w.c), i1 = Math.floor((x1 - w.x0) / w.c), j1 = Math.floor((y1 - w.y0) / w.c), h = this.ht(x1, y1, z); if (h === null || h - z > up || z - h > this.drop) return false; const e = this.walk[this.era].e, le = this.low[this.era].e, over = q => q && z >= Math.max(h, this.ht(x0, y0, z) ?? h) + (q - 1) * .2 + .02; let k; if (i0 !== i1 && e[k = Math.min(i0, i1) * w.ny + j0] & 1 && !over(le[k] & 15)) return false; if (j0 !== j1 && e[k = i1 * w.ny + Math.min(j0, j1)] & 2 && !over(le[k] >> 4)) return false; return true;
  }
  fits(x, y, z, r) { if (this.ht(x, y, z) === null) return false; for (let k = 0; k < 8; k++) { const a = k * .7854, c = Math.cos(a), s = Math.sin(a); if (!this.step(x, y, x + c * r * .55, y + s * r * .55, z) || !this.step(x + c * r * .55, y + s * r * .55, x + c * r, y + s * r, z)) return false; } return true; }
  nearest(x, y, r = .4) { for (let d = 0; d < 60; d += .3) for (let k = 0, n = Math.max(1, Math.ceil(d * 8)); k < n; k++) { const a = k / n * 6.2832, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, h = this.ht(X, Y); if (h !== null && this.fits(X, Y, h, r)) return [X, Y, h]; } return [x, y, 0]; }
  sight(x0, y0, x1, y1) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / .15)); let bad = 0; const w = this.W, e = this.walk[this.era].e; let px = x0, py = y0; for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, v = this.raw(x, y); if (v === 0) { if (++bad > 3) return L * Math.max(0, i - 5) / n; } else bad = 0; const a = this.cell(px, py), b = this.cell(x, y); if (a !== b && a >= 0 && b >= 0) { const i0 = Math.floor(a / w.ny), i1 = Math.floor(b / w.ny), j0 = a % w.ny, j1 = b % w.ny; if ((i0 !== i1 && e[Math.min(i0, i1) * w.ny + j0] & 1) || (j0 !== j1 && e[i1 * w.ny + Math.min(j0, j1)] & 2)) return L * Math.max(0, i - 2) / n; } px = x; py = y; } return L; }
}
