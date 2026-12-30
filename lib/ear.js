'use client'
// Bộ chấm phát âm chạy ngay trên máy: gọi worker, đổi kết quả thành lời nhận xét cho từng âm tiết, nhớ âm nào hay sai.
import { get, set } from './state'
import { mean } from './pitch'

let w = null, ready = null, seq = 0
const wait = new Map(), subs = new Set()
export const ear = { st: 'idle', pct: 0 } // idle, load, ok, fail
const tell = () => subs.forEach(f => f({ ...ear }))
export const onEar = f => (subs.add(f), () => subs.delete(f))
export const canEar = () => typeof window !== 'undefined' && !!window.Worker && !!window.WebAssembly && !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder && ear.st !== 'fail'
const ask = (m, tr) => new Promise((ok, no) => { const id = ++seq; wait.set(id, [ok, no]); w.postMessage({ ...m, id }, tr || []) })
export function loadEar() {
  if (ready) return ready
  ear.st = 'load'; tell()
  return (ready = (async () => {
    w = new Worker('/ear/worker.js')
    w.onmessage = e => { const d = e.data; if (d.load) { ear.pct = d.load; return tell() } const p = wait.get(d.id); if (p) { wait.delete(d.id); d.e ? p[1](Error(d.e)) : p[0](d.r) } }
    w.onerror = () => { for (const p of wait.values()) p[1](Error('worker')); wait.clear() }
    await ask({}); ear.st = 'ok'; ear.pct = 1; tell()
  })().catch(e => { ready = null; w?.terminate(); w = null; ear.st = navigator.onLine ? 'fail' : 'idle'; tell(); throw e }))
}

/* ---------- pinyin viết ra âm thật: yi là i, ju là jü ---------- */
const YY = { i: 'i', a: 'ia', e: 'ie', ao: 'iao', ou: 'iu', an: 'ian', in: 'in', ang: 'iang', ing: 'ing', ong: 'iong', u: 'ü', ue: 'üe', uan: 'üan', un: 'ün', o: 'io' }, WW = { u: 'u', a: 'ua', o: 'uo', ai: 'uai', ei: 'ui', an: 'uan', en: 'un', ang: 'uang', eng: 'ueng' }
export function canon(s) {
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?([a-zü]+)([1-5])$/.exec(s); if (!m) return ['0', '', 5]
  let [, a = '', f, t] = m
  if (s.startsWith('er') || s.slice(0, -1) === 'r') return ['0', 'er', +t]
  if (a === 'y') { a = ''; f = YY[f] || f } else if (a === 'w') { a = ''; f = WW[f] || f }
  else if (/^[jqx]$/.test(a) && f[0] === 'u') f = 'ü' + f.slice(1)
  else if (f === 'i' && /^(zh|ch|sh|r)$/.test(a)) f = '-r'
  else if (f === 'i' && /^[zcs]$/.test(a)) f = '-z'
  else if (f === 'o' && /^[bpmf]$/.test(a)) f = 'uo'
  if (/^[nl]$/.test(a) && f === 'ue') f = 'üe'
  return [a || '0', f, +t]
}

