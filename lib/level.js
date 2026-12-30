'use client'
// Kiểm tra trình độ, kết luận cấp, và lộ trình học tính từ kết quả đó.
import { D, level, pick, short, shuf, toks } from './data'
import { all, get, set, today } from './state'
import { know, learn, word } from './srs'
import { wordQ } from './quiz'
import { drill } from './hsk'
import { alike } from './learned'
import { canon } from './ear'
import { PASS } from './summary'

export const UP = 80 // đúng từ mức này thì coi là vững cấp đó, làm tiếp cấp sau
export const SK = { tu: 'Từ vựng', np: 'Ngữ pháp', ng: 'Nghe', do: 'Đọc', vi: 'Viết' }
/* ---------- đề của một cấp: hai từ mỗi bài, bốn cấu trúc, nghe, đọc, viết ---------- */
export async function levelTest(lv) {
  const us = await level(lv), q = [], G = us.flatMap(u => [0, 1, 2].map(i => ({ u, i, id: u.id + '#' + i })))
  for (const u of us) {
    const inText = new Set([...u.d, ...u.r].flatMap(s => toks(s.c).map(t => t[0]))), a = shuf(u.words.filter(w => inText.has(w))), b = shuf(u.words.filter(w => !inText.has(w)))
    const [x, y] = [a[0] || b[0], b[0] || a[1]]
    if (x) q.push({ ...wordQ(x, 'av'), les: u.id, sk: 'tu' }); if (y && y !== x) q.push({ ...wordQ(y, 'zv'), les: u.id, sk: 'tu' })
  }
  const keys = [...new Set(G.flatMap(g => (D.gk[g.id] || []).flat()))]
  let n = 0
  for (const g of shuf(G)) {
    if (n > 3) break
    const hit = shuf(g.u.g[g.i].x).map(s => { const T = toks(s.c).map(t => t[0]), z = (D.gk[g.id] || []).find(k => k.every(y => T.includes(y))); return z && [s, z, T] }).find(Boolean)
    if (!hit) continue
    const [s, z, T] = hit, a = pick(z, 1)[0], same = D.gk[g.id].flat(), o = pick(keys.filter(k => !same.includes(k) && !same.some(y => alike(y, k)) && !T.includes(k) && Math.abs(k.length - a.length) < 2), 3)
    if (o.length < 3) continue
    q.push({ k: 'cloze', c: s.c, v: s.v, ask: 'Chọn từ điền vào câu', o: shuf([a, ...o]), a, les: g.u.id, sk: 'np' }); n++
  }
  const w2 = shuf(us.flatMap(u => u.words)).filter(w => w.length > 1 && !q.some(x => x.w === w)).slice(0, 2).map(w => ({ ...wordQ(w, 'type'), les: D.W.get(w).les, sk: 'vi' }))
  const L = (await Promise.all((lv === 1 ? [['rep', 2], ['tq', 1]] : [['dq', 2], ['tq', 2]]).map(([p, k]) => drill(lv, p, k)))).flat().map(x => ({ ...x, sk: 'ng' })), R = (await drill(lv, 'rq', lv > 1 ? 5 : 4)).map(x => ({ ...x, sk: 'do' }))
  return [...shuf(q), ...w2, ...L, ...R].map(x => ({ ...x, unk: 1 }))
}
/* ---------- đề phát âm: đủ các âm đầu khó, vần khó và bốn thanh ---------- */
export const SAY = [['老师', 'thầy cô giáo'], ['中国', 'Trung Quốc'], ['出租车', 'xe taxi'], ['认识', 'quen biết'], ['再见', 'tạm biệt'], ['去年', 'năm ngoái'], ['学习', 'học tập'], ['苹果', 'quả táo'], ['女儿', 'con gái'], ['电影', 'phim'],
  ['我/是/学生/，/他/是/老师/。', 'Tôi là học sinh, anh ấy là thầy giáo.'], ['今天/天气/很/好/。', 'Hôm nay thời tiết đẹp.'], ['请问/，/火车站/在/哪儿/？', 'Xin hỏi, ga tàu ở đâu?'], ['这/件/衣服/多少/钱/？', 'Bộ quần áo này bao nhiêu tiền?'], ['我/想/吃/三/个/包子/，/再/要/一:yi2/个/菜/。', 'Tôi muốn ăn ba cái bánh bao, thêm một món nữa.']]
export const sayTest = () => SAY.map(([c, v]) => ({ k: 'speak', c, v, pass: 60, play: 1, sk: 'noi' }))
const has = (w, k) => (D.W.get(w)?.p || '').split(' ').some(s => { const [a, f, t] = canon(s); return k === 'i:' + a || k === 'f:' + f || k === 't:' + t })
export function soundQ(ks, n) { // từ chứa âm cần luyện, ưu tiên từ đã học
  const mine = D.list.filter(x => word(x.w) && x.w.length < 4), pool = mine.length > 60 ? mine : D.list.filter(x => x.l < 3 && x.w.length < 4), out = []
  const by = ks.map(k => shuf(pool.filter(x => has(x.w, k)).concat(pool.filter(x => has(x.w, k)).length < 4 ? D.list.filter(x => x.l < 4 && x.w.length < 4 && has(x.w, k)) : [])))
  for (let i = 0; out.length < n && i < n; i++) for (const b of by) { const x = b[i]; if (x && out.length < n && !out.some(y => y.c === x.w)) out.push({ k: 'speak', c: x.w, v: short(x.m), pass: 75, play: 1 }) }
  return out
}

