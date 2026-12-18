// Every frame is a pure function of t (seconds). window.render(t) draws it.
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const easeOut = (p) => 1 - Math.pow(1 - p, 3)
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
const backOut = (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2) }

function enter(el, t, start, { dur = 0.45, dy = 14, dx = 0, scale = 1 } = {}) {
  const p = seg(t, start, start + dur)
  const e = easeOut(p)
  el.style.opacity = String(e)
  const s = scale === 1 ? 1 : scale + (1 - scale) * (scale < 1 ? backOut(p) : e)
  el.style.transform = `translate(${(1 - e) * dx}px, ${(1 - e) * dy}px) scale(${s})`
}

const SCENES = [
  ['#s1', 0, 3], ['#s2', 3, 7], ['#s3', 7, 11], ['#s4', 11, 15], ['#s5', 15, 19], ['#s6', 19, 22],
]

// ---- scene 1 chart geometry
const SCORES = [0.08, 0.13, 0.22, 0.36, 0.55, 0.86]
const PTS = SCORES.map((s, i) => [20 + 132 * i, 210 - s * 200])
const LENS = PTS.slice(1).map((p, i) => Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1]))
const TOTAL = LENS.reduce((a, b) => a + b, 0)
function partialLine(p) {
  let left = p * TOTAL
  const out = [PTS[0]]
  for (let i = 0; i < LENS.length; i++) {
    if (left >= LENS[i]) { out.push(PTS[i + 1]); left -= LENS[i]; continue }
    const f = left / LENS[i]
    out.push([PTS[i][0] + (PTS[i + 1][0] - PTS[i][0]) * f, PTS[i][1] + (PTS[i + 1][1] - PTS[i][1]) * f])
    break
  }
  return out
}

const ANSWER = 'The Segment gate failed: at JFK the Challenger was more than 10% worse than the Champion, so the Champion stayed in production. [Source 1]'
const ANSWER_WORDS = ANSWER.split(' ')
const QUESTION = 'Why was the challenger rejected?'

