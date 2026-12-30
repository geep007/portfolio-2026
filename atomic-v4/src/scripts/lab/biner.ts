// The carabiner, its rope and its light, made in the browser.
// Units: 1 = 100 mm. X runs along the rope, Y up, Z to the viewer.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import data from "../../data/lab/biner.json";

const N = data.w.length;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v: number) => (v = clamp(v), v * v * (3 - 2 * v));
/** Frame-rate independent ease towards a target. No overshoot. */
export const ease = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

export const centre = Array.from({ length: N }, (_, i) => V(data.p[i * 2], data.p[i * 2 + 1], 0));
const tangent = centre.map((_, i) => centre[Math.min(i + 1, N - 1)].clone().sub(centre[Math.max(i - 1, 0)]).normalize());

/* Everything one material can do, switched on by each experiment. */
export const makeFx = () => ({
  uInv: { value: new THREE.Matrix4() }, // page of the drawing: the group the parts live in
  uLoad: { value: 0 }, // 0..1, how hard the rope pulls
  uBands: { value: 0 }, // stress bands on or off
  uDraw: { value: V(9, 9, 0) }, // where the drawing shows: x, y, radius
  uDrawOn: { value: 0 },
  uWipe: { value: 99 }, // everything above this height is drawing
  uOpenAt: { value: 0.5 },
  uOpenW: { value: 0.2 },
  uOpen: { value: 0 },
  uOrangeOn: { value: 0 },
  uInk: { value: new THREE.Color("#1a2ef2") },
  uHot: { value: new THREE.Color("#ff4a1c") },
});
export type Fx = ReturnType<typeof makeFx>;

const VERT_HEAD = /* glsl */ `
  attribute vec3 aC; attribute vec3 aT; attribute vec4 aS; attribute float aCap;
  uniform float uOpenAt,uOpenW,uOpen; uniform mat4 uInv;
  varying vec4 vS; varying float vCap, vOr; varying vec3 vP; varying vec2 vQ;
`;
const FRAG_HEAD = /* glsl */ `
  uniform float uWipe,uLoad,uBands,uDrawOn,uOrangeOn; uniform vec3 uDraw,uInk,uHot;
  varying vec4 vS; varying float vCap, vOr; varying vec3 vP; varying vec2 vQ;
  // one hairline per unit of v, about w pixels wide at any distance
  float hair(float v,float w){float d=fwidth(v);float k=smoothstep(.9,.35,d);return k*(1.-smoothstep(w*.5-.5,w*.5+.5,abs(fract(v-.5)-.5)/max(d,1e-5)));}
  float wob(vec2 p){return sin(p.x*9.+1.3*sin(p.y*7.))*.5+sin(p.y*11.+1.7*sin(p.x*5.))*.5;}
  float drawMask(){float d=length(vP.xy-uDraw.xy)+.018*wob(vP.xy*1.3);float wp=smoothstep(uWipe-.012,uWipe+.012,vP.y+.03*wob(vP.xy*.8)); return uDrawOn*max(wp,1.-smoothstep(uDraw.z-.012,uDraw.z+.012,d));}
`;

