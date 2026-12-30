'use client'
// Đo cao độ giọng nói (YIN) rồi so với đường thanh mẫu.
import { get, set } from './state'
export function pitch(pcm, sr) {
  const q = Math.max(1, Math.floor(sr / 12e3)),
    N = Math.floor(pcm.length / q),
    x = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    let s = 0
    for (let k = 0; k < q; k++) s += pcm[i * q + k]
    x[i] = s / q
  }
  const f = sr / q,
    H = Math.round(f * 0.01),
    w = Math.round(f * 0.032),
    lo = Math.floor(f / 420),
    hi = Math.ceil(f / 70),
    fr = []
  let mx = 0
  for (let s = 0; s + w + hi < N; s += H) {
    let en = 0
    for (let i = 0; i < w; i++) en += x[s + i] * x[s + i]
    en = Math.sqrt(en / w)
    mx = Math.max(mx, en)
    const d = new Float32Array(hi + 1)
    let run = 0,
      best = 0,
      bv = 1
    const cm = new Float32Array(hi + 1)
    cm[0] = 1
    for (let t = 1; t <= hi; t++) {
      let v = 0
      for (let i = 0; i < w; i++) {
        const z = x[s + i] - x[s + i + t]
        v += z * z
      }
      d[t] = v
      run += v
      cm[t] = run ? (v * t) / run : 1
    }
    for (let t = lo; t <= hi; t++)
      if (cm[t] < 0.18) {
        while (t + 1 <= hi && cm[t + 1] < cm[t]) t++
        best = t
        bv = cm[t]
        break
      }
    if (!best) {
      for (let t = lo; t <= hi; t++)
        if (cm[t] < bv) {
          bv = cm[t]
          best = t
        }
    }
    let p = best
    if (best > 1 && best < hi) {
      const a = cm[best - 1],
        b = cm[best],
        c = cm[best + 1],
        z = a + c - 2 * b
      if (z) p = best + (a - c) / (2 * z)
    }
    fr.push({ t: s / f, f: bv < 0.3 && p ? f / p : 0, e: en })
  }
  for (const o of fr) if (o.e < mx * 0.12) o.f = 0
  /* sửa nhảy quãng tám */ const v = fr
      .filter((o) => o.f)
      .map((o) => o.f)
      .sort((a, b) => a - b),
    md = v[v.length >> 1] || 0
  for (const o of fr)
    if (o.f) {
      if (o.f > md * 1.75) o.f /= 2
      else if (o.f < md / 1.9) o.f *= 2
    }
  let seg = [],
    cur = [],
    gap = 0
  for (const o of fr) {
    if (o.f) {
      cur.push(o)
      gap = 0
    } else if (cur.length && ++gap > 28) {
      seg.push(cur)
      cur = []
      gap = 0
    }
  }
  if (cur.length) seg.push(cur)
  seg.sort((a, b) => b.length - a.length)
  const g = seg[0] || []
  return g.map((o, i) => {
    const n = g
      .slice(Math.max(0, i - 2), i + 3)
      .map((z) => 12 * Math.log2(z.f / 100))
      .sort((a, b) => a - b)
    return { t: o.t, s: n[n.length >> 1] }
  })
}
const TP = {
  1: [
    [0, 5],
    [1, 5],
  ],
  2: [
    [0, 3],
    [0.25, 2.9],
    [1, 5],
  ],
  3: [
    [0, 2],
    [0.45, 1],
    [0.7, 1.3],
    [1, 3.5],
  ],
  '3h': [
    [0, 2],
    [0.5, 1.1],
    [1, 1],
  ],
  4: [
    [0, 5],
    [0.2, 4.8],
    [1, 1],
  ],
}
export const ST = 2.1
export const tpl = (k, n) =>
  Array.from({ length: n }, (_, i) => {
    const x = n > 1 ? i / (n - 1) : 0,
      p = TP[k]
    let j = 0
    while (j < p.length - 2 && x > p[j + 1][0]) j++
    const [a, b] = [p[j], p[j + 1]]
    return ST * (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - 3)
  })
const rs = (a, n) =>
  Array.from({ length: n }, (_, i) => {
    const x = (i * (a.length - 1)) / (n - 1),
      j = Math.floor(x),
      k = Math.min(a.length - 1, j + 1)
    return a[j] + (a[k] - a[j]) * (x - j)
  })
