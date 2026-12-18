// Every frame is a pure function of t (seconds). window.render(t) draws it.
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const easeOut = (p) => 1 - Math.pow(1 - p, 3)
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
const backOut = (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2) }
export const TOTAL = 84

function enter(el, t, start, { dur = 0.45, dy = 14, dx = 0, scale = 1 } = {}) {
  const p = seg(t, start, start + dur), e = easeOut(p)
  el.style.opacity = String(e)
  const s = scale === 1 ? 1 : scale + (1 - scale) * backOut(p)
  el.style.transform = `translate(${(1 - e) * dx}px, ${(1 - e) * dy}px) scale(${s})`
}

// ------------------------------------------------------------ real-app shots
const VW = 848, VH = 386, PAGE_W = 1440
const APP = [
  { a: 15, b: 19, eye: 'The product', title: 'A full React dashboard on top of the pipeline.',
    layers: [{ src: 'home', from: 15, path: '/' }],
    cam: [[15, 104, 0, 1232], [15.6, 104, 0, 1232], [18.7, 104, 640, 1232]] },
  { a: 19, b: 25, eye: 'Overview', title: 'Champion health and drift, at a glance.',
    layers: [{ src: 'overview', from: 19, path: '/overview' }],
    cam: [[19, 104, 0, 1232], [19.6, 104, 0, 1232], [20.2, 104, 96, 1232], [21.5, 104, 96, 1232], [22.1, 100, 280, 830], [23.1, 100, 280, 830], [23.7, 760, 290, 720]],
    rings: [{ box: 'overview.stats', a: 20.2, b: 21.4, label: 'Latest drift score: 0.775 → RETRAIN' },
            { box: 'overview.trend', a: 22.1, b: 23.1, label: 'Drift across 14 monthly runs' },
            { box: 'overview.breakdown', a: 23.8, b: 24.9, label: 'Three detectors, weighted' }] },
  { a: 25, b: 32, eye: 'Step 1 · Serve', title: "Predict a taxi trip's duration. Every call is logged.",
    layers: [{ src: 'predict_form', from: 25, path: '/predictions/try' }, { src: 'predict_result', from: 27.35, path: '/predictions/try', fade: 0.2 },
             { src: 'predict_log', from: 30.1, path: '/predictions/log', fade: 0 }],
    cam: [[25, 104, 0, 1232], [27.7, 104, 0, 1232], [28.4, 720, 170, 700], [30.09, 720, 170, 700], [30.1, 104, 0, 1232], [30.4, 104, 0, 1232], [32, 104, 280, 1232]],
    cursor: { a: 25.4, b: 27.9, path: [[25.4, 760, 420], [26.8, 220, 527], [27.9, 222, 529]], click: 27.2 },
    rings: [{ box: 'predict_result.result', a: 28.5, b: 30.0, label: '19.4 min · model v2 · 12 ms' }] },
  { a: 32, b: 42, eye: 'Step 2 · Monitor', title: 'Upload a month of NYC taxi data. Three detectors score it.',
    layers: [{ src: 'run_ready', from: 32, path: '/monitoring/run' }, { src: 'run_busy', from: 34.15, path: '/monitoring/run', fade: 0.15 },
             { src: 'run_done', from: 36.6, path: '/monitoring/run', fade: 0.25 }],
    cam: [[32, 104, 0, 1232], [36.9, 104, 0, 1232], [37.6, 640, 170, 700], [39.6, 640, 170, 700], [40.4, 640, 600, 700], [42, 640, 620, 700]],
    cursor: { a: 32.3, b: 34.8, path: [[32.3, 760, 300], [33.6, 216, 591], [34.8, 218, 593]], click: 34.0 },
    rings: [{ box: 'run_busy.stop', a: 34.5, b: 36.4, label: 'Stop anytime: nothing is saved' },
            { box: [663, 222, 651, 119], a: 37.7, b: 39.5, label: 'June 2026: 0.775 → RETRAIN' },
            { box: [663, 684, 651, 230], a: 40.5, b: 41.9, label: 'Retraining starts on its own' }] },
  { a: 42, b: 48, eye: 'Monitor · Decide', title: 'Every run and every feature is tracked over time.',
    layers: [{ src: 'history', from: 42, path: '/monitoring/history' }, { src: 'features', from: 44.95, path: '/monitoring/features', fade: 0 }],
    cam: [[42, 104, 0, 1232], [44.94, 104, 110, 1232], [44.95, 104, 0, 1232], [45.4, 104, 0, 1232], [48, 104, 200, 1232]] },
  { a: 54, b: 58, eye: 'Step 4 · Heal', title: "Every retraining decision is recorded, with both models' RMSE.",
    layers: [{ src: 'retraining', from: 54, path: '/retraining' }],
    cam: [[54, 104, 0, 1232], [54.7, 104, 0, 1232], [55.3, 104, 90, 1232], [58, 104, 100, 1232]],
    rings: [{ box: 'retraining.latest', a: 55.4, b: 57.8, label: 'Better RMSE, still rejected: the gates decide' }] },
  { a: 58, b: 65, eye: 'Step 5 · Explain', title: 'Ask why. The RAG assistant answers from the record.',
    layers: [{ src: 'chat_typed', from: 58, path: '/assistant' }, { src: 'chat_pending', from: 59.6, path: '/assistant', fade: 0.12 },
             { src: 'chat_answer', from: 60.7, path: '/assistant', fade: 0.25 }],
    cam: [[58, 104, 0, 1232], [61.3, 104, 0, 1232], [62.1, 130, 170, 1190], [65, 130, 180, 1190]],
    cursor: { a: 58.2, b: 60.1, path: [[58.2, 760, 300], [59.1, 1266, 541], [60.1, 1268, 543]], click: 59.45 },
    rings: [{ box: 'chat_answer.answer', a: 62.2, b: 64.8, label: 'Grounded in retraining event #2, cited as [Source 1]' }] },
  { a: 65, b: 72, eye: 'Architecture', title: 'Deployed on AWS. Only Caddy faces the internet.',
    layers: [{ src: 'architecture', from: 65, path: '/architecture' }],
    cam: [[65, 104, 0, 1232], [65.6, 104, 0, 1232], [66.6, 130, 190, 1180], [68.8, 130, 190, 1180], [69.8, 104, 740, 1232], [72, 104, 800, 1232]],
    rings: [{ box: 'architecture.routes', a: 70.0, b: 71.8, label: '13 endpoints · X-API-Key on all but /health' }] },
]

