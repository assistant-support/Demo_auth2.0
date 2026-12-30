'use client'
// Tiến độ học: đọc từ bộ nhớ máy trước cho nhanh, rồi đồng bộ phần thay đổi với máy chủ.
import { useSyncExternalStore } from 'react'
import { dayN, summarize } from './summary'

let user = null, items = {}, queue = {}, rev = 0, ver = 0, timer = 0, busy = false, status = 'ok', saveT = 0, fresh = false
const subs = new Set()
const LS = typeof window !== 'undefined' ? window.localStorage : null
const read = (k, d) => { try { return JSON.parse(LS.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { LS.setItem(k, JSON.stringify(v)) } catch { status = 'full' } }
const dev = () => { let d = read('mc:dev', null); if (!d) { d = Math.random().toString(36).slice(2, 7); write('mc:dev', d) } return d }
const bump = () => { ver++; subs.forEach(f => f()) }
export const today = () => dayN()
export const useStore = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => ver, () => 0)
export const me = () => user
export const syncState = () => ({ status, waiting: Object.keys(queue).length, fresh })

function persist() {
  clearTimeout(saveT)
  saveT = setTimeout(persistNow, 400)
}
function persistNow() {
  if (!user) return
  write(`mc:${user}:items`, items); write(`mc:${user}:q`, queue); write(`mc:${user}:rev`, rev)
}
export function openUser(u) {
  fresh = false; user = u; items = read(`mc:${u}:items`, {}); queue = read(`mc:${u}:q`, {}); rev = read(`mc:${u}:rev`, 0); status = 'ok'
  bump()
  return sync()
}
export function closeUser() { persistNow(); user = null; items = {}; queue = {}; rev = 0; bump() }

export const get = (k, d) => (k in items ? items[k][0] : d)
export function set(k, v) {
  items[k] = [v, Date.now()]; queue[k] = 1
  persist(); bump(); later()
}
export const all = prefix => Object.keys(items).filter(k => k.startsWith(prefix))
// Bộ đếm theo ngày và theo máy, để học trên hai máy cùng ngày không ghi đè nhau
export function count(k, n = 1) {
  const key = `d:${today()}:${dev()}`, o = { ...get(key, {}) }
  o[k] = (o[k] || 0) + n
  set(key, o)
}
let memo = {}
export function mine() {
  if (memo.v !== ver || memo.d !== today()) memo = { v: ver, d: today(), s: summarize(Object.entries(items).map(([k, x]) => [k, x[0], x[1]]), today()) }
  return memo.s
}
export const dayTotals = (d = today()) => mine().days[d] || {}

function later(ms = 2500) { clearTimeout(timer); timer = setTimeout(sync, ms) }
export async function sync(keepalive = false) {
  if (!user || busy) return
  const u = user, keys = Object.keys(queue).slice(0, 700), body = JSON.stringify({ since: rev, items: keys.map(k => [k, ...items[k]]) })
  if (keepalive === true && (!keys.length || body.length > 60000)) return
  busy = true
  try {
    const r = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: keepalive === true })
    if (u !== user) return
    if (!r.ok) { status = r.status === 401 ? 'login' : r.status === 503 ? 'nodb' : 'wait'; bump(); return }
    const j = await r.json(), sent = Object.fromEntries(JSON.parse(body).items.map(x => [x[0], x[2]]))
    for (const k in sent) if (items[k] && items[k][1] === sent[k]) delete queue[k]
    for (const [k, v, t] of j.items) if (!items[k] || items[k][1] < t) items[k] = [v, t]
    rev = j.rev; status = 'ok'
    persistNow(); bump()
  } catch { status = 'wait'; bump() } finally {
    busy = false
    if (!fresh && u === user) { fresh = true; bump() }
    if (user && Object.keys(queue).length) later(status === 'ok' ? 800 : 20000)
  }
}
/* tiến độ hai người, có giữ bản gần nhất để mở lên là thấy ngay */
let friends = null
export const lastFriends = () => friends || (friends = read('mc:friends', null))
export async function loadFriends() {
  try {
    const r = await fetch(`/api/friend?d=${today()}&v=${encodeURIComponent(lastFriends()?.v || '')}`)
    if (r.ok) { const j = await r.json(); if (!j.same) { friends = j; write('mc:friends', j); bump() } }
  } catch {}
  return lastFriends()
}
export function exportAll() { return JSON.stringify({ app: 'meo-ca', user, items }) }
export function importAll(o) {
  let n = 0
  if (o.app === 'meo-ca') for (const [k, [v, t]] of Object.entries(o.items)) if (!items[k] || items[k][1] < t) { items[k] = [v, t]; queue[k] = 1; n++ }
  // file từ bản web cũ: lấy các từ đã học
  if (o.srs && !o.app) for (const [w, c] of Object.entries(o.srs)) if (!items['w:' + w]) { items['w:' + w] = [{ d: c.d, s: Math.max(1, c.i || 1), f: 5, r: c.n || 0, l: 0, st: c.i ? 2 : 1, la: today(), ad: today() }, Date.now()]; queue['w:' + w] = 1; n++ }
  persistNow(); bump(); later(100)
  return n
}
if (typeof window !== 'undefined') {
  let act = Date.now()
  for (const x of ['pointerdown', 'keydown', 'scroll']) addEventListener(x, () => (act = Date.now()), { capture: true, passive: true })
  setInterval(() => { if (user && !document.hidden && Date.now() - act < 75e3) count('sec', 15) }, 15e3)
  addEventListener('online', () => sync())
  addEventListener('visibilitychange', () => { if (document.hidden) { persistNow(); sync(true) } else { sync() } })
}
