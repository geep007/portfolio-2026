// A robotic hand of our own design. It arrives as a technical drawing, turns
// into the real thing, and waves. Nothing here comes from another company's hand.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Stage, clamp, dressed, ease, edges, fxMaterial, makeFx, smooth, studio, toy } from "./biner";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type Finger = { root: THREE.Group; j: THREE.Group[]; len: number[]; tip: THREE.Object3D };

function build(fx: ReturnType<typeof makeFx>) {
  const M = {
    alu: fxMaterial({ color: 0xdcdcdc, roughness: 0.27, metalness: 1, envMapIntensity: 1.08 }, fx, "part"),
    steel: fxMaterial({ color: 0xb9b9ba, roughness: 0.17, metalness: 1 }, fx, "part"),
    dark: fxMaterial({ color: 0x24262b, roughness: 0.48, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 }, fx, "part"),
    red: fxMaterial({ color: 0xff3a08, roughness: 0.27, metalness: 0.82 }, fx, "part"),
    blue: fxMaterial({ color: 0x1a2ef2, roughness: 0.42, metalness: 0, clearcoat: 0.5 }, fx, "part"),
  };
  const domed = (m: THREE.MeshPhysicalMaterial, k: number, x: number, y: number) => { m.defines = { ...m.defines, DOME: k.toFixed(2), DOME_AT: `vec2(${x.toFixed(3)},${y.toFixed(3)})` }; return m; };
  const shell = domed(fxMaterial({ color: 0xe4e4e6, roughness: 0.36, metalness: 1, envMapIntensity: 1.12 }, fx, "part"), 1.15, 0.06, 0.36);
  const rub = { color: 0x24262b, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 1.1 };
  const padL = domed(fxMaterial(rub, fx, "part"), 3.6, -0.2, 0.27), padR = domed(fxMaterial(rub, fx, "part"), 3.2, 0.21, 0.32);
  for (const m of [...Object.values(M), shell, padL, padR]) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, line = 24) => {
    const o = new THREE.Mesh(dressed(g), m); o.position.set(x, y, z); if (line) o.add(edges(g, fx, line)); to.add(o); return o;
  };
  /** Outline round two joints: big end, small end, straight sides. */
  const link = (L: number, r0: number, r1: number) => {
    const s = new THREE.Shape(), a = Math.asin((r0 - r1) / L);
    s.absarc(0, 0, r0, Math.PI - a * -1, Math.PI * 2 - a, false); s.absarc(L, 0, r1, -a, a, false); s.absarc(0, 0, r0, a, Math.PI - a, false);
    return s;
  };
  const cheek = (L: number, r0: number, r1: number, t: number) => {
    // side plate: two rounded ends joined by a slimmer waist, with a lightening slot
    const s = new THREE.Shape(), w = Math.min(r0, r1) * 0.72;
    s.moveTo(-w, r0 * 0.68); s.absarc(0, 0, r0, Math.PI - Math.acos(w / r0), Math.PI * 2 + Math.acos(w / r0), false);
    s.lineTo(w, L - Math.sqrt(Math.max(0, r1 * r1 - w * w))); s.absarc(0, L, r1, -Math.acos(w / r1), Math.PI + Math.acos(w / r1), false); s.closePath();
    if (L > 0.2) { const h = new THREE.Path(), q = w * 0.38, y0 = r0 * 1.35, y1 = L - r1 * 1.35; h.absarc(0, y0, q, Math.PI, Math.PI * 2, false); h.absarc(0, y1, q, 0, Math.PI, false); h.closePath(); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3, curveSegments: 20 });
    g.rotateY(Math.PI / 2); return g;
  };
  void link;
  const barrel = (r: number, w: number) => { const g = new THREE.LatheGeometry([[0, -w / 2], [r - 0.006, -w / 2], [r, -w / 2 + 0.006], [r, w / 2 - 0.006], [r - 0.006, w / 2], [0, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 48); g.rotateZ(Math.PI / 2); return g; };

  const root = new THREE.Group(), wrist = new THREE.Group(); root.add(wrist);

  const finger = (lens: number[], w: number, base: number) => {
    const g = new THREE.Group(), js: THREE.Group[] = []; let at: THREE.Object3D = g;
    lens.forEach((L, i) => {
      const j = new THREE.Group(); if (i) j.position.y = lens[i - 1]; at.add(j); js.push(j); at = j;
      const r0 = base * (1 - i * 0.1), r1 = base * (1 - (i + 1) * 0.1), ww = w * (1 - i * 0.07), t = 0.017, last = i === lens.length - 1;
      add(j, barrel(r0 * 0.74, ww * 0.94), M.steel);
      for (const s of [-1, 1]) {
        const c = barrel(r0 * 0.46, 0.012); add(j, c, M.red, s * (ww / 2 + 0.012), 0, 0);
        add(j, cheek(last ? L * 0.62 : L, r0, last ? r1 * 0.85 : r1, t), M.alu, s > 0 ? ww / 2 - t - 0.002 : -ww / 2 - 0.002, 0, 0);
      }
      const cw = ww - t * 2 - 0.018;
      if (!last) {
        add(j, new RoundedBoxGeometry(cw, L - r0 - r1 + 0.03, base * 1.02, 4, 0.02), M.alu, 0, L / 2 + 0.004, -base * 0.12);
        add(j, new RoundedBoxGeometry(cw * 0.96, L - r0 - r1 - 0.004, base * 0.5, 5, 0.022), M.dark, 0, L / 2 + 0.004, base * 0.62);
        // tendon crossing the joint
        add(j, new THREE.CylinderGeometry(0.0075, 0.0075, r0 * 2.3, 14), M.blue, 0, 0, r0 * 0.84, 0);
      } else {
        const tip = new THREE.SphereGeometry(1, 40, 28), p = tip.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), e = 0.62; const f = (v: number) => Math.sign(v) * Math.abs(v) ** e; p.setXYZ(k, f(x) * (ww * 0.47) * (y > 0 ? 1 - 0.18 * y : 1), y * L * 0.5, z * base * 0.98); }
        tip.computeVertexNormals();
        add(j, tip, M.dark, 0, L * 0.6, 0.004, 0);
        add(j, new RoundedBoxGeometry(cw * 0.72, L * 0.5, 0.016, 3, 0.007), M.alu, 0, L * 0.62, -base * 0.94);
        add(j, new THREE.CylinderGeometry(0.0075, 0.0075, r0 * 2.1, 14), M.blue, 0, 0, r0 * 0.84, 0);
      }
    });
    const tip = new THREE.Object3D(); tip.position.y = lens[lens.length - 1] * 1.1; at.add(tip);
    return { root: g, j: js, len: lens, tip } as Finger;
  };

  // Palm
  const palm = new THREE.Group(); wrist.add(palm);
  const o = new THREE.Shape(); o.moveTo(-0.2, 0.06); o.bezierCurveTo(-0.3, 0.12, -0.375, 0.24, -0.375, 0.4); o.lineTo(-0.375, 0.72); o.quadraticCurveTo(-0.375, 0.79, -0.3, 0.8); o.lineTo(0.27, 0.755); o.quadraticCurveTo(0.35, 0.745, 0.35, 0.66); o.lineTo(0.335, 0.36); o.bezierCurveTo(0.32, 0.2, 0.27, 0.12, 0.2, 0.06); o.closePath();
  const ex = (s: THREE.Shape, d: number, b: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 24 });
  const back = ex(o, 0.12, 0.03); add(palm, back, shell, 0, 0, -0.13);
  // two soft pads, split so you can see the tendons run between them
  const bean = (p: number[][]) => new THREE.Shape(new THREE.CatmullRomCurve3(p.map(([x, y]) => V(x, y)), true, "centripetal").getPoints(90).map((q) => new THREE.Vector2(q.x, q.y)));
  add(palm, ex(bean([[-0.15, 0.13], [-0.235, 0.18], [-0.29, 0.28], [-0.285, 0.39], [-0.215, 0.43], [-0.14, 0.37], [-0.105, 0.26], [-0.105, 0.165]]), 0.03, 0.022), padL, 0, 0, 0.03);
  add(palm, ex(bean([[0.15, 0.13], [0.225, 0.19], [0.265, 0.31], [0.275, 0.45], [0.225, 0.505], [0.16, 0.43], [0.13, 0.29], [0.115, 0.17]]), 0.026, 0.02), padR, 0, 0, 0.03);
  const F: Finger[] = [];
  const X = [-0.282, -0.098, 0.085, 0.255], Y = [0.83, 0.86, 0.835, 0.775], S = [0.92, 1, 0.94, 0.78], Z = [0.1, 0.025, -0.055, -0.15];
  X.forEach((x, i) => {
    const f = finger([0.4 * S[i], 0.27 * S[i], 0.2 * S[i]], 0.138 - (i === 3 ? 0.014 : 0), 0.066 - (i === 3 ? 0.006 : 0));
    f.root.position.set(x, Y[i] + 0.005, -0.01);
    // the block each finger is hinged on
    const bl = new RoundedBoxGeometry(0.094 - (i === 3 ? 0.012 : 0), 0.17, 0.11, 4, 0.016); add(palm, bl, M.steel, x - Math.sin(-Z[i]) * -0.05, Y[i] - 0.055, -0.025).rotation.z = Z[i]; f.root.rotation.z = Z[i]; palm.add(f.root); F.push(f);
    // tendon from the finger down through a pulley to the wrist
    const px = x * 0.62, c = new THREE.CatmullRomCurve3([V(x, Y[i] + 0.03, 0.052), V(x, Y[i] - 0.05, 0.045), V(x * 0.93, Y[i] - 0.17, 0.05), V(px, 0.47, 0.05), V(px * 0.55, 0.28, 0.05), V(px * 0.42, 0.06, 0.03)]);
    add(palm, new THREE.TubeGeometry(c, 60, 0.0078, 12), M.blue, 0, 0, 0, 0);
    const pu = new THREE.LatheGeometry([[0, 0], [0.026, 0], [0.03, 0.004], [0.022, 0.012], [0.03, 0.02], [0.026, 0.024], [0, 0.024]].map(([a, b]) => new THREE.Vector2(a, b)), 40); pu.rotateX(Math.PI / 2);
    add(palm, pu, i % 2 ? M.steel : M.red, x * 0.93 + (i < 2 ? 0.032 : -0.032), Y[i] - 0.185, 0.03);
  });
  for (const [x, y] of [[-0.325, 0.68], [0.3, 0.66], [-0.17, 0.09], [0.17, 0.09]]) { const s = new THREE.CylinderGeometry(0.016, 0.016, 0.012, 6); s.rotateX(Math.PI / 2); add(palm, s, M.steel, x, y, 0.024); }
  // Thumb
  const th = finger([0.3, 0.24, 0.2], 0.15, 0.072); th.root.position.set(-0.3, 0.3, 0.02); th.root.rotation.set(0.15, 0.75, 0.82, "ZYX"); palm.add(th.root); F.push(th);
  // Wrist and forearm
  const lathe = (p: number[][]) => new THREE.LatheGeometry([...p].reverse().map(([a, b]) => new THREE.Vector2(a, b)), 96);
  const flat = (g: THREE.BufferGeometry) => g.scale(1, 1, 0.74);
  add(wrist, flat(lathe([[0, 0.07], [0.19, 0.07], [0.2, 0.06], [0.2, -0.02], [0.19, -0.03], [0, -0.03]])), M.steel);
  const arm = new THREE.Group(); root.add(arm);
  add(arm, flat(lathe([[0, -0.03], [0.165, -0.035], [0.165, -0.075], [0, -0.075]])), M.dark);
  add(arm, flat(lathe([[0, -0.075], [0.205, -0.078], [0.215, -0.088], [0.215, -0.15], [0.205, -0.16], [0, -0.16]])), M.red);
  add(arm, flat(lathe([[0, -0.165], [0.2, -0.168], [0.222, -0.19], [0.262, -0.6], [0.285, -1.1], [0.3, -2.6], [0, -2.6]])), M.alu);
  for (const y of [-0.3, -0.33, -0.36]) { const r = 0.2335 + (-0.3 - y) * 0.1; add(arm, flat(lathe([[r - 0.01, y], [r + 0.004, y], [r + 0.004, y - 0.01], [r - 0.01, y - 0.01]])), M.dark); }
  return { root, wrist, F };
}

