'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { D, mark, meaning, parse, plain } from '@/lib/data'
import { get } from '@/lib/state'
import { drop, learn, word } from '@/lib/srs'
import { say } from '@/lib/voice'

export const WHO = { meo: 'Mèo', ca: 'Cá' }
export const Pop = createContext(() => {})

/* ---------- hình vẽ ---------- */
export function Cat({ size = 48, happy, ...p }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" {...p}>
      <path d="M18 50 16 14q0-6 6-3l19 13Z" fill="#e08f10" /><path d="M82 50 84 14q0-6-6-3L59 24Z" fill="#e08f10" />
      <path d="m23 34-1-14 12 8ZM77 34l1-14-12 8Z" fill="#ffc9c0" />
      <ellipse cx="50" cy="56" rx="38" ry="33" fill="#f6ad2b" />
      <path d="M50 23c-3 0-5 1-5 3l2 11h6l2-11c0-2-2-3-5-3ZM33 27l7 10-5 2-7-8ZM67 27l-7 10 5 2 7-8Z" fill="#d9860b" />
      <ellipse cx="50" cy="69" rx="19" ry="14" fill="#fff3dc" />
      {happy ? <path d="M27 55q6-8 12 0M61 55q6-8 12 0" stroke="#33231a" strokeWidth="4" fill="none" strokeLinecap="round" /> : <><circle cx="33" cy="54" r="5.5" fill="#33231a" /><circle cx="67" cy="54" r="5.5" fill="#33231a" /><circle cx="35" cy="52" r="1.8" fill="#fff" /><circle cx="69" cy="52" r="1.8" fill="#fff" /></>}
      <path d="M46 62h8l-4 5Z" fill="#e4573d" /><path d="M50 67q-1 6-7 5M50 67q1 6 7 5" stroke="#33231a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M22 64 6 61M22 70 7 73M78 64l16-3M78 70l15 3" stroke="#33231a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
export function Fish({ size = 48, happy, ...p }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" {...p}>
      <path d="M66 52c8-18 18-24 28-24-5 9-6 15-6 24s1 15 6 24c-10 0-20-6-28-24Z" fill="#d63a45" />
      <path d="M36 30c6-14 20-18 32-14-5 4-7 9-8 17ZM42 74c4 10 13 14 22 11-4-4-6-8-6-14Z" fill="#d63a45" />
      <ellipse cx="42" cy="52" rx="36" ry="25" fill="#f2606a" />
      <path d="M8 58q30 26 62 6-8 13-28 13T8 58Z" fill="#ffd9c7" />
      <path d="M52 40q6 6 0 12M62 42q5 5 0 10M56 54q6 6 0 11" stroke="#d63a45" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {happy ? <path d="M18 48q6-8 12 0" stroke="#33231a" strokeWidth="4" fill="none" strokeLinecap="round" /> : <><circle cx="25" cy="46" r="7.5" fill="#fff" /><circle cx="24" cy="46" r="4.8" fill="#33231a" /><circle cx="25.5" cy="44" r="1.6" fill="#fff" /></>}
      <path d="M10 60q5 5 11 2" stroke="#33231a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M38 55c8-4 14 2 12 10-7 1-12-3-12-10Z" fill="#d63a45" />
    </svg>
  )
}
export const Face = ({ u, ...p }) => (u === 'ca' ? <Fish {...p} /> : <Cat {...p} />)
const I = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1Z',
  book: 'M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5ZM21 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6Z',
  mic: 'M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4ZM6 11a6 6 0 0 0 12 0M12 17v3',
  note: 'M7 4h11v16H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 9h5M9 13h5',
  duo: 'M4 19V9M10 19V5M16 19v-7M21 19H3',
  set: 'M5 7h9M18 7h1M5 17h1M10 17h9M16 5v4M8 15v4',
  play: 'M8 5v14l11-7Z',
}
export const Icon = ({ n, size = 24, fill }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={I[n]} /></svg>

/* ---------- chữ ---------- */
export const Py = ({ p }) => <span className="py">{p.split(' ').map((s, i) => <span key={i} className={'t' + s.slice(-1)}>{mark(s)}{' '}</span>)}</span>
export const Ruby = ({ w, p }) => { const a = p.split(' '); return [...w].map((c, i) => <ruby key={i}>{c}<rt className={'t' + (a[i] || '').slice(-1)}>{mark(a[i] || '')}</rt></ruby>) }
// chữ Hán đặt trong nút hoặc trong lúc thi: không chạm để tra nghĩa được
export const T = ({ c, py }) => <span lang="zh-CN" className="hz">{parse(c).map(([w, p], i) => (py && p ? <Ruby key={i} w={w} p={p} /> : <span key={i}>{w}</span>))}</span>
export function Zh({ c, py, s, marks }) {
  const open = useContext(Pop), show = py ?? get('s', {}).py ?? true
  let k = 0
  const T = parse(c), out = []
  for (let i = 0; i < T.length; i++) {
    const [w, p] = T[i]
    if (!p) { out.push(<span key={i}>{w}</span>); continue }
    let el
    if (marks) { const a = p.split(' '); el = [...w].map((x, j) => { const m = marks[k++]; return <span key={j} className={m?.s}>{show ? <Ruby w={x} p={a[j] || ''} /> : x}</span> }) }
    else el = <button type="button" className="tk" onClick={() => open(w, p)}>{show ? <Ruby w={w} p={p} /> : w}</button>
    // giữ dấu câu dính vào chữ đứng trước, không để rơi xuống đầu dòng
    let tail = ''
    while (T[i + 1] && !T[i + 1][1] && !/^[“‘（《]/.test(T[i + 1][0])) tail += T[++i][0]
    out.push(<span key={i} className={tail ? 'nb' : undefined}>{el}{tail}</span>)
  }
  return <span className={'zh' + (s ? ' s' : '')} lang="zh-CN">{out}</span>
}
export const Play = ({ t, c, slow, alt, label }) => <button type="button" className="ib" aria-label={label || (slow ? 'Nghe chậm' : 'Nghe')} onClick={() => say(t || plain(c), { alt, ...(slow ? { rate: 0.6 } : {}) })}>{slow ? 'Chậm' : <Icon n="play" size={20} fill />}</button>
export const Bar = ({ v, c }) => <span className="bar"><i style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: c }} /></span>
export const Tabs = ({ v, on, a, c }) => <div className={'tabs' + (c ? ' fit' : '')} style={c && { '--n': c }} role="tablist">{a.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={v === k} onClick={() => on(k)}>{t}</button>)}</div>
export const LessonPick = ({ id, on }) => <label className="fld">Bài<select value={id} onChange={e => on(e.target.value)}>{D.index.map(x => <option key={x.id} value={x.id}>HSK {x.lv}, bài {x.id.split('-')[1]}: {x.t}</option>)}</select></label>
export function WordPop({ x, close }) {
  const [, up] = useState(0)
  useEffect(() => { if (x) say(x[0]) }, [x])
  if (!x) return null
  const [w, p] = x, d = D.W.get(w), has = word(w)
  return (
    <div className="pop" role="dialog" aria-label={'Nghĩa của ' + w}>
      <div><span className="zh">{w}</span> <Py p={p} /></div>
      <p>{meaning(w) || 'Tên riêng'}{d && <small> HSK {d.l}</small>}</p>
      <div className="row"><Play t={w} />{d && <button className="b" onClick={() => { has ? drop(w) : learn(w); up(n => n + 1) }}>{has ? 'Bỏ khỏi sổ tay' : 'Thêm vào sổ tay'}</button>}<button className="b" onClick={close}>Đóng</button></div>
    </div>
  )
}
export async function copy(t, set) { try { await navigator.clipboard.writeText(t); set?.('Đã chép') } catch { set?.('Không chép được, hãy bôi đen rồi chép tay') } }
