'use client'
// Dạng câu hỏi của đề HSK 3.0 từng cấp, đề luyện đánh số và luyện riêng từng phần.
import { bank, D, level, parse, plain, pool, short, shuf, toks } from './data'
import { all, get, set } from './state'
import { knownSents, vocab } from './learned'
import { canHear } from './voice'

/* [dạng, số câu]. Số câu và thứ tự theo tài liệu cấu trúc đề HSK 3.0 của CTI, 12/2025. */
export const HSK = {
  1: { L: [['pic', 5], ['rep', 5], ['dpic', 5], ['tq', 5]], R: [['spic', 5], ['repB', 5], ['fill', 5], ['rq', 5]], t: { L: 15, R: 20 }, max: 200, pass: 120 },
  2: { L: [['pic', 5], ['dpic', 10], ['dq', 10]], R: [['spic', 5], ['fill', 5], ['repB', 10], ['rq', 5]], W: [['comp', 5], ['char', 5]], t: { L: 20, R: 25, W: 10 }, max: 300, pass: 180 },
  3: { L: [['dpic', 10], ['dq', 10], ['tq', 10]], R: [['repB', 10], ['fill', 10], ['rq', 10]], W: [['char', 5], ['make', 5]], S: [['echo', 8], ['pics', 5], ['talk', 2]], t: { L: 28, R: 30, W: 20, S: 15 }, max: 300, pass: 180 },
  4: { L: [['dq', 14], ['tq', 18]], R: [['fill', 10], ['rq', 15], ['ins', 7]], W: [['makep', 5], ['essay', 1]], S: [['retell', 2], ['pics', 1], ['talk', 2]], t: { L: 25, R: 30, W: 25, S: 20 }, max: 300, pass: 180, once: 1 },
  5: { L: [['dq', 19], ['tq', 16]], R: [['gaps', 10], ['sort', 10], ['rq', 15]], W: [['story', 1], ['essay', 1]], S: [['retell', 2], ['pics', 1], ['talk', 2]], t: { L: 30, R: 35, W: 40, S: 23 }, max: 300, pass: 180, once: 1 },
}
export const SKILL = { L: 'Nghe', R: 'Đọc', W: 'Viết', S: 'Nói' }
export const PART = {
  pic: 'Nghe câu, chọn tranh', rep: 'Nghe câu hỏi, chọn câu đáp', dpic: 'Nghe hội thoại, ghép với tranh', dq: 'Nghe hội thoại, trả lời câu hỏi', tq: 'Nghe đoạn ngắn, trả lời câu hỏi',
  spic: 'Ghép câu với tranh', repB: 'Ghép câu với câu đáp', fill: 'Chọn từ điền vào câu', rq: 'Đọc đoạn văn, trả lời câu hỏi', ins: 'Chọn câu điền vào đoạn văn', gaps: 'Chọn từ điền vào đoạn văn', sort: 'Xếp năm câu thành một đoạn',
  comp: 'Chọn bộ phận còn thiếu của chữ', char: 'Nhìn pinyin, viết chữ', make: 'Viết câu với từ cho sẵn', makep: 'Nhìn tranh, viết câu với từ cho sẵn', essay: 'Viết đoạn văn theo đề', story: 'Kể chuyện theo bốn tranh',
  echo: 'Nghe rồi nhắc lại', pics: 'Nhìn tranh và mô tả', talk: 'Trả lời câu hỏi', retell: 'Nghe rồi kể lại',
}
export const PAPERS = [1, 2, 3]

