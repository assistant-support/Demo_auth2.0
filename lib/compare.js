'use client'
// So câu máy nghe được với câu mẫu, theo từng âm tiết: đúng, lệch thanh, sai.
import { D, toks } from './data'
const DG = '零一二三四五六七八九'
export function n2z(n) {
  n = +n
  if (n < 10) return DG[n]
  if (n < 20) return '十' + (n % 10 ? DG[n % 10] : '')
  for (const [v, c] of [
    [1e4, '万'],
    [1e3, '千'],
    [100, '百'],
    [10, '十'],
  ])
    if (n >= v) {
      const h = Math.floor(n / v),
        r = n % v
      return n2z(h) + c + (r ? (r < v / 10 ? '零' : '') + n2z(r) : '')
    }
  return ''
}
export const norm = (t) =>
  t
    .replace(/[,，](?=\d{3})/g, '')
    .replace(/(\d+)%/g, (_, n) => '百分之' + n2z(n))
    .replace(/\d{1,8}/g, n2z)
    .replace(/[^\u4e00-\u9fff]/g, '')
// c: câu dạng nén
export const syl = (c) => toks(c).flatMap(([w, p]) => [...w].map((x, i) => [x, p.split(' ')[i] || '']))
export function cmp(c, txt) {
  const a = syl(c),
    b = [...norm(txt)].map((c) => [c, D.CH[c] || '']),
    n = a.length,
    m = b.length,
    co = (x, y) => {
      if (x[0] == y[0] || (x[1] && x[1] == y[1])) return 0
      const p = x[1].slice(0, -1),
        q = y[1].slice(0, -1)
      if (p && p == q) return x[1].slice(-1) == '5' || y[1].slice(-1) == '5' ? 0 : 0.5
      return 1.2
    }
  const D = Array.from({ length: n + 1 }, (_, i) =>
    Array(m + 1)
      .fill(0)
      .map((_, j) => (i ? (j ? 0 : i) : j)),
  )
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + co(a[i - 1], b[j - 1]))
  const r = a.map((x) => ({ c: x[0], p: x[1], s: 'bad', h: '' }))
  let i = n,
    j = m
  while (i > 0) {
    if (j > 0 && Math.abs(D[i][j] - D[i - 1][j - 1] - co(a[i - 1], b[j - 1])) < 1e-9) {
      const c = co(a[i - 1], b[j - 1])
      r[i - 1].s = c == 0 ? 'ok' : c == 0.5 ? 'ton' : 'bad'
      r[i - 1].h = b[j - 1][0]
      i--
      j--
    } else if (Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-9) i--
    else j--
  }
  for (const x of r) if (x.p == 'r5' && x.s == 'bad') x.s = 'ok'
  return { r, score: Math.round((100 * r.reduce((t, x) => t + (x.s == 'ok' ? 1 : x.s == 'ton' ? 0.5 : 0), 0)) / n) }
}
