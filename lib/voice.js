'use client'
// Giọng đọc: từ đơn dùng file mp3 có sẵn; câu dùng Azure (nếu đã nối) hoặc giọng của trình duyệt.
import { get } from './state'
import { D } from './data'
import { canEar } from './ear'
export const env = { azure: false, list: [] }
let VO = [], run = 0, cur = null
const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : null)
const NAME = { 'zh-CN': 'Giọng chuẩn', 'zh-CN-liaoning': 'Đông Bắc', 'zh-CN-shaanxi': 'Thiểm Tây', 'zh-CN-sichuan': 'Tứ Xuyên', 'zh-CN-henan': 'Hà Nam', 'zh-CN-shandong': 'Sơn Đông', 'zh-CN-guangxi': 'Quảng Tây', 'zh-TW': 'Đài Loan' }
const fix = l => l.replace('_', '-')
const rank = v => (/Natural|Online/i.test(v.name) ? 4 : 0) + (/Google/i.test(v.name) ? 3 : 0) + (/Xiaoxiao|Yunxi|Tingting/i.test(v.name) ? 2 : 0)
export function loadVoices() {
  VO = (synth()?.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|wuu/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))
  return VO
}
// gom theo vùng: [{id, name, voices}]
export function regions() {
  const m = {}
  const src = env.list.length ? env.list.map(v => ({ id: v.n, name: v.t + (v.g === 'Male' ? ', nam' : ', nữ'), lang: v.l, az: 1 })) : VO.map(v => ({ id: v.name, name: v.name.replace(/Microsoft |Online \(Natural\)|- Chinese.*$/g, '').trim(), lang: fix(v.lang), v }))
  for (const v of src) { const k = NAME[v.lang] ? v.lang : 'zh-CN'; (m[k] ||= { id: k, name: NAME[k], voices: [] }).voices.push(v) }
  return Object.values(m).sort((a, b) => (b.id === 'zh-CN') - (a.id === 'zh-CN'))
}
function choose(alt) {
  const R = regions(), want = get('s', {}).voice || 'zh-CN'
  if (!R.length) return null
  let r = want === 'mix' ? R[(Math.random() * R.length) | 0] : R.find(x => x.id === want)
  if (!r) { const one = R.flatMap(x => x.voices).find(v => v.id === want); if (one && !alt) return one; r = R[0] }
  // câu của vai B dùng giọng khác để dễ phân biệt
  if (r.voices[0].az) { const g = env.list.length ? r.voices.filter(v => v.name.endsWith(alt ? 'nam' : 'nữ')) : []; return g[0] || r.voices[alt ? 1 : 0] || r.voices[0] }
  return r.voices[alt ? 1 : 0] || r.voices[0]
}
export const hasVoice = () => env.azure || VO.length > 0
export const hush = () => { run++; synth()?.cancel(); if (cur) { cur.pause(); cur = null } }
const play = (src, rate = 1) => new Promise((ok, no) => { const a = new Audio(src); cur = a; a.playbackRate = rate; a.onended = ok; a.onpause = ok; a.onerror = no; a.play().catch(no) })
export const hex = w => [...w].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')
export async function say(t, o = {}) {
  hush()
  const id = run, rate = o.rate || get('s', {}).rate || 0.9
  if (D.W.has(t) && !o.tts) { try { return await play(`/audio/${hex(t)}.mp3`, o.rate && o.rate < 0.8 ? 0.75 : 1) } catch { if (id !== run) return } }
  const v = choose(o.alt)
  if (env.azure && (v?.az || !v)) { try { return await play(`/api/tts?v=${v?.id || 'zh-CN-XiaoxiaoNeural'}&r=${rate}&t=${encodeURIComponent(t)}`) } catch { if (id !== run) return } }
  if (!synth()) return
  return new Promise(ok => {
    const u = new SpeechSynthesisUtterance(t)
    u.lang = v?.v ? v.v.lang : 'zh-CN'
    if (v?.v) u.voice = v.v
    if (o.alt && (!v || regions().find(r => r.voices.includes(v))?.voices.length < 2)) u.pitch = 0.75
    u.rate = rate
    u.onend = u.onerror = ok
    setTimeout(ok, 3000 + t.length * 900)
    say.keep = u
    synth().speak(u)
  })
}
export async function sayAll(list, onLine) {
  const my = {}; sayAll.my = my
  for (let i = 0; i < list.length; i++) {
    if (sayAll.my !== my) return false
    onLine?.(i)
    await say(list[i].z, { alt: list[i].alt })
  }
  onLine?.(-1)
  return sayAll.my === my
}
export const stopAll = () => { sayAll.my = null; hush() }
export async function initVoice(azure) {
  env.azure = azure
  loadVoices()
  if (synth()) synth().onvoiceschanged = loadVoices
  if (azure) try { const r = await fetch('/api/tts?list=1'); if (r.ok) env.list = await r.json() } catch {}
}
/* ---------- ghi âm và nhận giọng ---------- */
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
const MOB = typeof navigator !== 'undefined' && /Android|iPhone|iPad/i.test(navigator.userAgent)
export const canHear = () => !!SR || env.azure // nghe câu nói tự do
export const canSay = () => canEar() || canHear() // chấm khi đọc theo mẫu
let stream = null, AC = null, take = null
export const stopRec = () => take?.()
// gọi ngay trong lúc bấm nút, nếu không iPhone sẽ không cho mở âm thanh
export const wake = () => { try { AC ||= new AudioContext(); AC.resume?.() } catch {} }
async function mic() {
  if (stream?.active) return stream
  return (stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }))
}
// nói xong im lặng hơn một giây thì tự dừng
function quiet(st, stop) {
  try {
    wake(); if (AC.state !== 'running') return () => {}
    const src = AC.createMediaStreamSource(st), an = AC.createAnalyser(), b = new Float32Array(1024); an.fftSize = 1024; src.connect(an)
    let lo = 1, hi = 0, on = 0, last = Date.now(); const t0 = last
    const t = setInterval(() => {
      an.getFloatTimeDomainData(b); let e = 0; for (const v of b) e += v * v; e = Math.sqrt(e / b.length)
      const now = Date.now(); lo = Math.min(lo, Math.max(e, 0.0008)); hi = Math.max(hi, e)
      if (e > Math.max(lo * 3.5, hi * 0.14, 0.006)) { on += 60; last = now }
      if ((on > 240 && now - last > 1100) || (on <= 240 && now - t0 > 7000)) stop()
    }, 60)
    return () => { clearInterval(t); try { src.disconnect() } catch {} }
  } catch { return () => {} }
}
// o: {asr, ms, cont, live, auto} -> {text[], url, pcm, sr, err, serr}
export async function record(o) {
  stopAll()
  const out = { text: [] }, chunks = []
  let mr = null, rec = null, fin, ended = false
  const done = new Promise(r => (fin = r))
  // Android không cho ghi âm và nhận giọng cùng lúc
  if (!(MOB && o.asr && SR && !env.azure)) {
    try { mr = new MediaRecorder(await mic()); mr.ondataavailable = x => chunks.push(x.data); mr.start() } catch { out.err = 'mic'; if (!o.asr || !SR) return out }
  }
  const stop = () => { if (ended) return; ended = true; try { rec?.stop() } catch {} if (mr && mr.state !== 'inactive') { mr.onstop = fin; mr.stop() } else fin() }
  take = stop
  const calm = o.auto && mr ? quiet(stream, stop) : null
  let heard = null
  if (o.asr && SR && !(MOB && env.azure)) {
    rec = new SR(); rec.lang = 'zh-CN'; rec.maxAlternatives = 5; rec.interimResults = !!o.live; rec.continuous = !!o.cont
    let got; heard = new Promise(r => (got = r))
    rec.onresult = x => { if (o.cont) { let t = ''; for (const r of x.results) t += r[0].transcript; out.text = [t]; o.live?.(t) } else { const r = x.results[x.results.length - 1]; if (r.isFinal) out.text = [...r].map(a => a.transcript) } }
    rec.onerror = x => { out.serr = x.error }
    rec.onend = () => { got(); stop() }
    try { rec.start() } catch { out.serr = 'start'; got() }
  } else if (o.asr) out.serr = SR ? '' : 'none'
  const tm = setTimeout(stop, o.ms || 12e3)
  await done; clearTimeout(tm); calm?.(); take = null
  if (heard) await Promise.race([heard, new Promise(r => setTimeout(r, 2500))])
  if (chunks.length) {
    const b = new Blob(chunks, { type: chunks[0].type })
    out.url = URL.createObjectURL(b)
    try { AC ||= new AudioContext(); const a = await AC.decodeAudioData(await b.arrayBuffer()); out.pcm = a.getChannelData(0); out.sr = a.sampleRate } catch {}
  }
  return out
}
// Gửi bản ghi cho Azure chấm (khi đã nối)
export async function assess(r, text) {
  if (!env.azure || !r.pcm) return null
  const n = Math.floor((r.pcm.length * 16000) / r.sr), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true)
  const q = r.sr / 16000
  for (let i = 0; i < n; i++) { const a = Math.floor(i * q), b = Math.max(a + 1, Math.floor((i + 1) * q)); let x = 0; for (let j = a; j < b; j++) x += r.pcm[j] || 0; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x / (b - a))) * 32767, true) }
  try { const a = await fetch('/api/assess?t=' + encodeURIComponent(text), { method: 'POST', body: buf }); if (a.ok) { const j = await a.json(); return j.error ? null : j } } catch {}
  return null
}
export const why = r => r.err === 'mic' || r.serr === 'not-allowed' ? 'Chưa được dùng micro. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép micro rồi thử lại.' : r.serr === 'none' ? 'Trình duyệt này không nhận giọng nói. Hãy mở bằng Chrome (Android, máy tính) hoặc Safari (iPhone).' : r.serr === 'network' ? 'Nhận giọng nói cần có mạng.' : r.serr === 'service-not-allowed' ? 'App cài trên iPhone không bật được nhận giọng. Hãy mở web bằng Safari.' : 'Chưa nghe rõ. Nói to hơn, gần micro hơn rồi thử lại.'