/* ---------- lời khuyên cho người Việt ---------- */
export const TIP = {
  zh: 'Cong đầu lưỡi lên phía sau lợi trên, không bật hơi. Gần với "tr" đọc nặng.', ch: 'Cong lưỡi như zh rồi bật hơi thật mạnh.', sh: 'Cong lưỡi, đẩy hơi liên tục. Gần với "s" đọc nặng.', r: 'Cong lưỡi như sh nhưng rung cổ họng, lưỡi không chạm và không rung.',
  z: 'Đầu lưỡi thẳng, chạm sau răng trên, không bật hơi. Không cong lưỡi.', c: 'Như z nhưng bật hơi mạnh, gần "x" có tiếng "t" đứng trước.', s: 'Như "x" trong tiếng Việt, lưỡi thẳng.',
  j: 'Mặt lưỡi áp vòm trên, môi kéo ngang, không bật hơi. Gần "ch" trong "chi".', q: 'Như j nhưng bật hơi mạnh.', x: 'Mặt lưỡi gần vòm trên, môi kéo ngang, hơi ra nhẹ.',
  b: 'Như "p" không bật hơi, nhẹ hơn "b" tiếng Việt.', p: 'Mím môi rồi bật hơi mạnh. Để tay trước miệng phải thấy gió.', d: 'Như "t" trong "ta", không bật hơi, không phải "đ".', t: 'Như "th" trong "tha", bật hơi mạnh.', g: 'Như "c" trong "ca", không bật hơi, không phải "g" tiếng Việt.', k: 'Như "c" nhưng bật hơi mạnh. Không xát như "kh".', h: 'Như "kh" thật nhẹ.',
  n: 'Đầu lưỡi chạm lợi trên, hơi ra mũi.', l: 'Đầu lưỡi chạm lợi trên, hơi ra hai bên lưỡi.', m: 'Mím môi, hơi ra mũi.', f: 'Như "ph".', 0: 'Âm này không có phụ âm đầu.',
  ü: 'Lưỡi đọc "i", môi chụm tròn như huýt sáo. Giữ nguyên, đừng thành "u" hay "uy".', üe: 'Môi tròn "ü" rồi mở sang "ê".', üan: 'Môi tròn "ü" rồi sang "en".', ün: 'Môi tròn "ü" rồi kết bằng n.',
  '-r': 'Giữ nguyên lưỡi cong của zh, ch, sh, r và rung cổ, gần "ư". Không đọc thành "i".', '-z': 'Giữ lưỡi sau răng như z, c, s và rung cổ, gần "ư". Không đọc thành "i".',
  e: 'Miệng hé, lưỡi lùi sau, giữa "ơ" và "ưa".', o: 'Môi tròn, gần "ua" đọc gọn.', uo: 'Từ "u" mở sang "ô".', er: 'Đọc "ơ" rồi cong lưỡi lên.', ian: 'Đọc như "iên", không phải "ian".', ou: 'Từ "ô" khép về "u".', iu: 'Đọc đủ "i-ô-u", gần "iêu".', ui: 'Đọc đủ "u-ê-i", gần "uây".', un: 'Đọc đủ "u-ơ-n", gần "uân".', ie: 'Từ "i" mở sang "ê".', ong: 'Môi tròn suốt âm, kết bằng ng, không khép môi như "ông" tiếng Việt.', iong: 'Môi tròn ngay từ đầu, "i" rồi "ung".', ei: 'Như "ây".', en: 'Gần "ân", đầu lưỡi chạm lợi khi kết.', eng: 'Gần "âng", miệng mở, lưỡi không chạm lợi.', in: 'Kết bằng n, đầu lưỡi chạm lợi.', ing: 'Kết bằng ng, lưỡi lùi sau.', an: 'Kết bằng n, đầu lưỡi chạm lợi.', ang: 'Kết bằng ng, miệng mở rộng.',
}
export const TONE = { 1: 'Thanh 1 giữ cao và ngang từ đầu tới cuối, cao hơn thanh ngang tiếng Việt.', 2: 'Thanh 2 đi từ giữa lên cao, như dấu sắc, kéo dài hơn một chút.', 3: 'Thanh 3 xuống thật thấp. Đứng cuối câu thì hơi vòng lên, đứng trước thanh khác thì chỉ cần thấp.', 4: 'Thanh 4 rơi nhanh từ cao xuống thấp, dứt khoát như ra lệnh. Đừng đọc thấp và dài như dấu huyền.', 5: 'Thanh nhẹ đọc ngắn và nhẹ, không nhấn.' }
const ASP = { b: 'p', d: 't', g: 'k', j: 'q', zh: 'ch', z: 'c' }, FLAT = { zh: 'z', ch: 'c', sh: 's' }
const nm = a => (a === '0' ? 'không có âm đầu' : a), fin = f => ({ '-r': 'i (cong lưỡi)', '-z': 'i (sau z, c, s)' })[f] || f
export const label = k => ({ i: 'âm đầu ', f: 'vần ', t: 'thanh ' })[k[0]] + (k[0] === 'f' ? fin(k.slice(2)) : nm(k.slice(2)))
function talkI(a, h) {
  if (ASP[a] === h) return 'Bạn bật hơi thừa.'; if (ASP[h] === a) return 'Bạn chưa bật hơi đủ mạnh.'
  if (FLAT[a] === h) return 'Bạn chưa cong lưỡi.'; if (FLAT[h] === a) return 'Bạn đang cong lưỡi, hãy để thẳng.'
  return h === '0' ? 'Âm đầu nghe chưa rõ.' : `Nghe gần giống "${h}".`
}
function talkF(f, h) {
  if (f + 'g' === h) return 'Cuối vần thành "ng", cần kết bằng "n".'; if (h + 'g' === f) return 'Cuối vần thành "n", cần kết bằng "ng".'
  return `Nghe gần giống vần "${fin(h)}".`
}

