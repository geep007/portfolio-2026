import * as THREE from "three";
import { Stage, Rope, biner, centre, clamp, ease, loopPath, makeFx, fxMaterial, ropeMaterial, ropeY, smooth, toy, type Fx } from "./biner";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);

/** Parts that share the material but never open or bend need empty data. */
const bare = (g: THREE.BufferGeometry) => { for (const [n, k] of [["aS", 4], ["aC", 3], ["aT", 3], ["aCap", 1]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * k), k)); return g; };

function hero(root: HTMLElement, fx: Fx, look: "metal" | "resin") {
  const st = new Stage($<HTMLCanvasElement>("canvas", root)!, root, look === "resin");
  const world = new THREE.Group(), b = biner(fx, look), mat = ropeMaterial(fx);
  const L = new Rope(220, 0.052, mat), R = new Rope(220, 0.052, mat);
  world.add(b.group, L.mesh, R.mesh); st.scene.add(world);
  st.layout = () => (st.w < 760 ? st.fit(1.42, 0.84) : st.fit(2.5, 0.96));
  const sag = { v: -1 };
  const setRopes = (s: number, pull: number) => {
    if (Math.abs(sag.v - s) > 1e-5) { L.set(loopPath(-1, 220, s)); R.set(loopPath(1, 220, s)); sag.v = s; }
    L.mesh.position.x = -pull; R.mesh.position.x = pull;
  };
  let rx = 0, ry = 0;
  const turn = (dt: number, ax = 0.13, ay = 0.26) => {
    const on = st.over && !st.still;
    ry = ease(ry, on ? st.px * ay : Math.sin(st.t * 0.32) * ay * 0.45, 2.2, dt); rx = ease(rx, on ? -st.py * ax : 0.05, 2.2, dt);
    world.rotation.set(rx, ry, 0); world.updateMatrixWorld(true); fx.uInv.value.copy(world.matrixWorld).invert();
  };
  const at = () => { const h = st.half; return V(st.px * h.x, st.py * h.y); };
  return { st, world, b, setRopes, turn, at };
}

/* 1. Pull ----------------------------------------------------------------- */
export function pull(root: HTMLElement) {
  const fx = makeFx(); fx.uBands.value = 1;
  const h = hero(root, fx, "resin"), { st } = h;
  const riders: { o: THREE.Group; side: -1 | 1; stop: number; x: number; v: number; a: number; va: number; go: boolean }[] = [];
  const ringMat = fxMaterial({ color: 0xc9c8c6, roughness: 0.2, metalness: 1 }, makeFx(), "gate");
  const plan: [string, -1 | 1, number, number][] = [["duck", -1, -0.78, 0.17], ["frog", 1, 0.8, 0.15], ["turtle", -1, -1.0, 0.16], ["beaver", 1, 1.0, 0.16]];
  let next = 0, held = 0, armed = true, load = 0.3;
  const send = async () => {
    const p = plan[next++]; if (!p) return;
    const [name, side, stop, size] = p, o = new THREE.Group(), t = await toy(name, fx);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0055, 14, 60), ringMat); ring.rotation.y = 1.15;
    bare(ring.geometry);
    t.scale.multiplyScalar(size); t.position.y = -0.066 - size * 0.42; if (side > 0) t.rotation.y = Math.PI;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.07, 10), ringMat); cord.position.y = -0.066 - 0.03; bare(cord.geometry);
    o.add(ring, cord, t); h.world.add(o);
    riders.push({ o, side, stop: st.w < 760 ? stop * 0.72 : stop, x: side * (st.half.x + 0.35), v: 0, a: 0, va: 0, go: true });
  };
  st.tick = (dt) => {
    const want = st.down ? 1 : st.over ? 0.35 + 0.45 * Math.abs(st.px) : 0.62 + 0.24 * Math.sin(st.t * 0.6);
    load = st.still ? 0.6 : ease(load, want, st.down ? 1.5 : 1.9, dt); fx.uLoad.value = load;
    held = st.down ? held + dt : 0; if (!st.down) armed = true;
    if (held > 1.4 && armed) { armed = false; send(); }
    const sag = (1 - smooth(load)) * 0.16; h.setRopes(sag, load * 0.006); h.turn(dt, 0.1, 0.2);
    for (const r of riders) {
      // rides in, slows down before its stop, then only sways
      const gap = r.stop - r.x, want = Math.sign(gap) * Math.min(0.62, Math.abs(gap) * 1.5), v0 = r.v;
      r.v = ease(r.v, want, 2.4, dt); r.x += r.v * dt;
      const acc = dt ? (r.v - v0) / dt : 0;
      r.va += (-r.a * 26 - r.va * 2.6 - acc * 7) * dt; r.a = clamp(r.a + r.va * dt, -0.5, 0.5);
      r.o.position.set(r.x, ropeY(r.side, r.x, sag) - 0.018, 0); r.o.rotation.z = r.a;
    }
  };
  return Object.assign(st, { send });
}

