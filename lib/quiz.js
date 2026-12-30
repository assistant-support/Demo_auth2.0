'use client'
// Tạo câu hỏi: từ vựng, câu và bài kiểm tra mỗi bài. Đề HSK nằm ở lib/hsk.js.
import { D, pick, plain, sents, short, shuf, toks } from './data'
import { strength, word } from './srs'
import { canSay } from './voice'

const near = (w, n) => {
  const x = D.W.get(w)
  const same = D.list.filter(y => y.w !== w && y.l === x.l && y.m !== x.m)
  const twin = same.filter(y => [...y.w].some(c => w.includes(c)))
  const size = same.filter(y => y.w.length === w.length)
  const r = [...pick(twin, 1), ...pick(size.length > 9 ? size : same, n + 2)]
  return [...new Map(r.map(y => [y.m, y])).values()].slice(0, n)
}
export const sentOf = (w, ex, les) => {
  const own = les && sents(les).find(s => toks(s.c).some(t => t[0] === w))
  return own || (ex?.[w] ? { c: ex[w][0], v: '' } : null)
}
export function wordQ(w, t, ex, les) {
  const x = D.W.get(w), b = { w, id: w }
  if (t === 'cloze') {
    const s = sentOf(w, ex, les)
    if (!s || s.c.length > 90) return wordQ(w, 'vz', ex, les)
    return { ...b, k: 'cloze', c: s.c, v: s.v, hint: short(x.m), o: shuf([w, ...near(w, 3).map(y => y.w)]), a: w }
  }
  if (t === 'av') return { ...b, k: 'mc', au: w, ask: 'Nghe và chọn nghĩa', o: shuf([short(x.m), ...near(w, 3).map(y => short(y.m))]), a: short(x.m) }
  if (t === 'zv') return { ...b, k: 'mc', big: w, ask: 'Từ này nghĩa là gì?', o: shuf([short(x.m), ...near(w, 3).map(y => short(y.m))]), a: short(x.m) }
  if (t === 'vz') return { ...b, k: 'mc', vi: short(x.m), ask: 'Chọn từ đúng', hz: 1, o: shuf([w, ...near(w, 3).map(y => y.w)]), a: w }
  if (t === 'speak') return { ...b, k: 'speak', c: w, v: short(x.m) }
  return { ...b, k: 'type', vi: short(x.m), a: w, p: x.p }
}
// Từ càng thuộc thì bài tập càng khó: nhận mặt chữ -> nghe -> điền -> tự viết, tự nói
export function reviewQ(w, ex, only) {
  const s = strength(word(w))
  let t = only || [['zv', 'av'], ['av', 'vz', 'cloze', 'zv'], ['type', 'cloze', 'speak', 'av'], ['type', 'speak', 'cloze']][s][(Math.random() * [2, 4, 4, 3][s]) | 0]
  if (t === 'speak' && !canSay()) t = 'type'
  return wordQ(w, t, ex)
}
const meanQ = (s, pool, once) => ({ k: 'mc', au: plain(s.c), once, ask: 'Nghe và chọn nghĩa đúng', c: s.c, v: s.v, o: shuf([s.v, ...pick(pool.filter(x => x.v !== s.v), 3).map(x => x.v)]), a: s.v })
export const listenQ = meanQ
const orderQ = s => ({ k: 'order', c: s.c, v: s.v })
const readQ = (u, q) => ({ k: 'mc', text: u.r.map(x => x.c), ask: q[0], hz: 1, o: shuf(q.slice(1)), a: q[1] })
const dlgQ = (u, q, once) => ({ k: 'mc', lines: u.d, once, ask: q[0], hz: 1, o: shuf(q.slice(1)), a: q[1] })
const okOrder = s => { const n = toks(s.c).length; return n >= 4 && n <= 11 }

export function lessonTest(u, ex) {
  const ws = shuf(u.words), core = shuf(u.words.filter(w => sents(u).some(s => toks(s.c).some(t => t[0] === w))))
  const S = shuf(sents(u)), take = [...new Set([...core.slice(0, 5), ...ws])]
  const q = [
    ...take.slice(0, 2).map(w => wordQ(w, 'zv')), ...take.slice(2, 4).map(w => wordQ(w, 'av')), ...take.slice(4, 5).map(w => wordQ(w, 'vz')), ...take.slice(5, 7).map(w => wordQ(w, 'type')),
    ...take.slice(7, 10).map(w => wordQ(w, 'cloze', ex, u)),
    ...S.slice(0, 2).map(s => meanQ(s, S)), ...S.filter(okOrder).slice(0, 2).map(orderQ),
    ...u.dq.map(x => dlgQ(u, x)), ...u.rq.map(x => readQ(u, x)),
  ]
  if (canSay()) q.push(...pick(u.d, 2).map(s => ({ k: 'speak', c: s.c, v: s.v, pass: 60 })))
  return q
}
export function levelCheck(us) {
  const ws = pick(us.flatMap(u => u.words), 22), S = us.flatMap(sents)
  return shuf([...ws.slice(0, 8).map(w => wordQ(w, 'zv')), ...ws.slice(8, 15).map(w => wordQ(w, 'av')), ...ws.slice(15, 22).map(w => wordQ(w, 'type')), ...pick(S, 5).map(s => meanQ(s, S)), ...pick(S.filter(okOrder), 3).map(orderQ)])
}