export const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
/* mốc giọng: trung vị cao độ các lần nói trước */
const base = () => {
  const f = get('f0', [])
  return f.length >= 4 ? [...f].sort((a, b) => a - b)[f.length >> 1] : null
}
function dist(u, k, ref) {
  const t = tpl(k, u.length),
    mu = mean(u),
    mt = mean(t)
  let s = 0
  for (let i = 0; i < u.length; i++) {
    const z = u[i] - mu - (t[i] - mt)
    s += z * z
  }
  const reg = ref == null ? 0 : Math.abs(mu - ref - mt) * 0.35
  return Math.sqrt(s / u.length) + reg
}
export function judge(p, want) {
  /* want: ['1'..] 1 hoặc 2 thanh */ if (p.length < 10) return null
  let y = p.map((o) => o.s)
  y = y.slice(2, -2)
  if (y.length < 8) return null
  const ref = base(),
    K = ['1', '2', '3', '3h', '4'],
    is = (k, w) => k[0] == w[0]
  let best = null,
    mine = 1e9
  if (want.length == 1) {
    const u = rs(y, 24)
    for (const k of K) {
      const d = dist(u, k, ref)
      if (!best || d < best.d) best = { d, k: [k] }
      if (is(k, want[0])) mine = Math.min(mine, d)
    }
  } else {
    /* chỗ ngắt: ưu tiên khoảng lặng */ const n = y.length
    for (let c = 0.32; c <= 0.68; c += 0.04) {
      const i = Math.round(n * c)
      if (i < 4 || n - i < 4) continue
      const a = rs(y.slice(0, i), 16),
        b = rs(y.slice(i), 16),
        mid = ref == null ? null : ref
      for (const k of ['1', '2', '3h', '4'])
        for (const l of K) {
          const ta = tpl(k, 16),
            tb = tpl(l, 16),
            A = [...a, ...b],
            T = [...ta, ...tb]
          const mu = mean(A),
            mt = mean(T)
          let s = 0
          for (let q = 0; q < 32; q++) {
            const z = A[q] - mu - (T[q] - mt)
            s += z * z
          }
          const d = Math.sqrt(s / 32) + (mid == null ? 0 : Math.abs(mu - mid - mt) * 0.2)
          if (!best || d < best.d) best = { d, k: [k, l] }
          if (is(k, want[0]) && is(l, want[1])) mine = Math.min(mine, d)
        }
    }
  }
  if (!best) return null
  const good = best.k.every((k, i) => is(k, want[i])),
    near = mine - best.d
  let sc = Math.round(100 * Math.exp(-Math.max(0, mine - 1) / 5) - near * 9)
  sc = Math.max(5, Math.min(100, sc))
  if (!good) sc = Math.min(sc, near < 0.5 ? 70 : 58)
  return { score: sc, heard: best.k.map((k) => k[0]), good, y, ref }
}
export function remember(y) {
  set('f0', [...get('f0', []), +mean(y).toFixed(2)].slice(-40))
}
// biến điệu: 3+3 đọc 2+3; thanh 3 đứng trước thanh khác chỉ xuống thấp
export function sTone(ps) {
  const t = ps.map((p) => p.slice(-1))
  return t.map((x, i) => (x == '3' && i < t.length - 1 ? (t[i + 1] == '3' ? '2' : '3h') : x))
}
export function chart(p, ks) {
  const Wd = 600,
    H = 190,
    y = p && p.length ? p.map((o) => o.s) : null,
    n = ks.length,
    all = []
  const T = ks.map((k) => (k == '5' ? null : tpl(k, 20)))
  const my = y ? mean(y) : 0
  const mt = mean(
    T.flat()
      .filter((v) => v != null)
      .concat(T.every((t) => !t) ? [0] : []),
  )
  const Y = (v) => H / 2 - (v * H) / (ST * 4 * 1.75)
  let o = `<svg class="chart" viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="none" role="img" aria-label="Đường thanh mẫu và đường giọng của bạn">`
  const cw = (Wd - 40) / n
  T.forEach((t, i) => {
    if (!t) return
    const g = 20 + i * cw + cw * 0.08,
      w = cw * 0.84
    o += `<polyline points="${t.map((v, j) => (g + (j * w) / 19).toFixed(1) + ',' + Y(v - mt).toFixed(1)).join(' ')}" fill="none" stroke="var(--t${ks[i][0]})" stroke-opacity=".32" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`
  })
  if (y) {
    const a = p[0].t,
      b = p[p.length - 1].t || a + 1
    let d = '',
      pr = null
    for (const q of p) {
      const x = 26 + ((q.t - a) / (b - a || 1)) * (Wd - 52)
      d += (pr != null && q.t - pr < 0.045 ? 'L' : 'M') + x.toFixed(1) + ' ' + Y(q.s - my).toFixed(1)
      pr = q.t
    }
    o += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`
  }
  return o + '</svg><p class="mut">Nét mờ dày là thanh mẫu, nét đậm là giọng bạn.</p>'
}