/* 2. Slices --------------------------------------------------------------- */
export function slices(root: HTMLElement) {
  const fx = makeFx(), h = hero(root, fx, "metal"), { st, b } = h;
  h.setRopes(0.03, 0); let s = 0.35, open = 0, gate = 0;
  st.tick = (dt) => {
    h.turn(dt, 0.2, 0.42);
    let want = 0.5 + 0.36 * Math.sin(st.t * 0.42 - 0.6), g = 0;
    if (st.over && !st.still) {
      const p = h.at(); let best = 9, bi = 0;
      centre.forEach((c, i) => { const d = c.distanceToSquared(p); if (d < best) { best = d; bi = i; } });
      const onGate = p.y > 0.12 && p.y < 0.36 && p.x > -0.24 && p.x < 0.3;
      if (!onGate) want = bi / (centre.length - 1); g = onGate ? 1 : 0;
    } else g = smooth(Math.sin(st.t * 0.42 - 2.2) * 2 - 0.9);
    s = ease(s, want, 2.6, dt); open = ease(open, st.down ? 1.12 : 0.92, 1.6, dt); gate = ease(gate, g, 1.7, dt);
    fx.uOpenAt.value = s; fx.uOpenW.value = ease(fx.uOpenW.value, st.down ? 0.9 : 0.17, 1.6, dt); fx.uOpen.value = open; const od = (s - 0.61) / 0.1; fx.uOrangeOn.value = open * Math.exp(-od * od) > 0.2 || st.down ? 1 : 0;
    b.sleeve.position.y = -0.17 * gate; b.sleeve.rotation.y = gate * Math.PI * 5;
  };
  return st;
}

/* 3. Drawing -------------------------------------------------------------- */
export function drawing(root: HTMLElement) {
  const fx = makeFx(), h = hero(root, fx, "metal"), { st } = h; fx.uDrawOn.value = 1; h.setRopes(0.03, 0);
  const c = V(-0.3, 0.1), svg = $<SVGSVGElement>("svg", root)!, dims = [...svg.querySelectorAll<SVGGElement>("g")]; let r = 0.2;
  // someone is sitting on it, but only in the drawing
  toy("duck", fx, true).then((d) => { d.scale.multiplyScalar(0.17); d.position.set(0.8, 0.055, 0); d.rotation.y = Math.PI - 0.3; h.world.add(d); });
  st.tick = (dt) => {
    if (st.w < 2) return; h.turn(dt, 0.08, 0.16);
    const p = st.over && !st.still ? h.at() : V(Math.sin(st.t * 0.33 - 0.9) * 0.55, 0.1 + 0.12 * Math.cos(st.t * 0.5));
    c.x = ease(c.x, p.x, 3.2, dt); c.y = ease(c.y, p.y, 3.2, dt); r = ease(r, st.down ? 2.4 : 0.27, st.down ? 1.1 : 1.7, dt);
    fx.uDraw.value.set(c.x, c.y, r);
    const hf = st.half, px = (x: number, y: number) => { const v = V(x, y).applyMatrix4(h.world.matrixWorld).project(st.cam); return [((v.x + 1) / 2) * st.w, ((1 - v.y) / 2) * st.h]; };
    void hf;
    const line = (g: SVGGElement, a: number[], b2: number[], tx: number, ty: number, near: THREE.Vector3) => {
      const l = g.querySelector("line")!, t = g.querySelector("text")!; l.setAttribute("x1", `${a[0]}`); l.setAttribute("y1", `${a[1]}`); l.setAttribute("x2", `${b2[0]}`); l.setAttribute("y2", `${b2[1]}`);
      t.setAttribute("x", `${tx}`); t.setAttribute("y", `${ty}`); g.style.opacity = String(smooth((r + 0.12 - near.distanceTo(V(c.x, c.y))) / 0.16));
    };
    const a = px(-0.561, -0.345), e = px(0.561, -0.345); line(dims[0], a, e, (a[0] + e[0]) / 2, a[1] + 20, V(0, -0.3));
    const u = px(-0.9, 0.05), w = px(-0.9, -0.056); line(dims[1], u, w, u[0] + 14, (u[1] + w[1]) / 2 + 5, V(-0.9, 0));
  };
  return st;
}