window.render = function render(t) {
  for (const [id, a, b] of SCENES) {
    const el = $(id)
    const on = t >= a && t < b + (b === 22 ? 1 : 0)
    el.style.display = on ? 'block' : 'none'
    if (!on) continue
    const fadeIn = a === 0 ? 1 : easeOut(seg(t, a, a + 0.3))
    const fadeOut = b === 22 ? 1 : 1 - easeInOut(seg(t, b - 0.25, b))
    el.style.opacity = String(fadeIn * fadeOut)
  }

  // 1 · hook
  if (t < 3) {
    enter($('#s1a'), t, 0.05, { dy: 18 })
    enter($('#s1b'), t, 0.9, { dy: 18 })
    enter($('#s1card'), t, 0.2, { dy: 24 })
    const p = easeInOut(seg(t, 0.4, 2.3))
    const pts = partialLine(p)
    $('#s1line').setAttribute('d', 'M' + pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join(' L'))
    const last = pts[pts.length - 1]
    $('#s1dot').setAttribute('cx', last[0]); $('#s1dot').setAttribute('cy', last[1])
    $('#s1dot').setAttribute('fill', last[1] < 60 ? '#b42318' : '#0f766e')
    enter($('#s1badge'), t, 2.25, { dur: 0.35, dy: 0, scale: 0.6 })
  }

  // 2 · reveal
  if (t >= 3 && t < 7) {
    enter($('#s2logo'), t, 3.1, { dur: 0.5, dy: 0, scale: 0.85 })
    $('#s2check').style.strokeDashoffset = String(1 - easeOut(seg(t, 3.45, 3.85)))
    enter($('#s2eyebrow'), t, 3.4)
    enter($('#s2head'), t, 3.55, { dy: 20 })
    $('#s2 > div').style.transform = `scale(${1 + 0.025 * seg(t, 3, 7)})`
  }

  // 3 · detect
  if (t >= 7 && t < 11) {
    enter($('#s3left'), t, 7.1, { dx: -20, dy: 0 })
    enter($('#s3card'), t, 7.25, { dy: 20 })
    const vals = [0.82, 0.71, 0.78]
    $$('.s3bar').forEach((bar, i) => {
      const p = easeInOut(seg(t, 7.6 + 0.35 * i, 8.35 + 0.35 * i))
      bar.style.width = `${vals[i] * 100 * p}%`
      $$('.s3val')[i].textContent = (vals[i] * p).toFixed(2)
    })
    $('#s3overall').textContent = (0.775 * easeOut(seg(t, 8.5, 9.0))).toFixed(3)
    enter($('#s3stat'), t, 8.9, { dy: 16 })
    enter($('#s3badge'), t, 9.0, { dur: 0.35, dy: 0, scale: 0.5 })
    enter($('#s3note'), t, 9.2, { dy: 0, dx: -8 })
  }

  // 4 · heal
  if (t >= 11 && t < 15) {
    enter($('#s4left'), t, 11.1, { dx: -20, dy: 0 })
    enter($('#s4card'), t, 11.2, { dy: 20 })
    const marks = [11.75, 12.25, 12.75, 13.25]
    $$('.s4mark').forEach((m, i) => {
      enter(m, t, marks[i], { dur: 0.3, dy: 0, scale: 0.3 })
      if (i === 2) {
        const sp = seg(t, marks[i] + 0.25, marks[i] + 0.65)
        const shake = Math.sin(sp * Math.PI * 6) * 3 * (1 - sp)
        m.style.transform += ` translateX(${shake}px)`
      }
    })
    const row = $$('.s4gate')[2]
    const hp = easeOut(seg(t, 12.75, 13.05))
    row.style.background = `rgba(254,228,226,${0.7 * hp})`
    row.style.boxShadow = `0 0 0 6px rgba(254,228,226,${0.7 * hp})`
    row.style.borderRadius = '4px'
    enter($('#s4stat'), t, 13.5, { dy: 16 })
  }

  // 5 · explain
  if (t >= 15 && t < 19) {
    enter($('#s5left'), t, 15.1, { dx: -20, dy: 0 })
    enter($('#s5app'), t, 15.2, { dy: 20 })
    const sent = t >= 16.5
    const typed = Math.round(QUESTION.length * seg(t, 15.5, 16.25))
    const input = $('#s5input')
    if (!sent && typed > 0) { input.textContent = QUESTION.slice(0, typed); input.className = '' }
    else { input.textContent = 'Ask about drift, monitoring runs or retraining'; input.className = 'text-faint' }
    $('#s5caret').style.opacity = sent ? '0' : (Math.floor(t * 2.5) % 2 === 0 || (t > 15.45 && t < 16.3) ? '1' : '0')
    $('#s5caret').style.display = typed > 0 && !sent ? 'inline-block' : 'none'
    const press = seg(t, 16.38, 16.5)
    $('#s5btn').style.transform = `scale(${1 - 0.08 * Math.sin(press * Math.PI)})`
    $('#s5user').style.display = sent ? 'flex' : 'none'
    if (sent) enter($('#s5user'), t, 16.5, { dur: 0.3, dy: 10 })
    const thinking = t >= 16.6 && t < 17.0
    $('#s5think').style.display = thinking ? 'flex' : 'none'
    $('#s5spin').style.transform = `rotate(${t * 720}deg)`
    const answered = t >= 17.0
    $('#s5bot').style.display = answered ? 'flex' : 'none'
    if (answered) {
      enter($('#s5bot'), t, 17.0, { dur: 0.3, dy: 10 })
      const n = Math.ceil(ANSWER_WORDS.length * seg(t, 17.0, 17.55))
      const shown = ANSWER_WORDS.slice(0, Math.max(1, n)).join(' ')
      $('#s5text').innerHTML = shown.replace('[Source 1]', '<span class="font-semibold text-accent-strong">[Source 1]</span>')
    }
  }

  // 6 · outro
  if (t >= 19) {
    enter($('#s6logo'), t, 19.1, { dur: 0.5, dy: 0, scale: 0.85 })
    enter($('#s6tag'), t, 19.35, { dy: 16 })
    $$('#s6chips .chip').forEach((c, i) => enter(c, t, 19.55 + 0.05 * i, { dur: 0.35, dy: 10 }))
    enter($('#s6url'), t, 20.0, { dy: 12 })
  }
}

window.ready = Promise.all([
  document.fonts.ready,
  ...['400', '500', '600'].map((w) => document.fonts.load(`${w} 16px "IBM Plex Sans"`)),
  ...['500', '600'].map((w) => document.fonts.load(`${w} 16px "IBM Plex Serif"`)),
])
window.render(0)
