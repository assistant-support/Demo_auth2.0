'use client'
// Lịch ôn cho từ và cho cấu trúc, tính bằng thuật toán FSRS (thuật toán Anki đang dùng).
import { createEmptyCard, fsrs, Rating } from 'ts-fsrs'
import { all, count, get, set, today } from './state'
import { PASS } from './summary'
const F = fsrs({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 })
const at = d => new Date(d * 864e5 + 432e5)
const card = (e, t) => e && e.s ? { due: at(e.d), stability: e.s, difficulty: e.f, elapsed_days: Math.max(0, t - e.la), scheduled_days: e.d - e.la, learning_steps: 0, reps: e.r, lapses: e.l, state: e.st, last_review: at(e.la) } : createEmptyCard(at(t))
export const word = w => { const e = get('w:' + w); return e && !e.x ? e : null }
export const point = id => get('g:' + id) || null
// g: 1 quên, 2 khó, 3 nhớ, 4 dễ
function mark(key, e, g) {
  const t = today()
  if (e && e.la === t && e.s && (g > 1 || e.d === t + 1)) return // trong một ngày chỉ tính lần đầu, trừ khi sau đó lại quên
  const c = F.next(card(e, t), at(t), [0, Rating.Again, Rating.Hard, Rating.Good, Rating.Easy][g]).card
  set(key, { ...e, d: g === 1 ? t + 1 : Math.max(t + 1, Math.floor(c.due / 864e5)), s: +c.stability.toFixed(2), f: +c.difficulty.toFixed(2), r: c.reps, l: c.lapses, st: c.state, la: t, ad: e?.ad ?? t })
  count(e ? 'rv' : 'nw')
}
export const review = (w, g) => mark('w:' + w, word(w), g)
export const reviewPoint = (id, g) => mark('g:' + id, point(id) || { s: 0, ad: today() }, g)
export function learn(w) { if (!word(w)) { const t = today(); set('w:' + w, { d: t + 1, s: 0, f: 0, r: 0, l: 0, st: 0, la: t, ad: t }); count('nw') } }
export function know(w, after) { const t = today(); if (!word(w)) set('w:' + w, { d: t + (after || 20 + ((Math.random() * 25) | 0)), s: Math.max(8, Math.min(30, after || 30)), f: 5, r: 1, l: 0, st: 2, la: t, ad: t }) }
export const drop = w => set('w:' + w, { ...get('w:' + w), x: 1 })
export const note = (w, n) => set('w:' + w, { ...get('w:' + w), n: n.slice(0, 200) })
export const book = () => all('w:').map(k => k.slice(2)).filter(word)
export const due = () => { const t = today(); return book().filter(w => word(w).d <= t).sort((a, b) => word(a).d - word(b).d || word(a).s - word(b).s) }
// 0 mới, 1 đang nhớ, 2 khá chắc, 3 thuộc
export const strength = e => !e || !e.s ? 0 : e.s < 5 ? 1 : e.s < 21 ? 2 : 3
// xác suất còn nhớ hôm nay, từ 0 đến 1
export const recall = e => (e && e.s ? F.get_retrievability(card(e, today()), at(today()), false) : 0)
// Cấu trúc đã học: ba cấu trúc của mỗi bài đã xong phần Ngữ pháp hoặc đã đạt kiểm tra
export const points = () => all('l:').filter(k => { const l = get(k); return l.st?.np || l.b >= PASS }).flatMap(k => [0, 1, 2].map(i => k.slice(2) + '#' + i))
