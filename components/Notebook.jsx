'use client'
import { useEffect, useMemo, useState } from 'react'
import { bare, D, examples, level, meaning, shuf, short, stroke } from '@/lib/data'
import { count, get, set, today, useStore } from '@/lib/state'
import { book, drop, due, learn, note, point, points, review, strength, word } from '@/lib/srs'
import { session } from '@/lib/learned'
import { reviewPoint } from '@/lib/srs'
import { reviewQ } from '@/lib/quiz'
import { say } from '@/lib/voice'
import { Bar, Play, Py, Tabs, WHO, Zh } from './ui'
import { Runner } from './Quiz'
import { me } from '@/lib/state'

const LV = ['Mới', 'Đang nhớ', 'Khá chắc', 'Thuộc']
const EX = [['', 'Trộn các dạng'], ['type', 'Điền đáp án'], ['speak', 'Nói từ'], ['av', 'Nghe chọn nghĩa'], ['cloze', 'Điền vào câu'], ['vz', 'Chọn từ đúng'], ['match', 'Ghép cặp']]
export default function Notebook({ tab }) {
  useStore()
  const [qs, setQs] = useState(null), [end, setEnd] = useState(null), [kind, setKind] = useState(''), [src, setSrc] = useState('due'), [ex, setEx] = useState(null), [hw, setHw] = useState(null)
  useEffect(() => { examples().then(setEx) }, [])
  const all = book(), D0 = due(), by = [0, 1, 2, 3].map(i => all.filter(w => strength(word(w)) === i))
  const hard = all.filter(w => word(w).l > 0).sort((a, b) => word(b).l - word(a).l)
  const SRC = { due: ['Từ đến hạn', D0], new: ['Từ mới thêm', [...by[0]].reverse()], hard: ['Từ hay quên', hard], all: ['Bất kỳ trong sổ', shuf(all)] }
  const start = (k = kind, s = src) => {
    const ws = SRC[s][1].slice(0, 20)
    if (!ws.length) return
    if (get('goal:' + today()) == null) set('goal:' + today(), D0.length)
    setEnd(null)
    if (k === 'match') { const g = []; for (let i = 0; i < ws.length; i += 5) if (ws.slice(i, i + 5).length > 2) g.push({ k: 'match', ws: ws.slice(i, i + 5) }); if (g.length) setQs(g); return }
    setQs(shuf(ws).map(w => reviewQ(w, ex, k)))
  }
  useEffect(() => { if (tab === 'on' && ex && D0.length && !qs && !end) start('', 'due') }, [ex])
  if (hw) return <Write w={hw} back={() => setHw(null)} />
  if (qs) return <div className="in"><Runner qs={qs} again title="Từ" onEach={(q, ok, m) => {
    if (q.g && !q.re && !m.skip) return reviewPoint(q.g, !ok ? 1 : 3)
    if (!q.w || q.re || m.skip) return
    review(q.w, !ok ? 1 : m.hint ? 2 : ['type', 'speak', 'cloze'].includes(q.k) && m.fast ? 4 : 3)
  }} onDone={r => { setQs(null); setEnd(r) }} /></div>
  return (
    <div className="in">
      <h1>Sổ tay của {WHO[me()]}</h1>
      {end && <p className="note">Đúng {end.right}/{end.total}. {D0.length ? `Còn ${D0.length} từ đến hạn.` : 'Hết từ đến hạn hôm nay.'}</p>}
      {!all.length ? <><p>Sổ đang trống. Từ sẽ tự vào đây khi bạn học phần Từ mới của mỗi bài, hoặc khi bạn chạm vào một từ rồi chọn Thêm vào sổ tay.</p><a className="b p" href="#bai">Chọn bài học</a></> : <>
        <div className="str" role="img" aria-label={by.map((x, i) => `${LV[i]} ${x.length}`).join(', ')}>{by.map((x, i) => x.length > 0 && <i key={i} className={'s' + i} style={{ flexGrow: x.length }} />)}</div>
        <div className="legend">{by.map((x, i) => <span key={i}><i className={'s' + i} /> {LV[i]} <b>{x.length}</b></span>)}</div>
        <div className="two">
          <section><h2>Ôn từ nào</h2><div className="chips">{Object.entries(SRC).map(([k, [t, a]]) => <button key={k} aria-pressed={src === k} disabled={!a.length} onClick={() => setSrc(k)}>{t} <b>{a.length}</b></button>)}</div></section>
          <section><h2>Kiểu bài tập</h2><div className="chips">{EX.map(([k, t]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>)}</div></section>
        </div>
        <p><button className="b p big-b" disabled={!ex || !SRC[src][1].length} onClick={() => start()}>Ôn {Math.min(20, SRC[src][1].length)} từ</button></p>
        <p className="mut">Từ càng thuộc thì bài càng khó: nhận mặt chữ, nghe, điền vào câu, rồi tự viết và tự nói. Trả lời sai thì mai gặp lại, đúng thì lịch ôn giãn dần.</p>
      </>}
      <Points run={async () => { setEnd(null); setQs(await session({ n: 10, only: 'g' })) }} />
      <List all={all} onWrite={setHw} />
    </div>
  )
}
/* cấu trúc của các bài đã học, có mức nhớ và lịch ôn như từ */
function Points({ run }) {
  const ids = points(), [G, setG] = useState({}), [open, setOpen] = useState(false), t = today(), lv = [...new Set(ids.map(x => +x[1]))].join()
  useEffect(() => { if (lv) Promise.all(lv.split(',').map(n => level(+n))).then(a => setG(Object.fromEntries(a.flat().flatMap(u => u.g.map((g, i) => [u.id + '#' + i, g]))))) }, [lv])
  if (!ids.length) return null
  const wait = ids.filter(x => !point(x) || point(x).d <= t).length
  return (
    <section>
      <h2>Cấu trúc đã học</h2><p>{ids.length} cấu trúc, {wait ? `${wait} cần luyện` : 'chưa cái nào đến hạn'}.</p>
      <div className="row"><button className="b p" onClick={run}>Luyện 10 câu cấu trúc</button><button className="b" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ẩn danh sách' : 'Xem danh sách'}</button></div>
      {open && <div className="lines">{[...ids].reverse().map(x => { const e = point(x), g = G[x]; return g && <div className="line" key={x}><div><b className="gp">{g.p}</b><p>{g.e}</p><p className="mut">{e ? `${LV[strength(e)]}, ôn ${e.d <= t ? 'hôm nay' : `sau ${e.d - t} ngày`}` : 'Chưa luyện'}</p></div><Play c={g.x[0].c} /></div> })}</div>}
    </section>
  )
}
function List({ all, onWrite }) {
  const [q, setQ] = useState(''), [f, setF] = useState('me'), [n, setN] = useState(40), [ed, setEd] = useState(null)
  const L = useMemo(() => { const k = bare(q); return (f === 'me' ? all.map(w => D.W.get(w)).filter(Boolean) : D.list.filter(x => x.l === +f)).filter(x => !k || x.w.includes(q.trim()) || bare(x.p.replace(/[\d ]/g, '')).startsWith(k) || bare(x.m).includes(k)) }, [all.length, q, f])
  return (
    <section>
      <h2>Tra và thêm từ</h2>
      <div className="row"><input id="find" className="in" placeholder="Chữ Hán, pinyin hoặc nghĩa Việt" aria-label="Tra từ" value={q} onChange={e => { setQ(e.target.value); setN(40) }} /><select aria-label="Nguồn từ" value={f} onChange={e => { setF(e.target.value); setN(40) }}><option value="me">Trong sổ</option>{[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>Tất cả HSK {l}</option>)}</select></div>
      <div className="lines">{L.slice(0, n).map(x => { const e = word(x.w), left = e && e.d - today(); return (
        <div className="line wd" key={x.w}><div><Zh c={x.w} s py={false} /> <Py p={x.p} /><p>{x.m}</p>{e?.n && <p className="say">{e.n}</p>}
          {ed === x.w && <form className="row" onSubmit={ev => { ev.preventDefault(); note(x.w, ev.target.n.value.trim()); setEd(null) }}><input name="n" className="in" defaultValue={e?.n || ''} placeholder="Mẹo nhớ của bạn" autoFocus aria-label="Ghi chú" /><button className="b">Lưu</button></form>}
          {e && <p className="mut">{LV[strength(e)]}, ôn {left <= 0 ? 'hôm nay' : `sau ${left} ngày`}. <button className="lk" onClick={() => setEd(ed === x.w ? null : x.w)}>Ghi chú</button> <button className="lk" onClick={() => onWrite(x.w)}>Tập viết</button> <button className="lk" onClick={() => drop(x.w)}>Bỏ</button></p>}</div>
          <span><Play t={x.w} />{!e && <button className="ib" onClick={() => learn(x.w)} aria-label={'Thêm ' + x.w}>+</button>}</span></div>) })}</div>
      {!L.length && <p>{f === 'me' && q ? 'Không có trong sổ. Thử đổi sang danh sách HSK.' : 'Chưa có từ nào.'}</p>}
      {L.length > n && <button className="b" onClick={() => setN(n + 60)}>Xem thêm ({L.length - n})</button>}
    </section>
  )
}
function Write({ w, back }) {
  const cs = [...w], [i, setI] = useState(0), [msg, setMsg] = useState(''), [hw, setHw] = useState(null), c = cs[i]
  useEffect(() => {
    let on = true, el = document.getElementById('hw')
    Promise.all([import('hanzi-writer'), stroke(c)]).then(([m, data]) => {
      if (!on || !data) return
      el.innerHTML = ''
      const z = el.clientWidth, h = m.default.create(el, c, { width: z, height: z, padding: z * 0.07, strokeColor: '#10262b', radicalColor: '#0d6e78', outlineColor: '#d5e6e6', drawingColor: '#10262b', drawingWidth: z / 20, showCharacter: false, strokeAnimationSpeed: 1.4, delayBetweenStrokes: 140, charDataLoader: (_, ok) => ok(data) })
      h.animateCharacter(); setHw(h)
    })
    return () => { on = false }
  }, [c])
  const quiz = see => { setMsg(''); hw.cancelQuiz(); hw.hideCharacter(); see ? hw.showOutline() : hw.hideOutline(); hw.quiz({ showHintAfterMisses: 3, onComplete: d => { setMsg(d.totalMistakes ? `Xong, sai ${d.totalMistakes} nét.` : 'Viết đúng hết!'); count('hw') } }) }
  return (
    <div className="in"><h1>Tập viết <span className="hz">{w}</span></h1><p><Py p={D.W.get(w)?.p || ''} /> {meaning(w)}</p>
      <div className="mi"><svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#9cc9cb" strokeWidth=".5" fill="none"><rect x="1" y="1" width="98" height="98" strokeWidth="1.2" /><path strokeDasharray="2 2" d="M50 1V99M1 50H99M1 1L99 99M99 1L1 99" /></g></svg><div id="hw" /></div>
      <div className="row"><button className="b" disabled={!hw} onClick={() => hw.animateCharacter()}>Xem thứ tự nét</button><button className="b p" disabled={!hw} onClick={() => quiz(1)}>Tập viết</button><button className="b" disabled={!hw} onClick={() => quiz(0)}>Không nhìn mẫu</button></div>
      <p role="status"><b>{msg}</b></p>
      <div className="row">{cs.length > 1 && cs.map((x, k) => <button key={k} className="b hz" aria-pressed={k === i} onClick={() => { setHw(null); setMsg(''); setI(k) }}>{x}</button>)}<button className="b" onClick={back}>Về sổ tay</button></div></div>
  )
}