/* 4. The duck line -------------------------------------------------------- */
export function haul(root: HTMLElement) {
  const strip = $("[data-strip]", root)!, range = $<HTMLInputElement>("input", root)!, zone = $("[data-zone]", root)!;
  const fx = makeFx(), st = new Stage($<HTMLCanvasElement>("canvas", root)!, zone), b = biner(fx), R = new Rope(160, 0.052, ropeMaterial(fx));
  st.layout = () => st.fit(0.1, 1.56);
  const pivot = new THREE.Group(), hang = new THREE.Group(); pivot.add(b.group, hang); st.scene.add(pivot, R.mesh);
  b.group.rotation.z = -Math.PI / 2; b.group.position.y = -0.397;
  const plain = fxMaterial({ color: 0xc9c8c6, roughness: 0.2, metalness: 1 }, makeFx(), "gate");
  const ring = new THREE.Mesh(bare(new THREE.TorusGeometry(0.075, 0.009, 14, 60)), plain); ring.position.y = -0.04; ring.rotation.y = Math.PI / 2; hang.add(ring);
  hang.position.y = -0.397 - 0.455; let duck: THREE.Group | undefined, base = 1;
  toy("duck", fx).then((d) => { base = d.scale.x * 0.42; d.scale.setScalar(base); d.position.y = -0.27; d.rotation.y = 0.3; duck = d; hang.add(d); });
  let want = 0, pos = 0, a = 0, va = 0, a2 = 0, va2 = 0, v = 0, drag: number | null = null, squash = 0, sq = 0;
  zone.addEventListener("pointerdown", (e) => {
    drag = e.clientX; zone.setPointerCapture(e.pointerId);
    const x = st.px * st.half.x, y = st.py * st.half.y; if (Math.hypot(x - pivot.position.x, y - (pivot.position.y - 1.14)) < 0.26) squash = 1;
  });
  zone.addEventListener("pointermove", (e) => { if (drag === null) return; want = clamp(want + (e.clientX - drag) / (st.w * 0.72)); drag = e.clientX; range.value = String(want * 100); });
  const end = () => { drag = null; squash = 0; }; zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);
  range.addEventListener("input", () => (want = +range.value / 100));
  st.tick = (dt) => {
    const X = st.half.x, was = pos, v0 = v; pos = st.still ? want : ease(pos, want, 4.2, dt); if (dt) v = ((pos - was) / dt) * X * 1.44;
    const acc = dt ? clamp((v - v0) / dt, -9, 9) : 0;
    va += (-a * 30 - va * 3.4 - acc * 0.8) * dt; a = clamp(a + va * dt, -0.45, 0.45); va2 += (-(a2 - a * 0.9) * 60 - va2 * 4.4) * dt; a2 = clamp(a2 + va2 * dt, -0.7, 0.7);
    const x = -X * 0.72 + pos * X * 1.44, top = 0.66, d = 0.11, W = X + 0.6;
    const y = (q: number) => { const l = (q + W) / (x + W), r = (W - q) / (W - x), k = 0.03, m = -k * Math.log(Math.exp(-l / k) + Math.exp(-r / k)); return top - d * m; };
    const P: THREE.Vector3[] = []; for (let i = 0; i < 160; i++) { const q = -W + (2 * W * i) / 159; P.push(V(q, y(q), 0)); } R.set(P);
    pivot.position.set(x, y(x), 0); pivot.rotation.set(0, 0, a); b.group.rotation.set(0, 0, -Math.PI / 2); b.group.parent!.rotation.order = "ZYX"; pivot.rotation.y = 0.82; hang.rotation.y = -0.82; hang.rotation.z = a2 - a;
    sq = ease(sq, squash, 9, dt); duck?.scale.set(base * (1 + 0.14 * sq), base * (1 - 0.26 * sq), base * (1 + 0.14 * sq));
    strip.style.transform = `translate3d(${-pos * (strip.scrollWidth - root.clientWidth)}px,0,0)`;
  };
  return st;
}