type Kind = "body" | "gate" | "rope" | "toy" | "part";
export function fxMaterial(p: THREE.MeshPhysicalMaterialParameters, fx: Fx, kind: Kind) {
  const m = new THREE.MeshPhysicalMaterial(p);
  m.defines = { ...m.defines, ["K_" + kind.toUpperCase()]: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fx);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace("#include <beginnormal_vertex>", /* glsl */ `#include <beginnormal_vertex>
      #ifdef K_BODY
        float o=uOpen*exp(-pow((aS.x-uOpenAt)/uOpenW,2.)), tl=(aC.z>.5?1.35:1.02)*o, tc=cos(tl), ts=sin(tl);
        { float nl=dot(objectNormal,aT), nz=objectNormal.z; objectNormal+=aT*(nl*tc+nz*ts-nl); objectNormal.z+=nz*tc-nl*ts-nz; }
      #endif`).replace(
      "#include <begin_vertex>",
      /* glsl */ `
      vec3 transformed=position; vS=aS; vOr=0.; vCap=aCap; vQ=vec2(0.);
      #ifdef K_BODY
        vec3 cc=vec3(aC.xy,0.), rel=position-cc; float al=dot(rel,aT);
        vec3 nn=vec3(-aT.y,aT.x,0.);
        if(aC.z>.5&&dot(rel,rel)>1e-4){ // the orange is round once it's out
          vec2 qq=vec2(dot(rel,nn),rel.z); vec2 rd=normalize(qq)*aS.w*.98; qq=mix(qq,rd,smoothstep(.3,.7,o)); rel=nn*qq.x+aT*al+vec3(0.,0.,qq.y);
        }
        vQ=vec2(dot(rel,nn),rel.z)/max(aS.w,.001);
        // each slice thins, then turns its face to you like a page
        float l1=al*(1.-.62*o), z1=rel.z*(1.+.06*o);
        transformed=cc+nn*dot(rel,nn)*(1.+.10*o)+aT*(l1*tc+z1*ts)+vec3(0.,0.,z1*tc-l1*ts);
        vOr=aC.z; if(aC.z>.5)transformed+=nn*.15*smoothstep(.45,.95,o)+vec3(0.,0.,.03*o);
        if(aCap>.5&&o<.02)transformed=cc; // closed: tuck the faces away
      #endif
      #ifdef K_ROPE
        vQ=uv;
      #endif
      #ifdef K_PART
        vQ=position.xy;
      #endif
      vP=(uInv*modelMatrix*vec4(transformed,1.)).xyz;`,
    );
    s.fragmentShader = FRAG_HEAD + s.fragmentShader;
    // capped faces: one flat ink, with the section drawn on it
    s.fragmentShader = s.fragmentShader.replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      float capMask=0.; vec3 capCol=uInk;
      #ifdef K_BODY
        capMask=step(.5,vCap); if(vOr>.5&&uOrangeOn>.5&&vCap<.5){capMask=1.;capCol=vec3(.98,.42,.02);}
        if(vCap>1.5){ // one slice is an orange
          float r=length(vQ),a=atan(vQ.y,vQ.x);
          float seg=abs(fract(a/6.2832*10.)-.5)*2.;
          float pulp=smoothstep(.86,.82,r)*smoothstep(.09,.13,r)*smoothstep(.0,.10,(1.-seg)*r-.015);
          float cells=.5+.5*sin(a*60.+sin(r*30.)*2.)*sin(r*26.);
          capCol=mix(vec3(1.,.93,.78),mix(vec3(1.,.50,.06),vec3(1.,.63,.16),cells),pulp);
          capCol=mix(capCol,vec3(.98,.42,.02),smoothstep(.93,.95,r));
        }
      #endif`,
    );
    // flat faces are milled slightly domed, so light rolls over them instead of going flat
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
      #ifdef DOME
        { float f=smoothstep(.8,.97,normal.z); normal=normalize(normal+vec3((vQ-DOME_AT)*DOME*f,0.)); }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `
      #ifdef K_BODY
        // Stress worked out along the bent body (beam formula): pulled is blue, squeezed is orange.
        float st=(vS.y+vS.z*clamp(vQ.x,-1.,1.))*uLoad;
        float thick=pow(max(0.,1.-pow(abs(vQ.x),2.7)),.37);
        float ord=abs(st)*thick*6.2;
        float dv=fwidth(ord);
        float band=.5-.5*cos(6.28318*ord); band=mix(smoothstep(.18,.82,band),.45,smoothstep(.25,.6,dv));
        vec3 ink=mix(uInk,uHot,smoothstep(-.004,.004,-st));
        float amt=uBands*band*smoothstep(.02,.3,ord)*(1.-capMask);
        vec3 spec=totalSpecular; float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
        outgoingLight=(outgoingLight-spec)*mix(vec3(1.),ink*.94+.03,amt*.96)*mix(vec3(1.),vec3(.62,.66,.8),fr*uBands)+spec;
        outgoingLight=mix(outgoingLight,capCol,capMask);
      #endif
      float dm=drawMask();
      if(dm>.001){
        vec3 vn=normalize(vViewPosition); float nv=abs(dot(normalize(vNormal),vn));
        float edge=1.-smoothstep(1.,2.4,nv/max(fwidth(nv),1e-4)*.9);
        edge=max(edge,1.-smoothstep(.10,.2,nv));
        float ln=0.;
        #ifdef K_BODY
          ln=max(hair(vS.x*96.,1.)*.62, hair(atan(vQ.y,vQ.x)/6.28318*12.,1.)*.4);
        #endif
        #ifdef K_GATE
          ln=max(hair(vS.x,1.)*.5,hair(vS.y,1.)*.6);
        #endif
        #ifdef K_ROPE
          float a=vQ.x*8.,b=vQ.y*8.; ln=max(hair(a+b,1.),hair(a-b,1.))*.6;
        #endif
        #ifdef K_TOY
          ln=max(hair(vP.y*46.,1.),0.)*.6;
        #endif
        vec3 dc=mix(vec3(1.),uInk,max(edge,ln));
        outgoingLight=mix(outgoingLight,dc,dm);
      }
      #ifdef K_TOY
        #ifdef ONLY_DRAWN
          if(dm<.5)discard;
        #endif
      #endif
      #include <opaque_fragment>`,
    );
  };
  return m;
}

