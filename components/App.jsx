'use client'
import { useEffect, useState } from 'react'
import { boot, D } from '@/lib/data'
import { closeUser, get, loadFriends, openUser, sync, syncState, useStore } from '@/lib/state'
import { initVoice, stopAll } from '@/lib/voice'
import { Face, Icon, Pop, WHO, WordPop } from './ui'
import Home from './Home'
import { Lessons, Lesson } from './Lessons'
import Practice from './Practice'
import Notebook from './Notebook'
import Duo from './Duo'
import Exam from './Exam'
import Settings from './Settings'
import Level from './Level'
import Route from './Route'
import { placed } from '@/lib/level'

const NAV = [['', 'Hôm nay', 'home'], ['bai', 'Bài học', 'book'], ['noi', 'Luyện tập', 'mic'], ['so', 'Sổ tay', 'note'], ['doi', 'Mèo và Cá', 'duo']]
export const later = new Set()
function ToTest() { useEffect(() => { location.replace('#kiem-tra') }, []); return null }
export const go = h => { location.hash = h }
const last = () => { try { return localStorage.getItem('mc:last') } catch { return null } }

export default function App() {
  useStore()
  const [me, setMe] = useState(null), [ok, setOk] = useState(false), [err, setErr] = useState(''), [hash, setHash] = useState(''), [pop, setPop] = useState(null)
  useEffect(() => {
    const h = () => { stopAll(); setPop(null); setHash(decodeURIComponent(location.hash.slice(1))); scrollTo(0, 0) }
    h(); addEventListener('hashchange', h)
    // mở ngay bằng dữ liệu trong máy, hỏi máy chủ sau
    const u = last()
    boot().then(() => setOk(true)).catch(() => setErr('Chưa tải được bài học. Kiểm tra mạng rồi mở lại.'))
    if (u) openUser(u)
    fetch('/api/me').then(r => r.json()).then(j => {
      initVoice(j.azure); setMe(j)
      if (j.u && j.u !== u) openUser(j.u)
      if (!j.u) closeUser(); else { localStorage.setItem('mc:last', j.u); loadFriends() }
    }).catch(() => { initVoice(false); setMe({ u, offline: 1 }) })
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {})
    return () => removeEventListener('hashchange', h)
  }, [])
  const u = me ? me.u : last_(ok)
  useEffect(() => { if (u) document.documentElement.dataset.u = u; else delete document.documentElement.dataset.u }, [u])
  if (err) return <main className="in mid"><h1>{err}</h1></main>
  if (!ok || (!me && !u)) return <main className="in mid"><Face u="meo" size={88} /><Face u="ca" size={88} /><p>Đang mở bài học…</p></main>
  if (!u) return <Login me={me} on={x => { localStorage.setItem('mc:last', x); openUser(x).then(loadFriends); setMe({ ...me, u: x }) }} />
  const [page, id, step] = hash.split('/'), st = syncState()
  // chưa kiểm tra trình độ thì hỏi trước, đợi tải xong tiến độ từ máy chủ rồi mới kết luận là chưa
  const gate = !placed() && !later.has(u) && ['', 'bai', 'noi', 'so', 'lo-trinh'].includes(page)
  if (gate && !st.fresh) return <main className="in mid"><Face u={u} size={88} /><p>Đang tải tiến độ…</p></main>
  const out = async () => { await sync(); await fetch('/api/logout', { method: 'POST' }).catch(() => {}); localStorage.removeItem('mc:last'); closeUser(); setMe({ ...me, u: null }); go('') }
  const V = { '': <Home u={u} />, bai: id ? <Lesson key={id} id={id} step={step} /> : <Lessons u={u} />, noi: <Practice key={id + '/' + step} tab={id} sub={step} />, so: <Notebook key={id} tab={id} />, doi: <Duo u={u} />, 'lo-trinh': <Route />, 'kiem-tra': <Level key={id} only={id === 'noi'} />, thi: <Exam key={id + '/' + step} lv={+id || 0} no={step} />, 'cai-dat': <Settings u={u} me={me} out={out} /> }
  return (
    <Pop.Provider value={(w, p) => setPop([w, p])}>
      <header><div className="in">
        <a className="who" href="#"><Face u={u} size={38} /><b>{WHO[u]}</b></a>
        <nav aria-label="Các phần">{NAV.map(([h, t, i]) => <a key={h} href={'#' + h} aria-current={page === h ? 'page' : undefined}><Icon n={i} /><span>{t}</span></a>)}</nav>
        <a className="gear" href="#cai-dat" aria-label="Cài đặt"><Icon n="set" /></a>
      </div></header>
      {st.status !== 'ok' && <p className="note in" role="status">{{ wait: `Chưa có mạng. ${st.waiting} thay đổi đang giữ trong máy, có mạng sẽ tự lưu.`, nodb: 'Chưa nối MongoDB nên tiến độ mới chỉ nằm trong máy này. Xem mục đưa lên Vercel trong README.', login: 'Phiên đăng nhập đã hết. Vào Cài đặt, đăng xuất rồi đăng nhập lại.', full: 'Bộ nhớ trình duyệt đã đầy.' }[st.status]}</p>}
      <main>{gate ? <ToTest /> : V[page] || V['']}</main>
      <WordPop x={pop} close={() => setPop(null)} />
    </Pop.Provider>
  )
}
const last_ = ok => (ok ? last() : null)

function Login({ me, on }) {
  const [u, setU] = useState(null), [p, setP] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const send = async (x, pw) => {
    setBusy(true); setMsg('')
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: x, p: pw }) })
      if (r.ok) return on(x)
      setMsg({ 401: 'Mật khẩu chưa đúng.', 429: 'Sai nhiều lần quá. Đợi 10 phút rồi thử lại.', 503: 'Máy chủ chưa đặt mật khẩu.' }[r.status] || 'Chưa vào được, thử lại sau.')
    } catch { setMsg('Không có mạng.') } finally { setBusy(false) }
  }
  return (
    <main className="login"><div className="in">
      <h1>Ai học hôm nay?</h1>
      {me && !me.ready && <p className="note">Chưa đặt mật khẩu trên Vercel. Thêm MEO_PASSWORD, CA_PASSWORD và SESSION_SECRET trong phần Environment Variables rồi deploy lại.</p>}
      <div className="pickU">{['meo', 'ca'].map(x => <button key={x} data-u={x} aria-pressed={u === x} disabled={busy} onClick={() => { setU(x); setMsg(''); if (me?.open) send(x, '') }}><Face u={x} size={132} happy={u === x} /><b>{WHO[x]}</b></button>)}</div>
      {u && !me?.open && <form onSubmit={e => { e.preventDefault(); send(u, p) }}><label className="fld">Mật khẩu của {WHO[u]}<input id="pw" type="password" className="in" value={p} onChange={e => setP(e.target.value)} autoFocus autoComplete="current-password" /></label><button className="b p" disabled={busy || !p}>Vào học</button></form>}
      <p role="alert">{msg}</p>
    </div></main>
  )
}