/* ---------- kết luận ---------- */
// R: {1: [{q, got, n}...], 2: ...}; pro: kết quả phát âm; zero: chưa học bao giờ
export function conclude(R, pro, zero) {
  const t = today(), P = { v: 1, day: t, p: {}, sk: {}, weak: [], quick: [], miss: [], pro: pro || null }, lvs = Object.keys(R).map(Number).sort()
  const good = [], tested = new Set()
  let top = 0
  for (const lv of lvs) {
    const a = R[lv], r = a.reduce((s, x) => s + x.got, 0), n = a.reduce((s, x) => s + x.n, 0), p = Math.round((100 * r) / n)
    P.p[lv] = p
    for (const x of a) { const s = (P.sk[x.q.sk] ||= [0, 0]); s[0] += x.got; s[1] += x.n; if (x.q.w) { tested.add(x.q.w); if (!x.got) P.miss.push(x.q.w) } }
    const L = D.index.filter(x => x.lv === lv), wrong = id => a.some(x => x.q.les === id && !x.got)
    if (p >= UP && top === lv - 1) { top = lv; for (const x of L) (wrong(x.id) ? P.weak : good).push(x.id) } else if (p >= 60) for (const x of L) if (!wrong(x.id)) P.quick.push(x.id) // biết phần lớn: chỉ cần qua bài kiểm tra của bài đó
  }
  const next = Math.min(5, top + 1)
  P.lv = top; P.near = top < 5 ? P.p[next] ?? null : null
  P.start = zero ? 'h1-1' : top === 5 ? 'h5-16' : D.index.find(x => x.lv === next).id
  P.good = good
  return P
}
// ghi kết quả vào tiến độ: bài đã biết, từ đã biết, từ sai
export async function settle(P) {
  const miss = new Set(P.miss), us = (await Promise.all([...new Set(P.good.map(x => +x[1]))].map(level))).flat()
  for (const u of us) {
    if (!P.good.includes(u.id)) continue
    const l = get('l:' + u.id, { st: {} })
    if (!(l.b >= PASS)) set('l:' + u.id, { ...l, b: 100, sk: 1, d: P.day })
    // từ của bài đã biết: hẹn kiểm tra lại rải trong năm tuần tới, để kiến thức cũ không bị bỏ quên
    for (const w of u.words) if (!miss.has(w)) know(w, 3 + ((Math.random() * 32) | 0))
  }
  P.miss.forEach(learn)
  const s = get('s', {}); set('s', { ...s, from: P.start, lv: +P.start[1], xl: +P.start[1] })
  set('lv', P)
  if (!get('mt')) set('mt', { lv: Math.min(5, +P.start[1] + 1), day: P.day + 90 })
}
export const placed = () => get('lv')

/* ---------- lộ trình ---------- */
export const quick = id => !!placed()?.quick?.includes(id) && !passed(id)
const passed = id => get('l:' + id)?.b >= PASS
export function route() {
  const P = placed(); if (!P) return null
  const ok = id => (get('l:' + id)?.ok || 0) >= P.day && passed(id)
  const base = P.weak.map(id => ({ ...D.index.find(x => x.id === id), ok: ok(id) })), left = base.filter(x => !x.ok), start = D.index.findIndex(x => x.id === P.start), goal = get('mt', { lv: Math.min(5, +P.start[1] + 1), day: P.day + 90 })
  const news = D.index.filter((x, i) => (i >= start || x.lv >= +P.start[1]) && !P.weak.includes(x.id)), stage = [1, 2, 3, 4, 5].filter(n => n >= +P.start[1] && n <= Math.max(goal.lv, +P.start[1])).map(n => { const L = news.filter(x => x.lv === n).map(x => ({ ...x, ok: passed(x.id), sk: get('l:' + x.id)?.sk })); return { lv: n, L, left: L.filter(x => !x.ok), words: L.filter(x => !x.ok).reduce((s, x) => s + x.n, 0) } })
  const todo = stage.flatMap(s => s.left), days = Math.max(1, goal.day - today()), words = stage.reduce((s, x) => s + x.words, 0)
  return { P, base, left, stage, next: todo[0] || news.find(x => !passed(x.id)), goal, days, todo: todo.length + left.length, week: Math.ceil(((todo.length + left.length) * 7) / days), wday: Math.ceil(words / days), low: [1, 2, 3, 4].filter(n => n < +P.start[1]) }
}
export const exams = lv => all('x:').map(k => get(k)).filter(x => x.lv === lv).sort((a, b) => b.tot - a.tot)[0]