/** Real drawn edges for a part. They only show where the drawing shows. */
export function edges(g: THREE.BufferGeometry, fx: Fx, angle = 24, alpha = 1) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...fx, uA: { value: alpha } } as never,
    vertexShader: "uniform mat4 uInv; varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.); vP=(uInv*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z-=.00022*gl_Position.w;}",
    fragmentShader: FRAG_HEAD.replace("varying vec4 vS; varying float vCap, vOr; varying vec3 vP; varying vec2 vQ;", "uniform float uA; varying vec3 vP;") + "void main(){float d=drawMask(); if(d<.02)discard; gl_FragColor=vec4(uInk,d*uA); \n#include <colorspace_fragment>\n}" });
  return new THREE.LineSegments(new THREE.EdgesGeometry(g, angle), m);
}

function sprofile(k: number, K: number) {
  const t = (k / K) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / 2.7;
  return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e] as const;
}

/** The bent body, already cut into slices that sit exactly together. */
export function bodyGeometry(slices = 72, rings = 5, K = 56) {
  const pos: number[] = [], nor: number[] = [], aC: number[] = [], aT: number[] = [], aS: number[] = [], aCap: number[] = [], idx: number[] = [];
  const at = (s: number) => {
    const f = clamp(s) * (N - 1), i = Math.min(Math.floor(f), N - 2), u = f - i;
    const mix = (a: number[]) => a[i] * (1 - u) + a[i + 1] * u;
    return { c: centre[i].clone().lerp(centre[i + 1], u), t: tangent[i].clone().lerp(tangent[i + 1], u).normalize(), w: mix(data.w), n: mix(data.n), m: mix(data.m) };
  };
  const ring = (s: number) => {
    const { c, t, w } = at(s), n = V(-t.y, t.x), dep = Math.exp(-(((s - 0.52) / 0.2) ** 6));
    return Array.from({ length: K }, (_, k) => {
      const [a, b] = sprofile(k, K), ang = Math.atan2(b, a);
      const g = Math.exp(-(((Math.abs(Math.abs(ang) - Math.PI / 2)) / 0.42) ** 4));
      return c.clone().addScaledVector(n, a * w).add(V(0, 0, b * (1 - 0.26 * dep * g) * w * 1.02));
    });
  };
  const e = 0.0012, uOrange = (j: number) => (j === Math.round(slices * 0.6) ? 1 : 0);
  for (let j = 0; j < slices; j++) {
    const mid = at((j + 0.5) / slices), base = pos.length / 3;
    const push = (p: THREE.Vector3, n: THREE.Vector3, s: ReturnType<typeof at>, sv: number, cap: number) => {
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
      aC.push(mid.c.x, mid.c.y, uOrange(j)); aT.push(mid.t.x, mid.t.y, 0); aS.push(cap ? (j + 0.5) / slices : sv, s.n, s.m, s.w); aCap.push(cap);
    };
    for (let r = 0; r < rings; r++) {
      const s = (j + r / (rings - 1)) / slices, P = ring(s), A = ring(Math.max(0, s - e)), B = ring(Math.min(1, s + e)), a = at(s);
      P.forEach((p, k) => {
        const du = P[(k + 1) % K].clone().sub(P[(k + K - 1) % K]), n = du.cross(B[k].clone().sub(A[k])).normalize();
        if (n.dot(p.clone().sub(a.c)) < 0) n.negate();
        push(p, n, a, s, 0);
      });
    }
    for (let r = 0; r < rings - 1; r++) for (let k = 0; k < K; k++) {
      const a = base + r * K + k, b = base + r * K + ((k + 1) % K), c = a + K, d = b + K;
      idx.push(a, b, c, b, d, c);
    }
    for (const side of [0, 1]) {
      const s = (j + side) / slices, a = at(s), n = a.t.clone().multiplyScalar(side ? 1 : -1), b0 = pos.length / 3, cap = j === Math.round(slices * 0.6) ? 2 : 1;
      push(a.c, n, a, s, cap);
      ring(s).forEach((p) => push(p, n, a, s, cap));
      for (let k = 0; k < K; k++) {
        const p = b0 + 1 + k, q = b0 + 1 + ((k + 1) % K);
        side ? idx.push(b0, q, p) : idx.push(b0, p, q);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const set = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  set("position", pos, 3); set("normal", nor, 3); set("aC", aC, 3); set("aT", aT, 3); set("aS", aS, 4); set("aCap", aCap, 1);
  g.setIndex(idx);
  return g;
}

export function dressed(g: THREE.BufferGeometry, ru = 24, rv = 6) {
  const n = g.attributes.position.count, uv = g.attributes.uv, s = new Float32Array(n * 4);
  if (uv) for (let i = 0; i < n; i++) { s[i * 4] = uv.getX(i) * ru; s[i * 4 + 1] = uv.getY(i) * rv; }
  g.setAttribute("aS", new THREE.BufferAttribute(s, 4));
  g.setAttribute("aC", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("aT", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("aCap", new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}

/* Studio light: a white room with a few dark boards, so metal has something
   to reflect and still sits on a white page. */
export function studio(renderer: THREE.WebGLRenderer, front = false) {
  const s = new THREE.Scene();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, v: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.62, 0.64), side: THREE.BackSide })));
  box(12, 5, 0.1, 0, 9, 3, 5.2); // overhead
  box(3, 9, 0.1, -9, 2, 5, 2.6); // left window
  box(1.6, 8, 0.1, 9, 1, 5, 2.0); // right strip
  if (!front) box(16, 1.6, 0.1, 0, 4.2, 9, 0.04); // dark boards
  box(16, 2.6, 0.1, 0, -5, 8, 0.03);
  if (front) { box(7, 7, 0.1, -4.5, 4, 9.5, 0.98); box(3, 8, 0.1, 6.5, -1, 8, 0.1); } else box(1.6, 12, 0.1, 5, 0, 9, 0.05);
  box(14, 5, 0.1, 0, -10, 0, 0.55);
  box(10, 10, 0.1, 0, 0, -12, 0.25);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, front ? 0.03 : 0.012).texture;
  pm.dispose();
  return t;
}