/* Poses: curl of each finger 0..1, and how the thumb sits. */
type Pose = { c: number[]; t: number; s: number };
const REST: Pose = { c: [0.13, 0.1, 0.13, 0.17], t: 0.12, s: 1 }, OPEN: Pose = { c: [0.02, 0, 0.02, 0.03], t: 0, s: 1.5 };
const PEACE: Pose = { c: [0.02, 0.02, 1, 1], t: 0.95, s: 2 }, POINT: Pose = { c: [0.02, 1, 1, 1], t: 0.9, s: 0.4 }, OK: Pose = { c: [0.62, 0.06, 0.03, 0.02], t: 0.55, s: 1.4 };

export function hand(el: HTMLElement) {
  const fx = makeFx(); fx.uDrawOn.value = 1; fx.uWipe.value = -9;
  const st = new Stage(el.querySelector("canvas")!, el), H = build(fx), world = new THREE.Group(); world.add(H.root); st.scene.add(world); st.scene.environment = studio(st.renderer, true);
  st.cam.fov = 13; const base = V(); let small = false;
  st.layout = () => {
    small = st.w < 760; st.fit(small ? 1.5 : 3.2, small ? 3.9 : 2.34);
    const h = st.half; base.set(small ? 0.12 : h.x - 0.96, -h.y + (small ? 0.18 : 0.3), 0);
  };
  const svg = el.querySelector("svg")!, tags = [...svg.querySelectorAll<SVGGElement>("g")];
  let duck: THREE.Group | undefined; toy("duck", fx).then((d) => { d.scale.multiplyScalar(0.3); d.visible = false; duck = d; world.add(d); });
  const cur = { c: [0.5, 0.5, 0.55, 0.6], t: 0.5, s: 0.6 }; let clock = 0, turn = 0, r = 0, push = 0, act = -1, actT = 9, wave = 0; const spot = V(0, 9), look = V();
  const acts = [OPEN, PEACE, OK, POINT];
  el.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) return; if (clock < 4.5) return; act = (act + 1) % acts.length; actT = 0; });
  if (st.still) clock = 20;
  st.tick = (dt) => {
    clock += dt; actT += dt; const h = st.half, p = V(st.px * h.x, st.py * h.y);
    // 1 drawing, 2 becomes real from the arm up, 3 waves
    const holding = st.down && actT > 0.6 && clock > 5;
    turn = holding ? ease(turn, 0, 2.2, dt) : clock < 1.1 ? 0 : Math.min(1, turn + dt / 2.6);
    const low = -h.y - 0.3, top = h.y + 0.5; fx.uWipe.value = turn >= 1 ? 99 : low + (top - low) * smooth(turn);
    const hello = clock > 3.1 && clock < 6.6 ? Math.sin(((clock - 3.1) / 3.5) * Math.PI) : 0;
    wave = ease(wave, hello, 5, dt);
    const live = st.over && !st.still && turn >= 1, posing = actT < 2.8 && act >= 0;
    const P = posing ? acts[act] : hello > 0.05 ? OPEN : REST, k = posing ? 6 : 3;
    P.c.forEach((v, i) => { const idle = 0.022 * Math.sin(clock * 0.9 - i * 0.7); cur.c[i] = ease(cur.c[i], v + idle, k - i * 0.35, dt); });
    cur.t = ease(cur.t, P.t, k, dt); cur.s = ease(cur.s, P.s, k, dt);
    push = ease(push, posing && act === 0 ? smooth(Math.sin(clamp(actT / 1.1) * Math.PI)) : 0, 9, dt);
    look.x = ease(look.x, live ? st.px * 0.22 : 0, 2, dt); look.y = ease(look.y, live ? -st.py * 0.12 : 0, 2, dt);
    world.position.copy(base); world.rotation.set(look.y - push * 0.18, look.x - 0.12 + 0.03 * Math.sin(clock * 0.5), 0);
    H.root.rotation.z = -0.07 + 0.09 * wave * Math.sin((clock - 3.1) * 5.2 - 0.5); H.wrist.rotation.z = 0.05 + 0.27 * wave * Math.sin((clock - 3.1) * 5.2); H.root.position.z = push * 0.5;
    const base0 = [0.1, 0.025, -0.055, -0.15];
    H.F.forEach((f, i) => {
      if (i < 4) { const c = cur.c[i]; f.root.rotation.z = base0[i] * cur.s + 0.05 * wave * Math.sin((clock - 3.1) * 5.2 - 0.9); f.j[0].rotation.x = c * 1.5; f.j[1].rotation.x = c * 1.75; f.j[2].rotation.x = c * 1.05; }
      else { const c = cur.t; f.root.rotation.set(0.15 + c * 0.5, 0.75 + c * 0.55, 0.82 - c * 0.55, "ZYX"); f.j[1].rotation.x = 0.12 + c * 0.75; f.j[2].rotation.x = 0.1 + c * 0.6; }
    });
    world.updateMatrixWorld(true);
    // the patch of drawing that follows the cursor
    spot.lerp(p.sub(base), 1 - Math.exp(-3.4 * dt)); r = ease(r, live && !posing ? 0.3 : 0, 2, dt); fx.uDraw.value.set(spot.x, spot.y, r - 0.02); fx.uInv.value.makeTranslation(-base.x, -base.y, 0);
    if (duck) { duck.visible = posing && act === 3 && actT > 0.35; const t = H.F[0].tip.getWorldPosition(V()); const k = smooth((actT - 0.35) / 0.5) * smooth((2.8 - actT) / 0.4); duck.position.copy(t.sub(world.position).applyQuaternion(world.quaternion.clone().invert())).add(V(0, 0.09 + (1 - k) * 0.5, 0)); }
    tags.forEach((g, i) => {
      if (i === 1 || i === 2) return; // the middle two would sit on top of other lines
      const f = H.F[i % 5], jt = i === 4 ? 1 : 1, q = f.j[jt].getWorldPosition(V()), s = q.clone().project(st.cam), a = Math.round((f.j[jt].rotation.x * 180) / Math.PI);
      const x = ((s.x + 1) / 2) * st.w, y = ((1 - s.y) / 2) * st.h, side = i === 4 || i === 0 ? -1 : 1, L = small ? 22 : 58, up = [-34, -52, -40, 26, 30][i] * (small ? 0.5 : 1);
      const l = g.querySelector("polyline")!, t = g.querySelector("text")!; l.setAttribute("points", `${x},${y} ${x + side * L * 0.6},${y + up} ${x + side * L},${y + up}`);
      t.setAttribute("x", `${x + side * (L + 6)}`); t.setAttribute("y", `${y + up + 5}`); t.setAttribute("text-anchor", side < 0 ? "end" : "start"); t.textContent = `${Math.max(0, a)}°`;
      const m = q.sub(base), inR = smooth((r + 0.06 - Math.hypot(m.x - spot.x, m.y - spot.y)) / 0.1), inW = smooth((m.y - fx.uWipe.value) / 0.1); g.style.opacity = String(Math.max(inR, inW));
    });
  };
  return Object.assign(st, { set: (c: number, a = -1) => { clock = c; turn = c > 3.7 ? 1 : 0; act = a; actT = a < 0 ? 9 : 0; } });
}
