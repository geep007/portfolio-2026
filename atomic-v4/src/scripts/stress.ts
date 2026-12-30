/* ---------------------------------------------------------------------------
   Hero: the stress a rope puts into the sheet behind a carabiner.

   The bands are not drawn. Each pixel adds up the stress from every point where
   something pulls (Kelvin's solution for a point load in an infinite sheet) and
   a new band starts each time the stress goes up by one step. The visitor's
   pointer is one more pull, so the pattern is recalculated around it.

   One triangle, one texture. Stops off-screen and in a hidden tab. Under
   reduced motion it draws once. Without WebGL2 the CSS picture stands.
--------------------------------------------------------------------------- */

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uCentre, uPointer, uPull;
uniform float uScale, uLoad;
uniform sampler2D uTex;
out vec4 o;

const float NU = .35, EPS2 = .0009;
vec3 S;

void pull(vec2 q, vec2 at, vec2 f) {
  vec2 d = q - at;
  float r2 = dot(d, d) + EPS2, k = dot(d, f), a = -1. / (12.566371 * r2);
  float m = 1. - NU, n = 2. * (1. + NU) * k / r2;
  S.x += a * (m * (2. * d.x * f.x - k) + n * d.x * d.x);
  S.y += a * (m * (2. * d.y * f.y - k) + n * d.y * d.y);
  S.z += a * (m * (d.x * f.y + d.y * f.x) + n * d.x * d.y);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 q = (px - uCentre) / uScale;
  q.y = -q.y;
  S = vec3(0.);
  for (int i = -2; i <= 2; i++) {
    float t = float(i) * .02;
    pull(q, vec2(-.45, t), vec2(-.2, 0.));
    pull(q, vec2(.45, -.06 + t), vec2(.2, 0.));
  }
  pull(q, uPointer, uPull);
  float g = sqrt((S.x - S.y) * (S.x - S.y) + 4. * S.z * S.z) * uLoad;
  float w = max(fwidth(g) * .75, 1e-4);
  float band = smoothstep(-w, w, .25 - abs(fract(g + .25) - .5));
  band = mix(band, .5, smoothstep(.22, .5, w));
  vec3 c = mix(vec3(.031, .043, .204), vec3(.102, .18, .949), band);
  vec2 uv = vec2(q.x / 3.3 + .5, .5 - q.y / .86);
  if (uv.y > 0. && uv.y < 1. && uv.x > 0. && uv.x < 1.) {
    vec4 t = texture(uTex, uv);
    c = c * (1. - t.a) + t.rgb;
  }
  o = vec4(c, 1.);
}`;

function init(canvas: HTMLCanvasElement) {
  const hero = canvas.closest<HTMLElement>("[data-hero]")!;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return hero.classList.add("no-gl");

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return hero.classList.add("no-gl");
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = u("uRes"), uCentre = u("uCentre"), uPointer = u("uPointer"), uPull = u("uPull"), uScale = u("uScale"), uLoad = u("uLoad");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dpr = 1, w = 0, h = 0, cx = 0, cy = 0, scale = 1;

  // Where the carabiner sits: beside the last headline line on a wide screen,
  // between headline and text on a phone. The rope always reaches both edges.
  const layout = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const gap = hero.querySelector<HTMLElement>("[data-hero-gap]")!;
    const box = gap.getBoundingClientRect(), top = hero.getBoundingClientRect().top;
    if (w <= 900) {
      cx = w * 0.5;
      cy = box.top - top + box.height / 2;
      scale = Math.min(w * 0.93, (box.height * 0.94) / 0.72);
    } else {
      cx = w * 0.655;
      cy = h * 0.6;
      scale = Math.min(w * 0.46, h * 0.78);
    }
    scale = Math.max(scale, Math.max(cx, w - cx) / 1.64);
  };

  const target = { x: 0, y: 0, on: 0 };
  const ptr = { x: 0.9, y: 0.35, on: 0 };
  const draw = (t: number) => {
    const ease = reduced ? 0.55 : 0.5 - 0.5 * Math.cos((t / 18000) * Math.PI * 2);
    ptr.x += (target.x - ptr.x) * 0.09;
    ptr.y += (target.y - ptr.y) * 0.09;
    ptr.on += (target.on - ptr.on) * 0.05;
    // The pointer pulls away from the carabiner, like a third rope.
    const len = Math.hypot(ptr.x, ptr.y) || 1;
    const f = 0.8 * ptr.on;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uCentre, cx * dpr, cy * dpr);
    gl.uniform1f(uScale, scale * dpr);
    gl.uniform2f(uPointer, ptr.x, ptr.y);
    gl.uniform2f(uPull, (ptr.x / len) * f, (ptr.y / len) * f);
    gl.uniform1f(uLoad, 1.5 + 4 * ease);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let raf = 0, visible = true, ready = false, began = 0;
  const loop = (now: number) => {
    began ||= now;
    draw(now - began + 3000);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!ready) return;
    if (reduced) return draw(0);
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
  };

  if (!reduced) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      target.x = (e.clientX - r.left - cx) / scale;
      target.y = -(e.clientY - r.top - cy) / scale;
      if (target.on === 0 && ptr.on < 0.02) { ptr.x = target.x; ptr.y = target.y; }
      target.on = 1;
    });
    hero.addEventListener("pointerleave", () => (target.on = 0));
    hero.addEventListener("pointercancel", () => (target.on = 0));
  }
  new ResizeObserver(() => { layout(); if (ready) draw(performance.now() - began + 3000); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
  document.addEventListener("visibilitychange", wake);

  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    layout();
    ready = true;
    draw(3000);
    canvas.classList.add("is-ready");
    wake();
  };
  img.src = canvas.dataset.object!;
}

document.querySelectorAll<HTMLCanvasElement>("[data-stress]").forEach(init);