export type Biner = { group: THREE.Group; sleeve: THREE.Group; fx: Fx; parts: THREE.Group };

export function biner(fx: Fx, look: "metal" | "resin" = "metal"): Biner {
  const group = new THREE.Group(), parts = new THREE.Group();
  const resin = look === "resin";
  const body = fxMaterial(resin
    ? { color: 0xffffff, roughness: 0.03, metalness: 0, transmission: 1, ior: 1.42, thickness: 0.09, attenuationColor: new THREE.Color("#dfe6ff"), attenuationDistance: 0.35, specularIntensity: 1, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0.02 }
    : { color: 0xd4d3d1, roughness: 0.2, metalness: 1 }, fx, "body");
  const steel = fxMaterial({ color: 0xc4c3c1, roughness: 0.18, metalness: 1 }, fx, "gate");
  const alu = fxMaterial({ color: 0xd4d3d1, roughness: 0.22, metalness: 1 }, fx, "gate");
  const red = fxMaterial({ color: 0xff3a08, roughness: 0.27, metalness: 0.82 }, fx, "gate");
  group.add(new THREE.Mesh(bodyGeometry(), body), parts);

  const a = V(0.36, 0.135), b = V(-0.27, 0.275), d = b.clone().sub(a), L = d.length();
  parts.position.copy(a);
  parts.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  const cyl = (s0: number, s1: number, prof: number[][], m: THREE.Material, to: THREE.Object3D = parts) => {
    const pts: THREE.Vector2[] = [];
    // doubled corner points keep machined edges crisp
    prof.forEach(([r, z], i) => { const p = new THREE.Vector2(r, s0 + (s1 - s0) * z); pts.push(p); });
    const g = new THREE.LatheGeometry(pts, 72);
    const o = new THREE.Mesh(dressed(g, 24, Math.max(4, Math.round((s1 - s0) * 60))), m);
    to.add(o); return o;
  };
  const cap = (r: number, e: number, k: number) => [[0, 0], [r - e, 0], [r - e * 0.3, k * 0.3], [r, k], [r, 1 - k], [r - e * 0.3, 1 - k * 0.3], [r - e, 1], [0, 1]];
  cyl(0, L - 0.005, cap(0.04, 0.005, 0.01), steel);
  cyl(L - 0.065, L + 0.028, cap(0.061, 0.007, 0.07), alu);
  cyl(-0.045, 0.07, cap(0.061, 0.007, 0.06), alu);
  const sleeve = new THREE.Group(); parts.add(sleeve);
  const prof: number[][] = [[0.041, 0], [0.05, 0], [0.055, 0.02]];
  for (let i = 0; i < 13; i++) { const z = 0.12 + (i / 13) * 0.5; prof.push([0.0585, z], [0.0585, z + 0.018], [0.0535, z + 0.022], [0.0535, z + 0.036]); }
  prof.push([0.056, 0.64], [0.056, 0.68], [0.052, 0.685], [0.052, 0.71], [0.056, 0.715], [0.056, 0.97], [0.05, 1], [0.041, 1]);
  cyl(L * 0.4, L * 0.8, prof, red, sleeve);
  // a small milled flat, so you can see the sleeve turn
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(dressed(new THREE.BoxGeometry(0.007, L * 0.075, 0.004)), red), t = (i / 12) * Math.PI * 2;
    m.position.set(Math.sin(t) * 0.0562, L * 0.735, Math.cos(t) * 0.0562); m.rotation.y = t; sleeve.add(m);
  }
  for (let i = 0; i < 7; i++) { const z = L * 0.83 + (i / 6) * L * 0.09; cyl(z, z + 0.0075, [[0, 0], [0.041, 0], [0.0455, 0.5], [0.041, 1], [0, 1]], steel); }
  const pin = new THREE.Mesh(dressed(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 40)), steel);
  pin.position.set(0, 0.012, 0); pin.rotation.x = Math.PI / 2; parts.add(pin);
  return { group, sleeve, fx, parts };
}

