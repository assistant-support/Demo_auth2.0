'use client'
// Dữ liệu bài học. Tải một lần rồi giữ trong Cache của trình duyệt; chỉ tải lại khi DATA_VERSION đổi.
import { DATA_VERSION as V } from './version'
const NAME = 'mc-data-' + V
const mem = {}
async function json(f) {
  return (mem[f] ||= (async () => {
    const url = `/data/${f}.json?v=${V}`
    let c = null
    try { c = await caches.open(NAME); const hit = await c.match(url); if (hit) return hit.json() } catch {}
    const r = await fetch(url)
    if (!r.ok) throw Error('data ' + f)
    if (c) c.put(url, r.clone()).catch(() => {})
    return r.json()
  })().catch(e => { delete mem[f]; throw e }))
}
export const D = { list: [], W: new Map(), gloss: {}, CH: {}, hand: {}, index: [], emo: {}, parts: {}, gk: {}, names: new Set(), ready: false }
export async function boot() {
  if (D.ready) return D
  const [words, misc, index] = await Promise.all([json('words'), json('misc'), json('index')])
  D.list = words.map(([w, p, m, l, pos, les]) => ({ w, p, m, l, pos, les }))
  D.W = new Map(D.list.map(x => [x.w, x]))
  D.gloss = misc.gloss; D.hand = misc.hand; D.emo = misc.emo; D.parts = misc.parts; D.gk = misc.gk; D.names = new Set(misc.names)
  for (const g of misc.chars.split(' ')) { const m = /^([a-zü]+\d)(.*)$/.exec(g); if (m) for (const c of m[2]) D.CH[c] = m[1] }
  D.index = index.map(([id, z, t, goal, n]) => ({ id, zh: z, t, goal, n, lv: +id[1] }))
  D.ready = true
  try { for (const k of await caches.keys()) if (k.startsWith('mc-data-') && k !== NAME) caches.delete(k) } catch {}
  return D
}
export const level = async n => (await json('lessons-' + n)).map(shape)
export const lesson = async id => shape((await json('lessons-' + id[1])).find(x => x.id === id))
const shape = u => u._ || (u._ = { ...u, d: u.d.map(([r, c, v]) => ({ r, c, v })), r: u.r.map(([c, v]) => ({ c, v })), g: u.g.map(([p, e, x]) => ({ p, e, x: x.map(([c, v]) => ({ c, v })) })) })
export const sents = u => [...u.d, ...u.r, ...u.g.flatMap(g => g.x)]
// kho đề của mỗi cấp, và kho câu để luyện (câu của web có nghĩa Việt, câu Tatoeba thì không)
export const bank = n => json('bank-' + n)
const pl = {}
export const pool = async n => pl[n] || (pl[n] = (await json('pool-' + n)).map(([c, v, les, g]) => ({ c, v: v || '', les, g })))
let ex = null
export async function examples() { return ex || (ex = await json('examples')) }
export async function stroke(ch) { return (await json('strokes-' + (ch.charCodeAt(0) % 32)))[ch] }

/* câu được lưu dạng "từ/từ:âm_riêng/dấu" */
const pc = new Map()
export function parse(c) {
  let r = pc.get(c)
  if (!r) {
    r = c.split('/').map(x => {
      const i = x.indexOf(':')
      if (i > 0) return [x.slice(0, i), x.slice(i + 1).replace(/_/g, ' ')]
      return [x, D.W.get(x)?.p || D.gloss[x]?.[0] || '']
    })
    pc.set(c, r)
  }
  return r
}
export const plain = c => parse(c).map(x => x[0]).join('')
export const toks = c => parse(c).filter(x => x[1])
export const meaning = w => D.W.get(w)?.m || D.gloss[w]?.[1] || [...w].map(c => D.W.get(c) && `${c}: ${D.W.get(c).m}`).filter(Boolean).join('; ')
const TM = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
export function mark(s) {
  const m = /^([a-zü]+)([1-5])$/.exec(s)
  if (!m || m[2] === '5') return m ? m[1] : s
  const b = m[1]
  let i = b.indexOf('a')
  if (i < 0) i = b.indexOf('e')
  if (i < 0 && b.includes('ou')) i = b.indexOf('o')
  if (i < 0) i = Math.max(...[...'iouü'].map(c => b.lastIndexOf(c)))
  return i < 0 ? b : b.slice(0, i) + TM[b[i]][m[2] - 1] + b.slice(i + 1)
}
export const bare = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u0307\u0309-\u036f]/g, '').normalize('NFC').replace(/đ/g, 'd').replace(/[^a-zü\u4e00-\u9fff]/g, '')
export const shuf = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
export const pick = (a, n, r) => shuf(a, r).slice(0, n)
export const short = m => m.split('; ').slice(0, 2).join('; ')
