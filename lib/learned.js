'use client'
// Luyện tập chỉ bằng từ và cấu trúc đã học.
import { D, level, parse, pick, plain, pool, sents, short, shuf, toks } from './data'
import { all, get, me, today } from './state'
import { book, point, points, recall, strength, word } from './srs'
import { canSay } from './voice'

// chữ đứng riêng được coi là đã biết khi đã học từ này
const AL = { 红: '红色', 白: '白色', 黑: '黑色', 黄: '黄色', 蓝: '蓝色', 绿: '绿色', 杯: '杯子', 没: '没有', 桌: '桌子', 伞: '雨伞', 话: '说话', 站: '车站', 课: '上课', 儿: '哪儿', 瓶: '瓶子', 裙: '裙子' }
const HAN = /[\u4e00-\u9fff]/
export function vocab() {
  const w = all('w:').map(k => k.slice(2)), S = new Set(w), C = new Set(w.join(''))
  // từ ghép không có trong danh sách HSK (吃饭, 每天) thì xét từng chữ
  const has = t => S.has(t) || D.names.has(t) || (AL[t] && S.has(AL[t])) || (!D.W.has(t) && [...t].every(c => C.has(c) || !HAN.test(c)))
  return { S, n: S.size, words: book(), has, ok: c => toks(c).every(x => has(x[0])) }
}
let memo = {}
// Mọi câu mà người học đọc được trọn vẹn
export async function knownSents(v = vocab()) {
  const key = me() + v.n
  if (memo.key === key) return memo.P
  const top = Math.max(1, ...v.words.map(w => D.W.get(w)?.l || 1)), out = new Map()
  for (let n = 1; n <= top; n++) {
    const [us, p] = await Promise.all([level(n), pool(n)])
    for (const u of us) {
      u.g.forEach((g, i) => g.x.forEach(s => out.set(s.c, { c: s.c, v: s.v, les: u.id, g: i })))
      for (const s of sents(u)) if (!out.has(s.c)) out.set(s.c, { c: s.c, v: s.v, les: u.id, g: -1 })
    }
    for (const s of p) if (!out.has(s.c)) out.set(s.c, s)
  }
  const P = [...out.values()].filter(s => v.ok(s.c)), by = new Map()
  for (const s of P) for (const [w] of toks(s.c)) (by.get(w) || by.set(w, new Set()).get(w)).add(s)
  memo = { key, P: { P, V: P.filter(s => s.v), by } }
  return memo.P
}
/* ---------- chọn từ nào để luyện ---------- */
const sk = () => `mc:${me()}:seen`
const seenAll = () => { try { const o = JSON.parse(localStorage.getItem(sk())); if (o?.d === today()) return o.n } catch {} return {} }
export function saw(k) { const n = seenAll(); n[k] = (n[k] || 0) + 1; try { localStorage.setItem(sk(), JSON.stringify({ d: today(), n })) } catch {} }
export const fresh = e => strength(e) < 2 || (e.ad > today() - 7 && strength(e) < 3)
// Từ mới: mới học trước, đến hạn trước. Từ cũ: xác suất còn nhớ càng thấp, càng hay quên thì càng lên đầu.
export function ranked() {
  const t = today(), seen = seenAll(), A = [], B = []
  for (const w of book()) {
    const e = word(w), late = e.d <= t ? 0.5 : 0, s0 = (seen[w] || 0) * 0.8
    if (fresh(e)) A.push([w, Math.max(0, 1 - (t - e.ad) / 8) + late + 0.3 * (1 - Math.min(5, e.s) / 5) + Math.random() * 0.3 - s0])
    else B.push([w, (1 - recall(e)) * 2 + Math.min(4, e.l) * 0.08 + late + Math.random() * 0.15 - s0])
  }
  const f = a => a.sort((x, y) => y[1] - x[1]).map(x => x[0])
  return { fresh: f(A), old: f(B) }
}
export function rankedPoints() {
  const t = today(), seen = seenAll()
  return points().map(id => { const e = point(id); return [id, (e ? (1 - recall(e)) * 2 + (e.d <= t ? 0.5 : 0) + (strength(e) < 2 ? 0.4 : 0) : 1.4) + Math.random() * 0.3 - (seen[id] || 0) * 0.8] }).sort((a, b) => b[1] - a[1]).map(x => x[0])
}
/* ---------- tạo câu hỏi ---------- */
// các từ thay được cho nhau thì không đặt chung một câu hỏi
const SYN = ['虽然 尽管', '因为 由于', '只要 要是 如果 假如 一旦 除非 万一', '竟然 居然', '否则 不然 要不然', '不管 无论', '因而 从而 因此 所以', '立刻 连忙 马上', '似乎 仿佛', '格外 极其 非常 相当 很 太 更', '或者 还是 或是', '和 跟 以及', '既 又', '想 要 打算 会 能 可以 应该 必须 得', '给 送', '让 叫 请 使', '也 都 还', '又 再 还', '才 就', '多 少', '往 朝 向', '这 那 哪', '渐渐 越来越', '不 没 别', '了 过', '通常 时常 经常 老是', '曾经 始终', '根本 毕竟 反正 简直'].map(x => x.split(' '))
export const alike = (a, b) => a === b || SYN.some(g => g.includes(a) && g.includes(b))
function maker(v, S) {
  const used = new Set(), W = v.words.map(w => D.W.get(w)).filter(Boolean)
  const near = (w, n) => {
    const x = D.W.get(w), o = W.filter(y => y.w !== w && short(y.m) !== short(x.m)), pos = o.filter(y => y.pos === x.pos && y.w.length === x.w.length)
    const twin = o.filter(y => [...y.w].some(c => w.includes(c)))
    return [...new Map([...pick(twin, 1), ...pick(pos, n + 2), ...pick(o, n + 4)].map(y => [short(y.m), y])).values()].slice(0, n)
  }
  const sent = (w, vi, max = 14) => {
    const a = [...(S.by.get(w) || [])].filter(s => !used.has(s.c) && (!vi || s.v) && toks(s.c).length > 2 && toks(s.c).length <= max)
    if (!a.length) return null
    const good = a.filter(s => s.v), s = pick(good.length > 1 || vi ? good : a, 1)[0]
    used.add(s.c); return s
  }
  const mean = (s, b) => { const o = pick([...new Set(S.V.filter(x => x.v !== s.v && Math.abs(x.v.length - s.v.length) < 16).map(x => x.v))], 3); return o.length < 2 ? null : { ...b, k: 'mc', au: plain(s.c), ask: 'Nghe và chọn nghĩa đúng', c: s.c, v: s.v, o: shuf([s.v, ...o]), a: s.v } }
  const gap = (w, s, au) => ({ k: 'cloze', c: s.c, v: s.v, ...(au ? { au: plain(s.c), ask: 'Nghe câu, chọn từ còn thiếu' } : {}), o: shuf([w, ...near(w, 3).filter(y => !toks(s.c).some(t => t[0] === y.w)).map(y => y.w)]), a: w })
  const order = (s, b) => { const n = toks(s.c).length; return n < 4 || n > 11 ? null : { ...b, k: 'order', c: s.c, v: s.v, ...(s.v ? {} : { au: plain(s.c) }) } }
  const T = {
    av: (w, b, x) => ({ ...b, k: 'mc', au: w, ask: 'Nghe và chọn nghĩa', o: shuf([short(x.m), ...near(w, 3).map(y => short(y.m))]), a: short(x.m) }),
    aw: (w, b) => ({ ...b, k: 'mc', au: w, ask: 'Nghe và chọn từ', hz: 1, o: shuf([w, ...near(w, 3).map(y => y.w)]), a: w }),
    dict: (w, b, x) => ({ ...b, k: 'type', au: w, ask: 'Nghe rồi gõ lại từ, chữ Hán hoặc pinyin không dấu', a: w, p: x.p }),
    mean: (w, b) => { const s = sent(w, 1); return s && mean(s, b) },
    lgap: (w, b) => { const s = sent(w); return s && { ...b, ...gap(w, s, 1) } },
    zv: (w, b, x) => ({ ...b, k: 'mc', big: w, ask: 'Từ này nghĩa là gì?', o: shuf([short(x.m), ...near(w, 3).map(y => short(y.m))]), a: short(x.m) }),
    vz: (w, b, x) => ({ ...b, k: 'mc', vi: short(x.m), ask: 'Chọn từ đúng', hz: 1, o: shuf([w, ...near(w, 3).map(y => y.w)]), a: w }),
    cloze: (w, b, x) => { const s = sent(w); return s && { ...b, ...gap(w, s), hint: s.v ? '' : short(x.m) } },
    order: (w, b) => { const s = sent(w, 0, 11); return s && order(s, b) },
    type: (w, b, x) => ({ ...b, k: 'type', vi: short(x.m), a: w, p: x.p }),
    tgap: (w, b, x) => { const s = sent(w); return s && { ...b, k: 'type', c: s.c, vi: s.v || short(x.m), ask: 'Gõ từ còn thiếu trong câu', a: w, p: x.p } },
    make: (w, b) => ({ ...b, k: 'make' }),
    speak: (w, b, x) => ({ ...b, k: 'speak', c: w, v: short(x.m) }),
    say: (w, b) => { const s = sent(w); return s && { ...b, k: 'speak', c: s.c, v: s.v } },
    vsay: (w, b) => { const s = sent(w, 1, 10); return s && { ...b, k: 'speak', c: s.c, v: s.v, hide: 1 } },
  }
  // mỗi kỹ năng có dạng dễ đến khó theo mức nhớ của từ; dạng cuối luôn làm được
  const BY = {
    L: [['av', 'aw'], ['lgap', 'mean', 'av'], ['mean', 'lgap', 'dict'], ['dict', 'mean']],
    R: [['zv', 'vz'], ['cloze', 'order', 'zv'], ['order', 'cloze', 'zv'], ['order', 'cloze', 'zv']],
    W: [['type'], ['tgap', 'type'], ['tgap', 'type'], ['make', 'tgap', 'type']],
    S: [['speak'], ['say', 'speak'], ['say', 'speak'], ['vsay', 'say', 'speak']],
  }
  const wordQ = (w, k) => {
    const x = D.W.get(w), l = BY[k][strength(word(w))], a = l.length > 2 ? [...shuf(l.slice(0, -1)), l.at(-1)] : l.length > 1 && k !== 'S' && k !== 'W' ? shuf(l) : l
    for (const t of [...a, ...BY[k][0]]) { const q = T[t](w, { w, id: w, sk: k }, x); if (q && (!q.o || q.o.length > 2)) return q }
  }
  const pointQ = async (id, k) => {
    const [les, i] = id.split('#'), u = (await level(+les[1])).find(y => y.id === les), g = u?.g[+i]
    if (!g) return null
    const more = S.V.filter(s => s.les === les && s.g === +i && !g.x.some(y => y.c === s.c)), a = shuf([...g.x, ...more]).filter(s => !used.has(s.c)), s = a[0] || g.x[0], b = { g: id, gp: g.p, id, sk: k }
    used.add(s.c)
    if (k === 'L') { const q = mean(s, b); if (q) return q }
    if (k === 'S') return { ...b, k: 'speak', c: s.c, v: s.v, hide: strength(point(id)) > 1 ? 1 : 0 }
    if (k !== 'W') {
      const T1 = toks(s.c).map(t => t[0]), alt = (D.gk[id] || []).find(z => z.every(y => T1.includes(y))), key = alt && pick(alt, 1)[0]
      if (key) {
        const same = (D.gk[id] || []).flat(), o = [...new Set(points().flatMap(p => (D.gk[p] || []).flat()))].filter(y => !same.includes(y) && !same.some(z => alike(z, y)) && !T1.includes(y) && v.has(y))
        const near1 = o.filter(y => y.length === key.length), d = pick(near1.length > 5 ? near1 : o, 3)
        if (d.length > 2) return { ...b, k: 'cloze', c: s.c, v: s.v, vi1: s.v, o: shuf([key, ...d]), a: key }
      }
    }
    for (const y of [s, ...a]) { const q = order(y, b); if (q) return q }
    return mean(s, b) || (canSay() ? { ...b, k: 'speak', c: s.c, v: s.v } : null)
  }
  return { wordQ, pointQ }
}
export const LEAST = 8 // ít hơn thế thì chưa đủ từ để tạo đáp án nhiễu
/* Một buổi luyện: khoảng 6 phần từ mới, 4 phần từ cũ sắp quên, xen cấu trúc. Từ mới gặp ít nhất hai lần ở hai kỹ năng khác nhau. */
// levels: chỉ lấy từ và cấu trúc của các cấp này, dùng cho phần ôn gốc
export async function session({ n = 20, skill = '', only = '', levels } = {}) {
  const v = vocab(), S = await knownSents(v), M = maker(v, S), R0 = ranked(), inL = w => !levels || levels.includes(D.W.get(w)?.l), A = R0.fresh.filter(inL), B = R0.old.filter(inL), G = rankedPoints().filter(id => !levels || levels.includes(+id[1]))
  const ks = skill ? [skill] : shuf(['L', 'R', 'W', ...(canSay() ? ['S'] : [])])
  let r = 0
  const nextK = () => ks[r++ % ks.length]
  const ng = only === 'g' ? Math.min(n, G.length * 2) : only === 'w' ? 0 : Math.min(Math.round(n * 0.2), G.length)
  let nw = only === 'g' ? 0 : Math.min(A.length, Math.round(((n - ng) * 0.6) / 2)), no = only === 'g' ? 0 : Math.min(B.length, n - ng - nw * 2)
  nw = Math.min(A.length, nw + Math.floor((n - ng - nw * 2 - no) / 2))
  const first = [], second = []
  for (const w of A.slice(0, nw)) { const k = nextK(); first.push([w, k]); second.push([w, skill || nextK()]) }
  for (const w of B.slice(0, no)) first.push([w, nextK()])
  const list = shuf(first).map(([w, k]) => M.wordQ(w, k)).filter(Boolean)
  for (let i = 0; i < ng; i++) { const q = await M.pointQ(G[i % G.length], nextK()); if (q) list.splice((Math.random() * (list.length + 1)) | 0, 0, q) }
  // lần gặp thứ hai của từ mới: cách lần đầu ít nhất bốn câu
  for (const [w, k] of second) {
    const q = M.wordQ(w, k)
    let i = list.findIndex(x => x.w === w)
    if (i > list.length - 5 && i >= 0 && list.length > 6) { const [x] = list.splice(i, 1); i = (Math.random() * (list.length - 4)) | 0; list.splice(i, 0, x) }
    if (q) list.splice(Math.min(list.length, i + 4 + ((Math.random() * (list.length - i)) | 0)), 0, { ...q, two: 1 })
  }
  return list
}
/* số liệu cho trang luyện */
export function stock() {
  const t = today(), A = [], B = []
  for (const w of book()) (fresh(word(w)) ? A : B).push(w)
  return { fresh: A.length, old: B.length, due: [...A, ...B].filter(w => word(w).d <= t).length, weak: B.filter(w => recall(word(w)) < 0.9).length, points: points().length }
}
export const blankOf = parse