/* ---------- số ngẫu nhiên có hạt giống, để hai người mở cùng số đề thì ra cùng đề ---------- */
const seeded = s => { let h = 1779033703; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = (h << 13) | (h >>> 19); return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/* ---------- nguồn câu ---------- */
const Qs = a => a.map(([ask, o, ex]) => ({ ask, o, a: o[0], ex }))
async function source(lv, v) {
  const [b, us, p, low] = await Promise.all([bank(lv), level(lv), pool(lv), lv > 3 ? bank(lv - 1) : null])
  const ok = v ? (...c) => c.every(x => v.ok(x)) : () => true
  const okQ = x => !v || x.qs.every(q => ok(q.ask, ...q.o))
  const old = q => ({ ask: q[0], o: q.slice(1), a: q[1] })
  const S = {
    pic: (b.p || []).filter(x => ok(x[0])), dp: (b.e || []).filter(x => ok(x[0], x[1])), ab: (b.a || []).filter(x => ok(...x)),
    dlg: (b.v || []).map(([l, q, f]) => ({ lines: l.map((c, i) => ({ r: i % 2 === f ? '男' : '女', c })), qs: Qs(q) })).filter(x => ok(...x.lines.map(y => y.c)) && okQ(x)),
    txt: (b.t || []).map(([t, q]) => ({ text: t, qs: Qs(q) })).filter(x => ok(...x.text) && okQ(x)),
    ld: us.map(u => ({ lines: u.d, qs: u.dq.map(old) })).filter(x => ok(...x.lines.map(y => y.c))), lr: us.map(u => ({ text: u.r.map(x => x.c), vi: u.r.map(x => x.v).join(' '), qs: u.rq.map(old) })).filter(x => ok(...x.text)),
    ins: b.i || [], gaps: (b.c || []), sort: b.o || [], mk: b.m || [], pics: b.y || [], talk: b.k || [], essay: b.z || [], story: b.b || [], low: low ? low.t.map(([t]) => ({ text: t })).filter(x => x.text.length > 2 && ok(...x.text)) : [],
  }
  for (const k of ['ins', 'gaps', 'sort']) if (v) S[k] = S[k].filter(x => (k === 'ins' ? ok(...x.map(y => y[1])) : k === 'gaps' ? ok(x[2]) : ok(...x[0])))
  const own = us.flatMap(u => [...u.d, ...u.r, ...u.g.flatMap(g => g.x)])
  S.sent = v ? (await knownSents(v)).P : [...own, ...p.filter(x => x.v)]
  S.more = v ? S.sent : [...S.sent, ...p]
  S.words = v ? v.words.map(w => D.W.get(w)).filter(Boolean) : us.flatMap(u => u.words).map(w => D.W.get(w))
  // cặp hỏi đáp lấy thêm từ hội thoại trong bài
  S.pair = us.flatMap(u => u.d.slice(0, -1).map((x, i) => [x, u.d[i + 1]]).filter(([x, y]) => x.r !== y.r && /？$/.test(x.c) && toks(y.c).length < 12)).map(([x, y]) => [x.c, y.c]).filter(x => ok(...x))
  // câu có đúng một vật vẽ được
  S.emo = S.sent.map(s => { const e = [...new Set(toks(s.c).map(t => D.emo[t[0]]).filter(Boolean))]; return e.length === 1 && toks(s.c).length < 12 ? [s.c, e[0], s.v] : null }).filter(Boolean)
  return S
}
const KIND = [['哪儿|哪里', 'dau'], ['几点|什么时候|星期几|几月|多长时间|多久', 'khi'], ['为什么|怎么这么|怎么突然|怎么还', 'sao'], ['谁', 'ai'], ['怎么样|觉得', 'thay'], ['怎么', 'cach'], ['多少|几|多大', 'so'], ['什么|哪', 'gi'], ['吗|吧|好不好|有没有|不？', 'co']].map(([r, k]) => [new RegExp(r), k])
const kind = c => { const z = plain(c); for (const [r, k] of KIND) if (r.test(z)) return k; return 'khac' }

const grp = x => (['danh', 'động', 'tính'].includes(x.pos) ? x.pos : 'khac')

/* ---------- dựng từng phần ---------- */
function builder(lv, S, rnd, v) {
  const sh = a => shuf(a, rnd), Q = {}, once = HSK[lv].once, py = lv < 3
  const queue = k => (Q[k] ||= sh(S[k]))
  const next = k => { if (!queue(k).length) Q[k] = sh(S[k]); return Q[k].pop() }
  // lấy n mục hợp điều kiện; mục chưa hợp thì để lại cho đề sau, hết kho mới dùng lại mục cũ
  const some = (k, n, ...oks) => {
    const o = []
    while (o.length < n) {
      let i = -1
      for (const ok of oks) { i = queue(k).findIndex(x => ok(x, o)); if (i >= 0) break }
      if (i >= 0) { o.push(Q[k].splice(i, 1)[0]); continue }
      const x = sh(S[k]).find(x => !o.includes(x) && oks.some(ok => ok(x, o)))
      if (!x) break
      o.push(x)
    }
    return o
  }
  const used = new Set()
  // gom đủ n câu hỏi từ các kho theo thứ tự, ưu tiên bài vừa khít số câu
  const gather = (n, names) => {
    const o = []; let left = n, turn = 0
    names = names.filter(k => S[k].length)
    while (left > 0 && names.length && turn < 60) {
      turn++
      let hit = null
      for (const k of names) { const i = queue(k).findIndex(x => x.qs.length <= left); if (i >= 0) { hit = Q[k].splice(i, 1)[0]; break } }
      if (!hit) for (const k of names) if (Q[k].length) { const x = Q[k].pop(); hit = { ...x, qs: x.qs.slice(0, left) }; break }
      if (!hit) { for (const k of names) Q[k] = sh(S[k]); continue }
      o.push(hit); left -= hit.qs.length
    }
    return o.sort((a, b) => a.qs.length - b.qs.length)
  }
  const group = (x, audio) => ({ k: 'group', n: x.qs.length, lines: x.lines, text: x.text, tv: x.vi, audio, once, py, qs: x.qs.map(q => ({ ...q, o: sh(q.o) })) })
  const mix = (n, a, b, m) => { const x = gather(n - m, [a, b]), k = x.reduce((s, y) => s + y.qs.length, 0); return [...x, ...gather(n - k, [b, a])] }
  const five = n => Array.from({ length: Math.ceil(n / 5) }, (_, i) => Math.min(5, n - i * 5))
  const letters = (items, opts, extra) => { const o = sh([...items.map((x, i) => [x, i]), [extra, -1]]); return { opts: o.map(x => x[0]), ans: i => o.findIndex(x => x[1] === i) } }
  const bankQ = (items, right, extra, m) => { const { opts, ans } = letters(right, null, extra); return { k: 'bank', n: items.length, once, py, items: items.map((x, i) => ({ ...x, a: ans(i) })), opts, ...m } }
  const emoBank = (n, src, f, m) => five(n).flatMap(z => {
    const got = some(src, z, (x, o) => !o.some(y => f(y).e === f(x).e)); if (got.length < Math.min(3, z)) return []
    const extra = sh([...S[src].map(x => f(x).e), ...Object.values(D.emo)]).find(e => !got.some(y => f(y).e === e))
    return bankQ(got.map(x => f(x)), got.map(x => ({ e: f(x).e })), { e: extra }, m)
  })
  const hands = () => {
    const pre = D.hand[Math.max(2, lv)] || ''
    if (v) return S.words.flatMap(x => [...x.w].filter(c => (D.hand[2] + D.hand[3] + D.hand[4] + D.hand[5]).includes(c)).map(c => [c, x]))
    return [...pre].map(c => [c, D.list.find(y => y.l <= Math.max(2, lv) && y.w.includes(c))]).filter(x => x[1])
  }
  const B = {
    pic: n => {
      const a = some('pic', n, () => 1).map(([c, [r, ...w]]) => ({ k: 'mc', pics: 1, au: plain(c), once, ask: 'Chọn tranh đúng với câu vừa nghe', c, o: sh([r, ...w]), a: r }))
      return S.pic.length >= n ? a : [...a.slice(0, S.pic.length), ...some('emo', n - S.pic.length, (x, o) => !o.includes(x)).map(([c, e, vi]) => ({ k: 'mc', pics: 1, au: plain(c), once, ask: 'Câu vừa nghe nhắc tới hình nào?', c, v: vi, o: sh([e, ...sh([...new Set(Object.values(D.emo))].filter(y => y !== e)).slice(0, 2)]), a: e }))]
    },
    rep: n => { const k = S.ab.length >= n ? 'ab' : 'pair'; return some(k, n, () => 1).map(([q, a]) => { const w = sh([...S.ab, ...S.pair].filter(x => kind(x[0]) !== kind(q) && x[1] !== a)).slice(0, 2).map(x => x[1]); return { k: 'mc', au: plain(q), once, py, ask: 'Chọn câu trả lời phù hợp', c: q, hz: 1, o: sh([a, ...w]), a } }).filter(q => q.o.length > 2) },
    dpic: n => (S.dp.length > 5 ? emoBank(n, 'dp', x => ({ lines: [{ r: 'A', c: x[0] }, { r: 'B', c: x[1] }], e: x[2] }), { audio: 1, ask: 'Mỗi đoạn hội thoại ứng với tranh nào?' }) : emoBank(n, 'emo', x => ({ c: x[0], v: x[2], e: x[1] }), { audio: 1, ask: 'Mỗi câu nhắc tới hình nào?' })),
    spic: n => (S.pic.length > 5 ? emoBank(n, 'pic', x => ({ c: x[0], e: x[1][0] }), { ask: 'Mỗi câu ứng với tranh nào?' }) : emoBank(n, 'emo', x => ({ c: x[0], v: x[2], e: x[1] }), { ask: 'Mỗi câu nhắc tới hình nào?' })),
    repB: n => five(n).flatMap(z => {
      const k = S.ab.length > z ? 'ab' : 'pair', same = (x, o) => o.filter(y => kind(y[0]) === kind(x[0])).length, got = some(k, z, (x, o) => !same(x, o), (x, o) => same(x, o) < 2, () => true); if (got.length < 3) return []
      const ex = sh([...S.ab, ...S.pair]).find(x => !got.some(y => y[1] === x[1] || kind(y[0]) === kind(x[0]))) || sh([...S.ab, ...S.pair]).find(x => !got.includes(x))
      return bankQ(got.map(x => ({ c: x[0] })), got.map(x => ({ c: x[1] })), { c: ex?.[1] || '好/。' }, { ask: 'Ghép mỗi câu với câu đáp của nó' })
    }),
    fill: n => five(n).flatMap(z => {
      const o = [], ws = sh(S.words)
      for (const x of ws) {
        if (o.length > z) break
        if (x.w.length > 3 || o.filter(y => grp(y.x) === grp(x)).length >= (grp(x) === 'khac' ? 1 : 2) || o.some(y => [...y.x.w].some(c => x.w.includes(c)))) continue // khác loại từ thì mỗi câu chỉ hợp một từ
        const s = sh((S.idx ||= idx(S.sent)).get(x.w) || []).find(s => { const T = toks(s.c); return !used.has(s.c) && T.length > 3 && T.length < 15 && T.filter(t => t[0] === x.w).length === 1 && !o.some(y => T.some(t => t[0] === y.x.w)) })
        if (s && !o.some(y => toks(y.s.c).some(t => t[0] === x.w))) o.push({ x, s })
      }
      if (o.length < 4) return []
      const ex = o.pop(); o.forEach(y => used.add(y.s.c))
      return bankQ(o.map(y => ({ c: y.s.c, gap: y.x.w, v: y.s.v })), o.map(y => ({ c: y.x.w })), { c: ex.x.w }, { ask: 'Chọn từ điền vào chỗ trống', words: o.map(y => y.x.w), vi: '' })
    }),
    dq: n => (lv > 1 ? mix(n, 'dlg', 'ld', lv === 4 ? 4 : lv === 5 ? 6 : 4) : gather(n, ['ld'])).map(x => group(x, 1)),
    tq: n => gather(n, ['txt', 'lr']).map(x => group(x, 1)),
    rq: n => gather(n, ['lr', 'txt']).map(x => group(x)),
    ins: n => { const o = []; let left = n; while (left > 0 && S.ins.length) { const w = queue('ins').findIndex(x => x.filter(y => y[0] === 1).length === (left > 4 ? 3 : left)); const x = w >= 0 ? Q.ins.splice(w, 1)[0] : next('ins'); if (!x) break; const g = x.filter(y => y[0] === 1), e = x.find(y => y[0] === 2); let j = 0; o.push(bankQ(g.map((y, i) => ({ no: i + 1 })), g.map(y => ({ c: y[1] })), { c: e[1] }, { ask: 'Chọn câu điền vào từng chỗ trống', holes: x.filter(y => y[0] < 2).map(y => (y[0] ? { gap: ++j } : { c: y[1] })) })); left -= g.length } return o },
    gaps: n => { const o = []; let left = n; while (left > 0 && S.gaps.length) { const w = queue('gaps').findIndex(x => (left === 4 ? x[1].length === 4 : x[1].length === 3)); const x = w >= 0 ? Q.gaps.splice(w, 1)[0] : next('gaps'); if (!x) break; o.push({ k: 'group', n: x[1].length, gaps: x[0], full: x[2], qs: x[1].map((c, i) => ({ no: i + 1, o: sh(c), a: c[0] })) }); left -= x[1].length } return o },
    sort: n => Array.from({ length: Math.min(S.sort.length, Math.ceil(n / 5)) }, () => next('sort')).map(([L, vi]) => ({ k: 'sort', n: 5, items: L, start: sh([0, 1, 2, 3, 4]), vi })),
    comp: n => { S.cp ||= hands().filter(([c]) => D.parts[c]); return some('cp', n, (x, o) => !o.some(y => y[0] === x[0])).map(([c, x]) => { const [op, a, b] = [...D.parts[c]], hideB = rnd() < 0.6, r = hideB ? b : a, keep = hideB ? a : b, all = Object.entries(D.parts).filter(([, p]) => p[0] === op), o = sh([...new Set(all.map(([, p]) => [...p][hideB ? 2 : 1]))].filter(y => y !== r && !Object.values(D.parts).includes(op + (hideB ? keep + y : y + keep)))).slice(0, 2); return { k: 'mc', comp: { op, keep, hideB }, py1: x.p.split(' ')[[...x.w].indexOf(c)], vi: x.w.length > 1 ? `trong ${x.w.replaceAll(c, '＿')}: ${short(x.m)}` : short(x.m), ask: 'Chữ này còn thiếu phần nào?', hz: 1, o: sh([r, ...o]), a: r, v: `${c}, trong từ ${x.w}` } }) },
    char: n => { S.hd ||= hands(); return some('hd', n, (x, o) => !o.some(y => y[0] === x[0])).map(([c, x]) => { let hit = 0; return { k: 'type', only: 1, big: [...x.w].map(y => (y === c && !hit++ ? '＿' : y)).join(''), py: x.p, vi: short(x.m), ask: 'Viết chữ còn thiếu', a: c, p: '', v: x.w } }) },
    make: n => { S.verb ||= S.words.filter(x => x.w.length > 1 && /động|tính|phó|danh/.test(x.pos)); return some('verb', n, (x, o) => !o.includes(x)).map(x => ({ k: 'make', w: x.w })) },
    makep: n => some('mk', n, () => 1).map(([w, e]) => ({ k: 'make', w, pic: e })),
    essay: n => some('essay', n, () => 1).map(([zh, vi, min, use]) => ({ k: 'essay', ask: zh, vi, min, use })),
    story: n => some('story', n, () => 1).map(([e, vi]) => ({ k: 'essay', ask: '看图，写一个故事。', pics: e, vi: 'Viết một câu chuyện theo bốn tranh. Gợi ý: ' + vi, min: 100, use: [] })),
    echo: n => some('sent', n, s => { const l = toks(s.c).length; return l > 3 && l < 13 }).map(s => ({ k: 'speak', c: s.c, v: s.v, blind: 1, pass: 60 })),
    pics: n => some('pics', n, () => 1).map(([e, vi]) => ({ k: 'talk', ask: '请看图说话。', pics: [e], vi: `${vi}. Nói ${lv > 3 ? '5 câu trở lên' : '2 đến 3 câu'}.`, ms: lv > 3 ? 12e4 : 6e4, min: lv > 3 ? 60 : 20 })),
    talk: n => some('talk', n, () => 1).map(([zh, vi]) => ({ k: 'talk', ask: zh, vi, ms: 15e4, min: lv > 3 ? 90 : 40 })),
    retell: n => some(S.low.length ? 'low' : 'lr', n, () => 1).map(x => ({ k: 'talk', au: x.text.map(plain).join(''), ask: '听一遍，然后复述。', vi: 'Nghe đoạn văn một lần, rồi kể lại bằng lời của bạn', keys: x.text.flatMap(c => toks(c).map(t => t[0])).filter(t => t.length > 1), ms: 12e4 })),
  }
  return (p, n) => (B[p](n) || []).map(q => ({ ...q, part: p, lv, gl: hard(q, lv) }))
}
const idx = P => { const m = new Map(); for (const s of P) for (const [w] of toks(s.c)) (m.get(w) || m.set(w, []).get(w)).push(s); return m }
/* từ vượt cấp trong đề, có kèm nghĩa để không bị kẹt */
let CL = null
function hard(q, lv) {
  if (!CL) { CL = {}; for (const x of D.list) for (const c of x.w) CL[c] = Math.min(CL[c] || 9, x.l) }
  const cs = [q.c, ...(q.text || []), ...(q.lines || []).map(x => x.c), ...(q.items || []).flatMap(x => (typeof x === 'string' ? [x] : [x.c, ...(x.lines || []).map(y => y.c)])), ...(q.holes || []).map(x => x.c), q.full, ...(q.opts || []).map(x => x.c)].filter(Boolean), o = new Map()
  for (const c of cs) for (const [w] of toks(c)) {
    if (o.has(w) || D.names.has(w)) continue
    const x = D.W.get(w), l = x ? x.l : [...w].reduce((m, z) => Math.max(m, /[\u4e00-\u9fff]/.test(z) ? CL[z] || 9 : 0), 0), m = x ? short(x.m) : D.gloss[w]?.[1]
    if (l > lv && m) o.set(w, m.split(';')[0])
  }
  return [...o].slice(0, 8)
}
/* ---------- đề và luyện từng phần ---------- */
const memo = {}
export async function paper(lv, no) {
  const S = await source(lv), X = HSK[lv], skills = ['L', 'R', 'W', 'S'].filter(k => X[k])
  const make = build => Object.fromEntries(skills.map(k => [k, X[k].flatMap(([p, n]) => build(p, n))]))
  if (no === 'tron') return make(builder(lv, S, Math.random))
  if (!memo[lv]) { const b = builder(lv, S, seeded('meo-ca-' + lv)); memo[lv] = PAPERS.map(() => make(b)) } // dựng liền ba đề từ cùng một kho để câu không trùng
  return memo[lv][no - 1]
}
export async function drill(lv, part, n, mine) {
  const v = mine ? vocab() : null, q = builder(lv, await source(lv, v), Math.random, v)(part, n)
  return q.map(x => ({ ...x, once: 0 }))
}
export const size = L => L.reduce((s, q) => s + (q.n || 1), 0)
export const usable = k => k !== 'S' || canHear()

/* ---------- kết quả từng dạng, để biết phần nào yếu ---------- */
export function mark(lv, part, got, n) {
  const k = `q:${lv}:${part}`, o = get(k, { r: 0, n: 0 }), f = o.n > 60 ? 0.6 : 1 // giảm dần sức nặng của kết quả cũ
  set(k, { r: +(o.r * f + got).toFixed(2), n: +(o.n * f + n).toFixed(2) })
}
export const rate = (lv, part) => { const o = get(`q:${lv}:${part}`); return o?.n >= 3 ? Math.round((100 * o.r) / o.n) : null }
export const weakest = lv => ['L', 'R', 'W', 'S'].flatMap(k => (HSK[lv][k] || []).map(([p]) => ({ k, p, r: rate(lv, p) }))).filter(x => x.r != null).sort((a, b) => a.r - b.r)[0]
export const results = lv => all('x:').map(k => ({ ...get(k), id: +k.slice(2) })).filter(x => x.lv === lv)
export const seg = parse