const EXPL = [['#sA', 0, 4], ['#sB', 4, 9], ['#sC', 9, 15], ['#sI', 48, 54], ['#sM', 72, 78], ['#sN', 78, 84]]
let BOX = {}

function camAt(cam, t) {
  if (t <= cam[0][0]) return cam[0].slice(1)
  for (let i = 0; i < cam.length - 1; i++) {
    const [t0, ...a] = cam[i], [t1, ...b] = cam[i + 1]
    if (t <= t1) { const p = easeInOut(seg(t, t0, t1)); return a.map((v, k) => v + (b[k] - v) * p) }
  }
  return cam[cam.length - 1].slice(1)
}
function resolveBox(b) {
  if (Array.isArray(b)) return b
  const [shot, key] = b.split('.')
  return BOX[shot][key]
}
function sceneFade(t, a, b, first, last) {
  const i = first ? 1 : easeOut(seg(t, a, a + 0.3))
  const o = last ? 1 : 1 - easeInOut(seg(t, b - 0.25, b))
  return i * o
}

function renderApp(t, sc) {
  const app = $('#sApp')
  app.style.display = 'block'
  app.style.opacity = String(sceneFade(t, sc.a, sc.b))
  $('#capeye').textContent = sc.eye
  $('#captitle').textContent = sc.title
  enter($('#capwrap'), t, sc.a + 0.05, { dy: 10 })
  const [cx, cy, cw] = camAt(sc.cam, t)
  const s = VW / cw
  // image layers: newest visible layer on top; previous one underneath while it fades in
  let cur = 0
  sc.layers.forEach((l, i) => { if (t >= l.from) cur = i })
  const L = sc.layers[cur], P = sc.layers[Math.max(0, cur - 1)]
  const fade = L.fade ?? 0.2
  const op = fade === 0 ? 1 : easeOut(seg(t, L.from, L.from + fade))
  for (const [img, layer, o] of [[$('#imgA'), P, 1], [$('#imgB'), L, op]]) {
    const src = `./shots/${layer.src}.png`
    if (!img.src.endsWith(src.slice(1))) img.src = src
    img.style.width = `${PAGE_W * s}px`
    img.style.transform = `translate(${-cx * s}px, ${-cy * s}px)`
    img.style.opacity = String(o)
  }
  $('#imgA').style.display = cur > 0 && op < 1 ? 'block' : 'none'
  $('#winpath').textContent = 'Sentinel-AI  ' + L.path
  // highlight ring
  const ring = $('#ring'), label = $('#ringlabel')
  const r = (sc.rings || []).find((x) => t >= x.a && t < x.b)
  if (r) {
    const [bx, by, bw, bh] = resolveBox(r.box)
    const o = easeOut(seg(t, r.a, r.a + 0.3)) * (1 - seg(t, r.b - 0.2, r.b))
    const x = (bx - cx) * s - 5, y = (by - cy) * s - 5, w = bw * s + 10, h = bh * s + 10
    Object.assign(ring.style, { display: 'block', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, opacity: String(o) })
    label.textContent = r.label; label.style.display = 'block'
    const ly = y - 26 >= 4 ? y - 26 : y + h + 6
    Object.assign(label.style, { display: 'block', left: `${Math.min(Math.max(8, x), VW - 8 - label.offsetWidth)}px`, top: `${Math.max(6, ly)}px`, opacity: String(o),
      transform: `translateY(${(1 - easeOut(seg(t, r.a, r.a + 0.3))) * 6}px)` })
  } else { ring.style.display = 'none'; label.style.display = 'none' }
  // cursor
  const cur2 = $('#cursor'), rip = $('#ripple')
  const c = sc.cursor
  if (c && t >= c.a && t < c.b) {
    const [px, py] = camAt(c.path, t)
    const x = (px - cx) * s, y = (py - cy) * s
    const press = seg(t, c.click - 0.08, c.click + 0.12)
    const o = easeOut(seg(t, c.a, c.a + 0.25)) * (1 - seg(t, c.b - 0.25, c.b))
    Object.assign(cur2.style, { display: 'block', left: `${x - 3}px`, top: `${y - 2}px`, opacity: String(o),
      transform: `scale(${1 - 0.18 * Math.sin(Math.PI * press)})` })
    const rp = seg(t, c.click, c.click + 0.45)
    Object.assign(rip.style, { display: rp > 0 && rp < 1 ? 'block' : 'none', left: `${x}px`, top: `${y}px`,
      opacity: String(1 - rp), transform: `scale(${0.4 + 1.2 * easeOut(rp)})` })
  } else { cur2.style.display = 'none'; rip.style.display = 'none' }
}