/* Rope ------------------------------------------------------------------- */
let ropeTex: [THREE.Texture, THREE.Texture] | undefined;
const TILE = 0.292; // length of one repeat of the braid
export function ropeMaterial(fx: Fx) {
  if (!ropeTex) {
    const l = new THREE.TextureLoader(), t = l.load("/lab/rope.webp"), b = l.load("/lab/rope-bump.webp");
    for (const x of [t, b]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; }
    t.colorSpace = THREE.SRGBColorSpace; ropeTex = [t, b];
  }
  return fxMaterial({ map: ropeTex[0], bumpMap: ropeTex[1], bumpScale: 1.6, roughness: 0.86, metalness: 0, sheen: 0.3, sheenColor: new THREE.Color("#ffffff"), envMapIntensity: 1.35 }, fx, "rope");
}

/** A tube whose centreline can be rewritten every frame. */
export class Rope {
  mesh: THREE.Mesh; shift = 0;
  private pos: Float32Array; private nor: Float32Array; private uv: Float32Array;
  constructor(public n: number, public r: number, mat: THREE.Material, private K = 18) {
    const c = n * (K + 1), g = new THREE.BufferGeometry(), idx: number[] = [];
    this.pos = new Float32Array(c * 3); this.nor = new Float32Array(c * 3); this.uv = new Float32Array(c * 2);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + 1, d = a + K + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    g.setIndex(idx); dressed(g); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  set(P: THREE.Vector3[]) {
    const { n, r, K, pos, nor, uv } = this; let L = this.shift; const t = V(), u = V(0, 0, 1), b = V();
    u.set(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const p = P[i];
      t.copy(P[Math.min(i + 1, n - 1)]).sub(P[Math.max(i - 1, 0)]).normalize();
      // parallel transport, so the braid never twists at the bend
      u.addScaledVector(t, -u.dot(t)).normalize(); b.crossVectors(t, u);
      if (i) L += p.distanceTo(P[i - 1]);
      for (let k = 0; k <= K; k++) {
        const a = (k / K) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = i * (K + 1) + k;
        const nx = u.x * c + b.x * s, ny = u.y * c + b.y * s, nz = u.z * c + b.z * s;
        nor[q * 3] = nx; nor[q * 3 + 1] = ny; nor[q * 3 + 2] = nz;
        pos[q * 3] = p.x + nx * r; pos[q * 3 + 1] = p.y + ny * r; pos[q * 3 + 2] = p.z + nz * r;
        uv[q * 2] = k / K; uv[q * 2 + 1] = L / TILE;
      }
    }
    for (const a of ["position", "normal", "uv"]) (this.mesh.geometry.attributes[a] as THREE.BufferAttribute).needsUpdate = true;
  }
}

/** Rope that comes in from one side, goes round the body and leaves again.
    `sag` is how far it hangs in the middle when nobody pulls. */
export function loopPath(side: -1 | 1, n: number, sag: number, far = 3.4) {
  const cx = side < 0 ? -0.39 : 0.4, y0 = side < 0 ? 0 : -0.05, R = 0.114, out: THREE.Vector3[] = [];
  const dir = side; // rope leaves towards this side; it wraps the body on the inside
  const long = Math.floor(n * 0.36), bend = n - long * 2;
  const hang = (u: number) => { const k = (u * u) / (u + 0.05); return y0 - sag * 4 * k * (1 - k); };
  for (let i = 0; i < long; i++) { const u = 1 - i / long, v = u ** 1.15; out.push(V(cx + dir * (0.06 + v * far), hang(v), R * (1 - 0.08 * Math.min(1, v * 12)))); }
  for (let i = 0; i < bend; i++) { const a = (i / (bend - 1)) * Math.PI; out.push(V(cx + dir * 0.06 - dir * Math.sin(a) * R * 1.02 - dir * 0.0, y0, Math.cos(a) * R)); }
  for (let i = 1; i <= long; i++) { const v = (i / long) ** 1.15; out.push(V(cx + dir * (0.06 + v * far), hang(v), -R * (1 - 0.08 * Math.min(1, v * 12)))); }
  return out;
}

/** Height of that rope's centreline at a given x. */
export function ropeY(side: -1 | 1, x: number, sag: number, far = 3.4) {
  const cx = (side < 0 ? -0.39 : 0.4) + side * 0.06, q = clamp(((x - cx) * side) / far), u = (q * q) / (q + 0.05);
  return (side < 0 ? 0 : -0.05) - sag * 4 * u * (1 - u);
}

/* Toys -------------------------------------------------------------------- */
const loader = new GLTFLoader();
export async function toy(name: string, fx: Fx, onlyDrawn = false) {
  const g = await loader.loadAsync(`/lab/${name}.glb`), o = g.scene, box = new THREE.Box3().setFromObject(o), c = box.getCenter(V()), s = box.getSize(V());
  o.position.sub(c); const w = new THREE.Group(); w.add(o); w.scale.setScalar(1 / Math.max(s.x, s.y, s.z));
  o.traverse((m) => {
    const q = m as THREE.Mesh; if (!q.isMesh) return;
    const src = q.material as THREE.MeshStandardMaterial;
    const nm = fxMaterial({ color: src.color, map: src.map, vertexColors: src.vertexColors, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.1 }, fx, "toy");
    if (onlyDrawn) nm.defines!.ONLY_DRAWN = 1;
    dressed(q.geometry); q.material = nm;
  });
  return w;
}

/* One stage: canvas, camera, light, a loop that only runs while it's seen. */
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(16, 1, 0.1, 40);
  px = 0; py = 0; over = false; down = false; w = 1; h = 1; t = 0; seen = false; last = 0; idle = 9;
  tick: (dt: number) => void = () => {}; layout: () => void = () => {};
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(public canvas: HTMLCanvasElement, public area: HTMLElement, opaque = false) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !opaque, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NoToneMapping;
    if (opaque) this.scene.background = new THREE.Color("#ffffff");
    this.scene.environment = studio(this.renderer);
    this.cam.position.set(0, 0, 9);
    new ResizeObserver(() => this.size()).observe(canvas);
    new IntersectionObserver(([e]) => { const was = this.seen; this.seen = e.isIntersecting; if (this.seen && !was) { this.last = performance.now(); requestAnimationFrame(this.loop); } }, { rootMargin: "80px" }).observe(canvas);
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); this.px = ((e.clientX - r.left) / r.width) * 2 - 1; this.py = 1 - ((e.clientY - r.top) / r.height) * 2; this.over = true; this.idle = 0; };
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerdown", (e) => { move(e); this.down = true; });
    addEventListener("pointerup", () => (this.down = false)); addEventListener("pointercancel", () => (this.down = false));
    area.addEventListener("pointerleave", () => (this.over = false));
  }
  /** Half the width and height of the world at z = 0. */
  get half() { const h = Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.position.z; return { x: h * this.cam.aspect, y: h }; }
  size() {
    const r = this.canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.w = r.width; this.h = r.height; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(r.width, r.height, false);
    this.cam.aspect = r.width / r.height; this.cam.updateProjectionMatrix(); this.layout(); this.draw(0);
  }
  /** Make this much of the world fit the canvas. */
  fit(w: number, h: number) { const t = Math.tan((this.cam.fov * Math.PI) / 360); this.cam.position.z = Math.max(h / 2 / t, w / 2 / t / this.cam.aspect); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); }
  draw(dt: number) { this.tick(dt); this.renderer.render(this.scene, this.cam); }
  loop = (now: number) => {
    if (!this.seen) return; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; this.idle += dt; this.draw(dt); requestAnimationFrame(this.loop);
  };
}