/* 5. Bands ---------------------------------------------------------------- */
export function bands(root: HTMLElement) {
  const frame = $("[data-frame]", root)!, st = new Stage($<HTMLCanvasElement>("canvas", root)!, frame, true), names = [...root.querySelectorAll<HTMLElement>("[data-name]")];
  const tl = new THREE.TextureLoader(), srcs = names.map((n) => n.dataset.src!), tex = srcs.map((s) => { const t = tl.load(s); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const u = { a: { value: tex[0] }, b: { value: tex[1] }, ra: { value: 1.8 }, rb: { value: 1.8 }, r: { value: 1.8 }, t: { value: 0 }, c: { value: new THREE.Vector2(0.3, 0.6) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: /* glsl */ `
    varying vec2 v; uniform sampler2D a,b; uniform float ra,rb,r,t; uniform vec2 c;
    vec2 cover(float q){vec2 p=v-vec2(.5,1.);p*=r<q?vec2(r/q,1.):vec2(1.,q/r);return p+vec2(.5,1.);}
    void main(){
      vec3 A=texture2D(a,cover(ra)).rgb,B=texture2D(b,cover(rb)).rgb;
      vec2 p=(v-c)*vec2(r,1.); float an=atan(p.y,p.x);
      // the shape stress takes around a point that is being pushed
      float d=length(p)*(1.+.22*cos(2.*an)); float far=length(vec2(r,1.))*1.25, w=.75;
      float x=(t*(far+w)-d)/w; float o=x*7.; float f=fract(o), duty=smoothstep(0.,1.,x), aa=fwidth(o); duty=mix(-2.*aa,1.+2.*aa,duty);
      float k=clamp((duty-abs(f-.5)*2.)/(2.*aa)+.5,0.,1.); k=x<=0.?0.:x>=1.?1.:k;
      gl_FragColor=vec4(mix(A,B,k),1.);
      #include <colorspace_fragment>
    }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; st.scene.add(q);
  let i = 0, run = -1, wait = 0; const n = names.length, ar = (t: THREE.Texture) => { const im = t.image as HTMLImageElement | undefined; return im?.naturalWidth ? im.naturalWidth / im.naturalHeight : 1.8; };
  const go = (to: number) => { if (run >= 0 || to === i) return; u.a.value = tex[i]; u.b.value = tex[to]; if (st.over) u.c.value.set((st.px + 1) / 2, (st.py + 1) / 2); else u.c.value.set(0.25 + 0.5 * Math.random(), 0.3 + 0.4 * Math.random()); i = to; run = 0; names.forEach((e, k) => e.setAttribute("aria-current", String(k === to))); };
  names.forEach((e, k) => e.addEventListener("click", () => go(k))); frame.addEventListener("click", () => go((i + 1) % n));
  st.tick = (dt) => {
    u.r.value = st.w / st.h; u.ra.value = ar(u.a.value); u.rb.value = ar(u.b.value);
    if (run >= 0) { run += dt / (st.still ? 0.01 : 2.4); u.t.value = smooth(clamp(run)) * 0.5 + clamp(run) * 0.5; if (run >= 1) { u.a.value = u.b.value; u.t.value = 0; run = -1; wait = 0; } }
    else if (!st.still && (wait += dt) > 3.4) go((i + 1) % n);
  };
  return Object.assign(st, { go });
}

/* 6. The plate ------------------------------------------------------------ */
export function plate(root: HTMLElement) {
  const box = $("[data-plate]", root)!, st = new Stage($<HTMLCanvasElement>("canvas", root)!, root), logos = [...box.querySelectorAll<HTMLImageElement>("img")], you = $("[data-you]", box)!;
  const cv = document.createElement("canvas"), blur = document.createElement("canvas"), tx = new THREE.CanvasTexture(cv), tb = new THREE.CanvasTexture(blur);
  const u = { m: { value: tx }, h: { value: tb }, res: { value: new THREE.Vector2() }, l: { value: new THREE.Vector2(-0.4, 0.5) }, hot: { value: new THREE.Vector4() }, hotOn: { value: 0 }, dpr: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: /* glsl */ `
    varying vec2 v; uniform sampler2D m,h; uniform vec2 res,l; uniform vec4 hot; uniform float hotOn;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    void main(){
      vec2 px=v*res; vec2 e=1.2/res;
      float g=n1(vec2(px.x*.012,px.y*1.1))*.5+n1(vec2(px.x*.035+40.,px.y*2.1))*.3+n1(vec2(px.x*.004,px.y*.5))*.2; // brushed grain
      float in0=texture2D(m,v).a;
      vec2 gr=vec2(texture2D(h,v+vec2(e.x,0.)).a-texture2D(h,v-vec2(e.x,0.)).a,texture2D(h,v+vec2(0.,e.y)).a-texture2D(h,v-vec2(0.,e.y)).a);
      // a soft window reflected in brushed metal: narrow across the grain, wide along it
      vec2 p=(v-.5)*vec2(res.x/res.y,1.); vec2 q=l*vec2(res.x/res.y,1.)*.5;
      float along=p.x-q.x*.9+(g-.5)*.10, up=p.y-q.y;
      float sheen=exp(-along*along*1.1)*(.72+.28*exp(-up*up*2.));
      vec3 c=mix(vec3(.865,.872,.89),vec3(.985,.985,.99),sheen); c+=(g-.5)*mix(.035,.022,sheen);
      vec2 ld=normalize(vec2(-(p.x-q.x),-(p.y-q.y))+1e-4);
      float bev=dot(gr,ld)*.7; c+=clamp(bev,-.22,.2);
      vec2 b=smoothstep(vec2(0.),vec2(.02),(v-hot.xy)*sign(hot.zw-hot.xy))*smoothstep(vec2(0.),vec2(.02),hot.zw-v);
      vec3 ink=mix(vec3(.055),vec3(.10,.18,.95),hotOn*step(.5,b.x*b.y*4.)); ink+=.07*sheen;
      c=mix(c,ink,in0*.94);
      vec2 ed=min(v,1.-v)*res; float rim=1.-smoothstep(0.,2.5,min(ed.x,ed.y)); c=mix(c,vec3(1.),rim*.7);
      gl_FragColor=vec4(c,1.);
    }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; st.scene.add(q);
  const press = () => {
    const r = st.canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2); cv.width = blur.width = r.width * k; cv.height = blur.height = r.height * k; u.res.value.set(cv.width, cv.height);
    const c = cv.getContext("2d")!; c.scale(k, k);
    for (const im of logos) { if (!im.naturalWidth) continue; const b = im.getBoundingClientRect(); c.drawImage(im, b.left - r.left, b.top - r.top, b.width, b.height); }
    const b = you.getBoundingClientRect(), s = getComputedStyle(you); c.font = `500 ${s.fontSize} ${s.fontFamily}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("You?", b.left - r.left + b.width / 2, b.top - r.top + b.height / 2 + 2);
    u.hot.value.set((b.left - r.left) / r.width, 1 - (b.bottom - r.top) / r.height, (b.right - r.left) / r.width, 1 - (b.top - r.top) / r.height);
    const d = blur.getContext("2d")!; d.filter = `blur(${1.3 * k}px)`; d.drawImage(cv, 0, 0);
    // new sizes need new textures
    tx.dispose(); tb.dispose(); tx.needsUpdate = tb.needsUpdate = true; box.classList.add("is-pressed");
  };
  let hot = 0; you.addEventListener("pointerenter", () => (hot = 1)); you.addEventListener("pointerleave", () => (hot = 0)); you.addEventListener("focus", () => (hot = 1)); you.addEventListener("blur", () => (hot = 0));
  st.layout = () => { Promise.all([document.fonts.ready, ...logos.map((i) => i.decode().catch(() => {}))]).then(press); };
  st.tick = (dt) => {
    const on = st.over && !st.still, x = on ? st.px : Math.sin(st.t * 0.35) * 0.7, y = on ? st.py : 0.4;
    u.l.value.set(ease(u.l.value.x, x, 2.6, dt), ease(u.l.value.y, y, 2.6, dt)); u.hotOn.value = ease(u.hotOn.value, hot, 6, dt);
  };
  return st;
}