/* ---------- từ xác suất ra nhận xét ---------- */
const SAME = [['o', 'uo'], ['uo', 'o'], ['e', 'er'], ['iong', 'ong']]
// c: [[chữ, pinyin]...]. Trả về từng âm tiết cùng điểm chung
export function read(r, c) {
  const P = c.map(x => x[1]), T = P.map(p => +p.slice(-1)), S = []
  r.syl.forEach((y, i) => {
    if (y.p === 'r5' || y.p === 'er5') return S.push({ c: c[i][0], p: y.p, s: 'ok', sc: 1, free: 1, at: y.at })
    let ok = [T[i]]
    if (T[i] === 3 && (T[i + 1] === 3 || T[i + 2] === 3)) ok = [2, 3] // hai thanh 3 liền nhau
    if (T[i] === 5) ok = [1, 2, 3, 4, 5]
    const pf = Math.max(y.pf, ...SAME.filter(z => z[0] === y.f && z[1] === y.hf[0]).map(() => y.hf[1])), pt = Math.min(1, ok.reduce((s, t) => s + y.T[t - 1], 0)), z = v => Math.max(0, Math.min(1, (v - 0.05) / 0.5))
    const bI = y.pa < 0.15 && y.ha[1] > 0.5 && y.ha[0] !== y.a, bF = pf < 0.12 && y.hf[1] > 0.5 && y.hf[0] !== y.f, bT = pt < (P.length > 3 ? 0.08 : 0.2) && y.ht[1] > 0.5 // trong câu, thanh vốn bị kéo nhẹ nên nới tay hơn
    const e = []
    if (bI) e.push({ k: 'i:' + y.a, h: y.ha[0], t: `${talkI(y.a, y.ha[0])} ${TIP[y.a] || ''}` })
    if (bF) e.push({ k: 'f:' + y.f, h: y.hf[0], t: `${talkF(y.f, y.hf[0])} ${TIP[y.f] || ''}` })
    if (bT) e.push({ k: 't:' + T[i], h: y.ht[0], t: `Nghe giống thanh ${y.ht[0]}. ${TONE[T[i]]}` })
    const a = z(y.pa), f = z(pf), t = T[i] === 5 ? 1 : z(pt), sc = 0.35 * a + 0.35 * f + 0.3 * t
    S.push({ c: c[i][0], p: y.p, s: bI || bF ? 'bad' : bT ? 'ton' : sc < 0.55 ? 'mid' : 'ok', a, f, t, sc, e, at: y.at, y })
  })
  const V = S.filter(x => !x.free), av = k => Math.round(100 * mean(V.map(x => x[k])))
  const n = S.length, pace = n / Math.max(0.3, r.dur), snd = Math.round(100 * mean(V.map(x => (x.a + x.f) / 2)))
  return { score: av('sc'), snd, ton: av('t'), r: S, pace, dur: r.dur, snr: r.snr, off: V.length > 1 && snd < 32 }
}
export async function judgeSay(pcm, sr, c) {
  await loadEar()
  const L = c.filter(x => /^[a-zü]+[1-5]$/.test(x[1]))
  if (!L.length) return { err: 'silent' }
  const p = Float32Array.from(pcm), r = await ask({ pcm: p, sr, ps: L.map(x => x[1]) }, [p.buffer])
  if (r.err) return r
  const o = read(r, L)
  if (!o.off) learnFrom(o)
  return o
}
/* ---------- hồ sơ phát âm ---------- */
function learnFrom(o) {
  const A = { ...get('pa', {}) }
  for (const x of o.r) {
    if (x.free) continue
    const bad = new Set(x.e.map(z => z.k))
    for (const [k, v] of [['i:' + x.y.a, x.a], ['f:' + x.y.f, x.f], ...(x.y.t < 5 ? [['t:' + x.y.t, x.t]] : [])]) {
      if (k === 'i:0') continue
      const [r, n] = A[k] || [0, 0], f = n > 24 ? 0.85 : 1
      A[k] = [+(r * f + (bad.has(k) ? 0 : 0.4 + 0.6 * v)).toFixed(2), +(n * f + 1).toFixed(2)]
    }
  }
  set('pa', A)
}
export const profile = () => Object.entries(get('pa', {})).filter(([, [, n]]) => n >= 2).map(([k, [r, n]]) => ({ k, v: Math.round((100 * r) / n), n })).sort((a, b) => a.v - b.v)
export const weakSounds = (min = 3) => profile().filter(x => x.v < 75 && x.n >= min)
