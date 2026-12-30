// The river crossing: the duck takes a project from one bank to the other.
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { Rope, Stage, biner, clamp, dressed, ease, fxMaterial, makeFx, ropeMaterial, smooth, toy } from "./biner";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v), l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
}
const fbm = (x: number, y: number, z: number, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };

/** Small ripples that repeat without a seam. */
function ripples(n = 256) {
  const h = new Float32Array(n * n), waves = Array.from({ length: 46 }, (_, i) => { const k = 2 + Math.floor(hash(i, 1, 2) * 15), a = hash(i, 3, 4) * Math.PI * 2; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k * 1.7), hash(i, 5, 6) * 6.28, 1 / (k + 1)]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [a, b, p, m] of waves) v += Math.sin(((a * x + b * y) / n) * Math.PI * 2 + p) * m; h[y * n + x] = v; }
  const d = new Uint8Array(n * n * 4), at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = V((at(x - 1, y) - at(x + 1, y)) * 1.5, (at(x, y - 1) - at(x, y + 1)) * 1.5, 1).normalize(), i = (y * n + x) * 4; d[i] = v.x * 127 + 128; d[i + 1] = v.y * 127 + 128; d[i + 2] = v.z * 127 + 128; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

function rock(r: number, flat: number, seed: number, wide = 1) {
  const g = new THREE.IcosahedronGeometry(1, 24), p = g.attributes.position as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = fbm(v.x * 1.1 + seed, v.y * 1.1, v.z * 1.1 + seed, 3), m = fbm(v.x * 5 + seed, v.y * 5, v.z * 5, 4);
    const k = 0.78 + n * 0.5 + (m - 0.45) * 0.07; let y = v.y * k; y = y > flat ? flat + (y - flat) * 0.12 : y; // worn flat on top
    p.setXYZ(i, v.x * k * r * wide, y * r * 0.72, v.z * k * r);
    const s = fbm(v.x * 22 + seed, v.y * 22, v.z * 22, 3), wet = smooth((0.12 - y) / 0.12), b = (0.4 + (s - 0.45) * 0.42 + (m - 0.45) * 0.3) * (1 - 0.45 * wet); c.set([b, b * 0.985, b * 0.96], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g.computeVertexNormals(); return g;
}

export function crossing(el: HTMLElement) {
  const pin = el.querySelector<HTMLElement>("[data-pin]")!, steps = [...el.querySelectorAll<HTMLElement>("[data-step]")];
  const st = new Stage(el.querySelector("canvas")!, pin, true), fx = makeFx(), sc = st.scene; sc.fog = new THREE.Fog(0xffffff, 9, 22);
  const END = 3.05, stops = [-2.16, -1.08, 0, 1.08, 2.16], stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 1.25 });
  let small = false, camX = 0;
  st.cam.fov = 18; st.layout = () => { small = st.w < 760; st.fit(small ? 2.5 : 8.1, small ? 3.0 : 3.1); const D = st.cam.position.z, f = sc.fog as THREE.Fog; f.near = D + 0.5; f.far = D + 15; };
  const water = new Water(new THREE.PlaneGeometry(60, 40), { textureWidth: 1024, textureHeight: 512, waterNormals: ripples(), sunDirection: V(0.3, 0.8, 0.4).normalize(), sunColor: 0xffffff, waterColor: 0x1560e8, distortionScale: 0.5, fog: true });
  water.rotation.x = -Math.PI / 2; water.position.z = -7; (water.material as THREE.ShaderMaterial).uniforms.size.value = 12; sc.add(water);
  stops.forEach((x, i) => { const m = new THREE.Mesh(rock(0.3 + 0.04 * hash(i, 2, 1), 0.42, i * 3.7 + 1, 1.35), stone); m.position.set(x, -0.03, -0.55 - 0.16 * hash(i, 9, 1)); m.rotation.y = i * 1.3; sc.add(m); });
  for (const s of [-1, 1]) for (const [dx, z, r, sd] of [[0.35, -0.2, 0.72, 11], [1.15, -0.7, 0.95, 17], [0.95, 0.45, 0.6, 23], [0.02, 0.35, 0.3, 31], [1.9, -1.4, 1.1, 41]]) { const m = new THREE.Mesh(rock(r, 0.36, sd + s, 1.3), stone); m.position.set(s * (END + dx), -0.06, z); m.rotation.y = sd * s; sc.add(m); }
  // posts
  const wood = document.createElement("canvas"); wood.width = 256; wood.height = 512; const w = wood.getContext("2d")!;
  for (let x = 0; x < 256; x++) { const b = 150 + 70 * (fbm(x * 0.09, 1, 2) - 0.45) + 26 * (hash(x, 1, 1) - 0.5); w.fillStyle = `rgb(${b},${b * 0.87},${b * 0.7})`; w.fillRect(x, 0, 1, 512); }
  for (let i = 0; i < 40; i++) { w.fillStyle = `rgba(70,52,36,${0.15 + 0.3 * hash(i, 1, 3)})`; w.fillRect(hash(i, 2, 2) * 256, hash(i, 4, 4) * 512, 1 + hash(i, 5, 5) * 1.5, 60 + hash(i, 7, 7) * 200); }
  const wt = new THREE.CanvasTexture(wood); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = THREE.RepeatWrapping;
  const timber = new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 1.5, roughness: 0.8, envMapIntensity: 1.2 }), rm = ropeMaterial(fx), TOP = 1.42;
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.LatheGeometry([[0.09, -0.4], [0.09, 1.62], [0.082, 1.645], [0, 1.65]].map(([a, b]) => new THREE.Vector2(a, b)), 48), timber); p.position.set(s * (END + 0.12), 0, -0.1); sc.add(p);
    const coil = new Rope(200, 0.033, rm), P: THREE.Vector3[] = []; for (let i = 0; i < 200; i++) { const a = (i / 199) * Math.PI * 2 * 3.5; P.push(V(p.position.x + Math.cos(a) * 0.122, TOP - 0.1 + (i / 199) * 0.23, -0.1 + Math.sin(a) * 0.122)); } coil.set(P); sc.add(coil.mesh);
  }
  const line = new Rope(200, 0.033, rm); sc.add(line.mesh);
  line.mesh.layers.set(1); st.cam.layers.enable(1); // its reflection only muddles the foreground
  // the traveller
  const k = 0.62, b = biner(fx), pivot = new THREE.Group(), hang = new THREE.Group(); b.group.rotation.z = -Math.PI / 2; b.group.position.y = -0.397 * k; b.group.scale.setScalar(k); pivot.add(b.group, hang); pivot.rotation.order = "ZYX"; pivot.rotation.y = 0.82; hang.rotation.y = -0.82; hang.position.y = -0.852 * k; sc.add(pivot);
  const steel = fxMaterial({ color: 0xc9c8c6, roughness: 0.2, metalness: 1 }, makeFx(), "gate"), ring = new THREE.Mesh(dressed(new THREE.TorusGeometry(0.05, 0.006, 14, 60)), steel); ring.rotation.y = Math.PI / 2; ring.position.y = -0.025; hang.add(ring);
  let duck: THREE.Group | undefined; toy("duck", fx).then((d) => { d.scale.multiplyScalar(0.34); d.position.y = -0.2; d.rotation.y = 0.3; duck = d; hang.add(d); });
  // friends waiting on the far bank
  const pals: THREE.Group[] = []; ([["frog", 0.2, 0.23, 0.15], ["turtle", 0.62, 0.26, 0.2], ["beaver", 0, 0.22, -0.22]] as const).forEach(([n, x, s, z], i) => toy(n, fx).then((d) => { d.scale.multiplyScalar(s); d.position.set(END + x + 0.12, n === "beaver" ? 1.735 : 0.27, z + 0.12); // the beaver keeps lookout on the post
    d.rotation.y = Math.PI + 0.35; d.userData.y = d.position.y; d.userData.i = i; pals.push(d); sc.add(d); }));

  let pos = 0, a = 0, va = 0, a2 = 0, va2 = 0, v = 0, drag: number | null = null, now = -1, party = 0;
  const span = () => el.offsetHeight - innerHeight, prog = () => clamp((-el.getBoundingClientRect().top) / Math.max(1, span()));
  // dragging the duck scrolls the page, so there is only one position to keep
  pin.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; drag = e.clientX; pin.setPointerCapture(e.pointerId); });
  pin.addEventListener("pointermove", (e) => { if (drag === null) return; scrollBy({ top: ((e.clientX - drag) / (st.w * (small ? 0.9 : 0.72))) * span(), behavior: "instant" as ScrollBehavior }); drag = e.clientX; });
  for (const n of ["pointerup", "pointercancel"]) pin.addEventListener(n, () => (drag = null));
  st.tick = (dt) => {
    const was = pos, v0 = v, L = 2.6; pos = st.still ? prog() : ease(pos, prog(), 3.4, dt); if (dt) v = ((pos - was) / dt) * L * 2;
    const acc = dt ? clamp((v - v0) / dt, -8, 8) : 0;
    va += (-a * 26 - va * 3.2 - acc * 0.9) * dt; a = clamp(a + va * dt, -0.42, 0.42); va2 += (-(a2 - a * 0.9) * 52 - va2 * 4) * dt; a2 = clamp(a2 + va2 * dt, -0.65, 0.65);
    const x = -L + pos * L * 2, W = END + 0.02, mid = 1 - (x / W) ** 2, d = 0.16 + 0.42 * mid; // sags most in the middle, so the duck gets its tail wet
    const y = (q: number) => { const l = (q + W) / (x + W), r = (W - q) / (W - x), e = 0.018; return TOP - d * (-e * Math.log(Math.exp(-l / e) + Math.exp(-r / e))); };
    const P: THREE.Vector3[] = []; for (let i = 0; i < 200; i++) { const q = -W + (2 * W * i) / 199; P.push(V(q, y(q), 0)); } line.set(P);
    pivot.position.set(x, y(x), 0); pivot.rotation.z = a; hang.rotation.z = a2 - a;
    const u = (water.material as THREE.ShaderMaterial).uniforms; u.time.value = st.still ? 2 : u.time.value + dt * 0.32;
    const want = small ? clamp(x, -END + 0.6, END - 0.2) : 0; camX = st.still ? want : ease(camX, want, 3, dt); const D = st.cam.position.z; st.cam.position.set(camX, 1.25, D); st.cam.lookAt(camX, small ? 0.62 : 0.88, 0);
    let c = 0, best = 9; stops.forEach((s, i) => { const q = Math.abs(s - x); if (q < best) { best = q; c = i; } }); if (c !== now) { now = c; steps.forEach((e, i) => { e.classList.toggle("is-now", i === c); e.classList.toggle("is-past", i < c); }); }
    if (!small) steps.forEach((e, i) => { const s = V(stops[i], 0, 0).project(st.cam); e.style.left = `${((s.x + 1) / 2) * 100}%`; });
    party = ease(party, pos > 0.93 ? 1 : 0, 2, dt); for (const p of pals) { const t = st.t * 5 - p.userData.i * 0.9; p.position.y = p.userData.y + party * 0.05 * Math.max(0, Math.sin(t)); p.rotation.z = party * 0.1 * Math.sin(t * 0.5); }
    if (duck) duck.rotation.y = 0.3 + 0.12 * Math.sin(st.t * 0.6);
  };
  return st;
}