// ---- hook chart geometry
const SC = [0.08, 0.13, 0.22, 0.36, 0.55, 0.86]
const PTS = SC.map((v, i) => [20 + 132 * i, 210 - v * 200])
const LENS = PTS.slice(1).map((p, i) => Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1]))
const TOT = LENS.reduce((a, b) => a + b, 0)
function partial(p) {
  let left = p * TOT; const out = [PTS[0]]
  for (let i = 0; i < LENS.length; i++) {
    if (left >= LENS[i]) { out.push(PTS[i + 1]); left -= LENS[i]; continue }
    const f = left / LENS[i]
    out.push([PTS[i][0] + (PTS[i + 1][0] - PTS[i][0]) * f, PTS[i][1] + (PTS[i + 1][1] - PTS[i][1]) * f]); break
  }
  return out
}

window.render = function render(t) {
  for (const [id, a, b] of EXPL) {
    const el = $(id), on = t >= a && (t < b || b === TOTAL)
    el.style.display = on ? 'block' : 'none'
    if (on) el.style.opacity = String(sceneFade(t, a, b, a === 0, b === TOTAL))
  }
  const sc = APP.find((x) => t >= x.a && t < x.b)
  if (sc) renderApp(t, sc); else $('#sApp').style.display = 'none'

  if (t < 4) {
    enter($('#a1'), t, 0.05, { dy: 18 }); enter($('#a2'), t, 0.9, { dy: 18 }); enter($('#acard'), t, 0.2, { dy: 24 })
    const pts = partial(easeInOut(seg(t, 0.4, 2.6)))
    $('#aline').setAttribute('d', 'M' + pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join(' L'))
    const l = pts[pts.length - 1]
    $('#adot').setAttribute('cx', l[0]); $('#adot').setAttribute('cy', l[1]); $('#adot').setAttribute('fill', l[1] < 60 ? '#b42318' : '#0f766e')
    enter($('#abadge'), t, 2.55, { dur: 0.35, dy: 0, scale: 0.6 })
  } else if (t < 9) {
    enter($('#blogo'), t, 4.1, { dur: 0.5, dy: 0, scale: 0.85 })
    $('#bcheck').style.strokeDashoffset = String(1 - easeOut(seg(t, 4.45, 4.85)))
    enter($('#beyebrow'), t, 4.4); enter($('#bhead'), t, 4.55, { dy: 20 }); enter($('#bsub'), t, 5.3, { dy: 10 })
    $('#bwrap').style.transform = `scale(${1 + 0.025 * seg(t, 4, 9)})`
  } else if (t < 15) {
    enter($('#ctitle'), t, 9.1, { dy: 12 })
    $$('.cstep').forEach((el, i) => {
      enter(el, t, 9.3 + 0.12 * i, { dy: 18 })
      const h = easeOut(seg(t, 10.2 + 0.8 * i, 10.5 + 0.8 * i))
      el.style.borderColor = `rgba(15,118,110,${h})`
      el.style.background = `rgb(${255 - (255 - 227) * h},${255 - (255 - 242) * h},${255 - (255 - 239) * h})`
      el.style.transform += ` translateY(${-4 * h}px)`
    })
    $('#cprog').style.width = `${848 * easeInOut(seg(t, 10.2, 14.0))}px`
    enter($('#cloop'), t, 13.4, { dy: 8 })
  } else if (t >= 48 && t < 54) {
    enter($('#ileft'), t, 48.1, { dx: -20, dy: 0 }); enter($('#icard'), t, 48.2, { dy: 20 })
    const marks = [48.75, 49.25, 49.75, 50.25]
    $$('.imark').forEach((m, i) => {
      enter(m, t, marks[i], { dur: 0.3, dy: 0, scale: 0.3 })
      if (i === 2) { const sp = seg(t, marks[i] + 0.25, marks[i] + 0.65); m.style.transform += ` translateX(${Math.sin(sp * Math.PI * 6) * 3 * (1 - sp)}px)` }
    })
    const row = $$('.igate')[2], hp = easeOut(seg(t, 49.75, 50.05))
    Object.assign(row.style, { background: `rgba(254,228,226,${0.7 * hp})`, boxShadow: `0 0 0 6px rgba(254,228,226,${0.7 * hp})`, borderRadius: '4px' })
    enter($('#istat'), t, 50.5, { dy: 16 })
  } else if (t >= 72 && t < 78) {
    enter($('#mtitle'), t, 72.1, { dy: 12 })
    $$('.mtile').forEach((el, i) => enter(el, t, 72.3 + 0.1 * i, { dy: 18 }))
    $$('#sM [data-n]').forEach((el) => {
      const n = Number(el.dataset.n), d = Number(el.dataset.d || 0)
      el.textContent = (n * easeOut(seg(t, 72.5, 73.6))).toFixed(d)
    })
  } else if (t >= 78) {
    enter($('#nlogo'), t, 78.1, { dur: 0.5, dy: 0, scale: 0.85 }); enter($('#ntag'), t, 78.35, { dy: 16 })
    $$('#nchips .chip').forEach((c, i) => enter(c, t, 78.55 + 0.04 * i, { dur: 0.35, dy: 10 }))
    enter($('#nurl'), t, 79.0, { dy: 12 }); enter($('#nnote'), t, 79.3, { dy: 6 })
  }
}

const SHOTS = ['home', 'overview', 'predict_form', 'predict_result', 'predict_log', 'run_ready', 'run_busy', 'run_done',
  'history', 'features', 'retraining', 'chat_typed', 'chat_pending', 'chat_answer', 'architecture']
window.ready = (async () => {
  BOX = await (await fetch('./shots/boxes.json')).json()
  await Promise.all(SHOTS.map((s) => new Promise((ok) => { const i = new Image(); i.onload = ok; i.src = `./shots/${s}.png` })))
  await Promise.all([document.fonts.ready,
    ...['400', '500', '600'].map((w) => document.fonts.load(`${w} 16px "IBM Plex Sans"`)),
    ...['500', '600'].map((w) => document.fonts.load(`${w} 16px "IBM Plex Serif"`))])
  window.render(0)
})()
