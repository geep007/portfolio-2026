import { createBurn, clamp, ss } from './burn.js';
// Three shots, in order. Powers and dates: December 2026 news coverage. 0.3 TW = 9 mJ / 30 fs.
const SHOTS = [
  { r: .02, hold: .75, k: 'Today', b: .3, c: '9 millijoules in 30 femtoseconds, TIFR Hyderabad' },
  { r: .095, hold: 1, k: 'From February 2027', b: 'ELI, Europe', c: 'Experiments at the Extreme Light Infrastructure' },
  { r: .275, hold: 1.5, k: 'From mid-2027', b: 1000, c: '1 petawatt, with the TRISHUL laser at TIFR Hyderabad' },
  { k: 'The goal', b: 'Fusion', c: '' },
];
const BURN = 4.6, FADE = .9; // seconds for the sheet to go, and for a new one to arrive
const E3 = x => 1 - Math.pow(1 - clamp(x), 3);

export function mountBurn(root, { onEvent = () => {}} = {}) {
  const $ = s => root.querySelector(s), cv = $('canvas'), sun = { get el() { const v = $('video'); return v.readyState >= 2 ? v : $('.sun'); } }, name = $('.nm');
  const k = $('.k'), b = $('.b'), c = $('.c'), tip = $('.tip'), wm = $('.wm');
  const burn = createBurn(cv, { sun, name });
  if (!burn) { root.classList.add('still'); return null; }
  const wide = () => cv.clientWidth / cv.clientHeight > 1.15;
  const spot = i => wide() ? [[.34, .04], [.30, -.02], [.36, -.01]][i] : [[0, -.02], [-.03, -.05], [.06, -.07]][i];
  let ev = { fires: [], from: null, aim: [0, 0], all: null, slide: null }, par = [0, 0], want = [0, 0], shown = '';
  const put = (i, n) => { const s = SHOTS[i], t = typeof s.b === 'number' ? (n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toFixed(1)) + ' TW' : s.b; const id = i + t; if (id === shown) return; shown = id; k.textContent = s.k; b.textContent = t; c.textContent = s.c; };
  function draw(now) {
    const n = ev.fires.length, sl = ev.slide == null ? 0 : now - ev.slide;
    let shots = ev.fires.map((f, i) => ({ x: f.x, y: f.y, r: SHOTS[i].r, age: now - f.t })), all = ev.all == null ? 0 : clamp((now - ev.all) / BURN);
    let text = 1, light = false;
    if (ev.from != null) { const q = clamp((now - ev.from) / SHOTS[n].hold), s = SHOTS[n]; put(n, typeof s.b === 'number' ? s.b * q * q : 0); text = q; }
    else if (n && !all) { put(n - 1, SHOTS[n - 1].b); }
    if (all) { const a = now - ev.all; if (a < 1.1) text = 1 - ss(.2, .8, a); else { put(3); text = ss(BURN * .62, BURN * .82, a) * (1 - ss(0, .5, sl)); light = true; } }
    if (!n && ev.from == null && !all) text = 0;
    root.classList.toggle('light', light && !(sl > .5));
    [k, b, c].forEach(e => e.style.opacity = text);
    wm.style.opacity = all ? (light ? text : 1 - ss(0, .5, now - ev.all)) : 1; if (ev.slide != null && sl > FADE * .6) wm.style.opacity = ss(FADE * .6, FADE, sl);
    const last = ev.fires[n - 1], fa = last ? now - last.t : 9, pw = [.35, .6, 1.25][n - 1] || 0;
    const q = ev.from != null ? clamp((now - ev.from) / SHOTS[n].hold) : 0, w = wide(), z = ss(0, 1, all);
    // the Sun starts close behind the paper and settles back as the sheet goes
    const R = (w ? .95 : .80) + ((w ? .43 : .40) - (w ? .95 : .80)) * z, from = w ? [.34, 0] : [0, -.05], to = w ? [.30, 0] : [0, -.10];
    const st = { t: now, shots, all: all ? .02 + Math.pow(all, 1.5) * .98 : 0, charge: q, aim: ev.aim, flash: fa < 2 ? pw * Math.exp(-fa * 9) : 0, flashAt: last ? [last.x, last.y] : [0, 0], par, sunR: R, sunC: [from[0] + (to[0] - from[0]) * z, from[1] + (to[1] - from[1]) * z], slide: 0 };
    if (ev.slide != null) { // a clean sheet comes up over the Sun
      st.shots = []; st.all = 0; st.slide = -(1 - E3(sl / FADE)); st.sunR = w ? .43 : .40; st.sunC = to; st.flash = 0; st.heat = 1; }
    burn.draw(st);
  }
  const api = { draw, set: e => (ev = { fires: [], from: null, aim: [0, 0], all: null, slide: null, ...e }), spot, par: p => (par = p) };

  // ---- live
  const t0 = performance.now(), T = () => (performance.now() - t0) / 1000;
  let on = true, idle = T(), touched = false;
  const say = s => { tip.textContent = s; tip.style.opacity = s ? 1 : 0; };
  const fire = (now, own) => { const i = ev.fires.length; ev.fires.push({ t: now, x: ev.aim[0], y: ev.aim[1] }); ev.from = null; idle = now; if (own) onEvent('laser_shot', { shot: String(i + 1) }); say(''); };
  const start = (at, own) => { const n = ev.fires.length; if (own && ev.from != null && !ev.own) { ev.own = true; if (!touched) { touched = true; onEvent('laser_first_press', {}); } return; } if (ev.from != null || n > 2 || ev.all != null) return; if (n && T() - ev.fires[n - 1].t < .5) return; if (own && !touched) { touched = true; onEvent('laser_first_press', {}); }
    const d = spot(n), lim = [.3, .22, .05][n]; ev.aim = at ? [clamp(at[0], d[0] - lim, d[0] + lim), clamp(at[1], d[1] - lim * .8, d[1] + lim * .8)] : d; ev.from = T(); ev.own = own; say(''); };
  const again = () => { if (ev.all != null && ev.slide == null && T() - ev.all > BURN + .5) { ev.slide = T(); say(''); onEvent('laser_again', {}); return true; } };
  const at = e => { const r = cv.getBoundingClientRect(), m = Math.min(r.width, r.height); return [(e.clientX - r.left - r.width / 2) / m, -(e.clientY - r.top - r.height / 2) / m]; };
  cv.addEventListener('pointerdown', e => { if (e.button) return; if (again()) return; start(at(e), true); });
  root.addEventListener('pointermove', e => { const p = at(e); want = [clamp(p[0], -1, 1), clamp(p[1], -1, 1)]; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  $('button').addEventListener('click', () => again() || start(null, true));
  new IntersectionObserver(([x]) => { on = x.isIntersecting; if (on) requestAnimationFrame(loop); }).observe(cv);
  function loop() {
    if (!on) return;
    const now = T(), n = ev.fires.length;
    // a tap is enough: once started, the shot always completes
    if (ev.from != null && now - ev.from >= SHOTS[n].hold) fire(now, ev.own);
    const wait = now - idle;
    if (ev.all == null && ev.from == null) {
      if (n < 3) { if (wait > 1.4 + (n ? 1.2 : 0)) say(n ? 'Again' : 'Press the paper'); if (wait > (touched ? 9 : n ? 5 : 4.5) && !document.hidden) start(null, false); }
      else if (wait > 2.6) { ev.all = now; onEvent(touched ? 'laser_finished' : 'laser_played', {}); }
    }
    if (ev.all != null && ev.slide == null && now - ev.all > BURN + 1.5) say('Press for a new sheet');
    if (ev.slide != null && now - ev.slide > FADE) { ev = { fires: [], from: null, aim: [0, 0], all: null, slide: null }; shown = ''; idle = now; }
    par[0] += (want[0] - par[0]) * .06; par[1] += (want[1] - par[1]) * .06;
    draw(now); requestAnimationFrame(loop);
  }
  addEventListener('resize', () => draw(T())); document.addEventListener('visibilitychange', () => { idle = T(); });
  loop(); return api;
}
