'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { D, examples, lesson, level, meaning, plain, shuf, sents, short, toks } from '@/lib/data'
import { count, get, lastFriends, loadFriends, mine, set, today, useStore } from '@/lib/state'
import { know, learn, word } from '@/lib/srs'
import { lessonTest, levelCheck, sentOf, wordQ } from '@/lib/quiz'
import { quick, route } from '@/lib/level'
import { PASS } from '@/lib/summary'
import { say, sayAll, stopAll } from '@/lib/voice'
import { Bar, Face, Icon, Play, Py, Tabs, WHO, Zh } from './ui'
import { Runner, Talk } from './Quiz'
import { RolePlay, Shadow } from './Practice'
import { go } from './App'

const star = b => (b === 100 ? 3 : b >= 90 ? 2 : b >= PASS ? 1 : 0)
export const Stars = ({ b }) => <span className="stars" aria-label={`${star(b)} sao`}>{'★'.repeat(star(b))}<i>{'★'.repeat(3 - star(b))}</i></span>
const put = (id, f) => { const l = get('l:' + id, { st: {} }); set('l:' + id, { ...l, ...f(l) }) }

/* ---------- danh sách bài ---------- */
export function Lessons({ u }) {
  useStore()
  const s = get('s', {}), [lv, setLv] = useState(s.lv || 1), [chk, setChk] = useState(null), other = u === 'meo' ? 'ca' : 'meo', F = lastFriends()?.[other]
  useEffect(() => { loadFriends() }, [])
  const L = D.index.filter(x => x.lv === lv), W = D.list.filter(x => x.l === lv), known = W.filter(x => word(x.w)).length, ok = L.filter(x => get('l:' + x.id)?.b >= PASS).length
  if (chk?.qs) return <div className="in"><Runner qs={chk.qs} title="Câu" onDone={r => { const p = Math.round((100 * r.right) / r.total); if (p >= 85) { for (const x of chk.us) { if (!(get('l:' + x.id)?.b >= PASS)) put(x.id, () => ({ b: p, sk: 1, d: today() })); x.words.forEach(know) } } setChk({ p }) }} /></div>
  return (
    <div className="in">
      <h1>Bài học</h1>
      <Tabs v={lv} on={n => { setLv(n); setChk(null); set('s', { ...s, lv: n }) }} a={[1, 2, 3, 4, 5].map(n => [n, 'HSK ' + n])} c={5} />
      <div className="two rev">
        <aside>
          <h2>HSK {lv} bản 3.0</h2>
          <p>Đạt <b>{ok}/{L.length}</b> bài, <b>{known}/{W.length}</b> từ đã vào sổ.</p><Bar v={(100 * known) / W.length} />
          {chk?.p != null ? <p className="note">{chk.p >= 85 ? `Đúng ${chk.p}%. Cả cấp này đã được tính là vượt, từ vựng vào sổ với lịch ôn thưa.` : `Đúng ${chk.p}%, cần 85% để vượt. Cứ học lần lượt từng bài nhé.`}</p>
            : <><h3>Lộ trình</h3><p>Xem bài nào cần ôn, bài nào học tiếp.</p><a className="b" href="#lo-trinh">Mở lộ trình</a></>}
          <h3>Đề luyện thi</h3><p>Ba đề đủ phần và thời gian như đề HSK 3.0, thêm đề trộn.</p><a className="b" href={'#thi/' + lv}>Mở đề HSK {lv}</a>
        </aside>
        <ol className="les">{L.map(x => { const l = get('l:' + x.id), n = Object.values(l?.st || {}).filter(Boolean).length; return (
          <li key={x.id}><a href={'#bai/' + x.id} className={l?.b >= PASS ? 'ok' : ''}>
            <span className="no">{x.id.split('-')[1]}</span>
            <span><b>{x.t}</b> <span className="hz">{x.zh}</span><small>{x.goal}. {x.n} từ.</small>{!(l?.b >= PASS) && n > 0 && <Bar v={(100 * n) / 6} />}</span>
            <span className="mk">{l?.b >= PASS && (l.sk ? <em>biết sẵn</em> : <Stars b={l.b} />)}{F?.lessons?.[x.id] != null && <Face u={other} size={26} aria-label={WHO[other] + ' đã đạt'} />}</span>
          </a></li>) })}</ol>
      </div>
    </div>
  )
}

/* ---------- một bài ---------- */
const STEP = [['tu', 'Từ mới'], ['ht', 'Hội thoại'], ['bk', 'Bài khóa'], ['np', 'Ngữ pháp'], ['nn', 'Luyện nói'], ['kt', 'Kiểm tra']]
export function Lesson({ id, step }) {
  useStore()
  const [u, setU] = useState(null), [ex, setEx] = useState(null), x = D.index.find(y => y.id === id)
  useEffect(() => { lesson(id).then(setU); examples().then(setEx); return stopAll }, [id])
  if (!x) return <div className="in"><h1>Không có bài này</h1></div>
  if (!u || !ex) return <div className="in"><h1>{x.t}</h1><p>Đang mở…</p></div>
  const l = get('l:' + id, { st: {} }), st = l.st || {}, cur = STEP.some(s => s[0] === step) ? step : (STEP.find(([k]) => !st[k]) || STEP[0])[0]
  const R = route(), miss = (R?.P.miss || []).filter(w => u.words.includes(w))
  const done = k => { if (!st[k]) count('st'); put(id, l => ({ st: { ...l.st, [k]: 1 } })) }
  const after = k => { done(k); const i = STEP.findIndex(s => s[0] === k); go(`bai/${id}/${STEP[Math.min(5, i + 1)][0]}`) }
  const S = { tu: Words, ht: Dialog, bk: Text, np: Grammar, nn: Say, kt: Test }[cur]
  return (
    <div className="in">
      <p className="crumb"><a href="#bai">HSK {x.lv}</a>, bài {id.split('-')[1]}</p>
      <h1>{x.t} <span className="hz">{x.zh}</span></h1><p>{x.goal}.</p>
      <div className="steps">{STEP.map(([k, t]) => <a key={k} href={`#bai/${id}/${k}`} aria-current={cur === k ? 'step' : undefined} className={st[k] ? 'ok' : ''}>{t}{k === 'kt' && l.b ? ` ${l.b}%` : ''}</a>)}</div>
      {R?.left.some(y => y.id === id) && <p className="note">Bài này nằm trong phần ôn gốc. {miss.length > 0 && <>Bạn trả lời sai: <span className="hz">{miss.join('、')}</span>. </>}Đạt 80% phần Kiểm tra là xong, phần nào yếu thì mở lại học.</p>}
      {quick(id) && <p className="note">Bạn biết phần lớn bài này. Làm thẳng bài Kiểm tra, đạt 80% là qua, chưa đạt thì học lại phần còn yếu.</p>}
      <S key={cur} u={u} ex={ex} id={id} l={l} next={() => after(cur)} />
    </div>
  )
}
function Words({ u, ex, id, l, next }) {
  const parts = useMemo(() => { const n = Math.ceil(u.words.length / 10), z = Math.ceil(u.words.length / n); return Array.from({ length: n }, (_, i) => u.words.slice(i * z, i * z + z)) }, [u])
  const [p, setP] = useState(null), [i, setI] = useState(0), [quiz, setQuiz] = useState(null), [flip, setFlip] = useState(true)
  const w = p != null && parts[p][i], d = w && D.W.get(w), s = w && sentOf(w, ex, u)
  useEffect(() => { if (w) say(w) }, [w])
  if (quiz) return <Runner qs={quiz} again onDone={() => { parts[p].forEach(learn); const ps = { ...(l.pt || {}), [p]: 1 }; put(id, () => ({ pt: ps })); setQuiz(null); setP(null); if (Object.keys(ps).length >= parts.length) next() }} />
  if (w) return (
    <section className="flash">
      <div className="qtop"><span>Phần {p + 1}, từ {i + 1}/{parts[p].length}</span><Bar v={(100 * i) / parts[p].length} /></div>
      <div className="face"><div className="big" lang="zh-CN">{w}</div><p className="pyb"><Py p={d.p} /></p><h2>{d.m}</h2>
        {s && <div><Zh c={s.c} s /> <Play c={s.c} />{s.v && <p className="mut">{s.v}</p>}</div>}</div>
      <div className="row mid"><button className="b" disabled={!i} onClick={() => setI(i - 1)}>Trước</button><Play t={w} /><button className="b p" onClick={() => i + 1 < parts[p].length ? setI(i + 1) : setQuiz(shuf([...parts[p].map(x => wordQ(x, 'av')), ...parts[p].slice(0, 5).map(x => wordQ(x, 'vz')), { k: 'match', ws: parts[p].slice(-5) }]))}>{i + 1 < parts[p].length ? 'Từ sau' : 'Làm bài nhanh'}</button></div>
    </section>
  )
  return (
    <section>
      <p>{u.words.length} từ, chia {parts.length} phần. Xem xong mỗi phần thì làm bài nhanh, từ sẽ tự vào sổ tay của bạn.</p>
      {parts.map((ws, k) => <div className="part" key={k}><div className="row"><h3>Phần {k + 1}</h3><button className={'b' + (l.pt?.[k] ? '' : ' p')} onClick={() => { setP(k); setI(0) }}>{l.pt?.[k] ? 'Xem lại' : 'Học'}</button></div><div className="wl">{ws.map(x => <span key={x}><Zh c={x} s py={false} /> <small>{short(D.W.get(x).m)}</small></span>)}</div></div>)}
      <button className="b" onClick={next}>Sang hội thoại</button>
    </section>
  )
}
function Dialog({ u, next }) {
  const [show, setShow] = useState(false), [cur, setCur] = useState(-1), [q, setQ] = useState(false), [role, setRole] = useState(false)
  const L = u.d.map(x => ({ z: plain(x.c), alt: x.r === 'B' })), qs = useMemo(() => u.dq.map(x => ({ k: 'mc', lines: u.d, ask: x[0], hz: 1, o: shuf(x.slice(1)), a: x[1] })), [u])
  if (q) return <Runner qs={qs} onDone={() => { setQ(false); setShow(true) }} />
  if (role) return <RolePlay u={u} back={() => setRole(false)} />
  return (
    <section>
      <p>Nghe hai lần không nhìn chữ, trả lời câu hỏi, rồi mở lời thoại và đóng vai.</p>
      <div className="row"><button className="b p" onClick={() => sayAll(L, setCur)}>Nghe cả đoạn</button><button className="b" onClick={stopAll}>Dừng</button><button className="b" onClick={() => { stopAll(); setQ(true) }}>Trả lời câu hỏi</button><button className="b" onClick={() => setShow(!show)}>{show ? 'Ẩn lời thoại' : 'Mở lời thoại'}</button></div>
      <Lines L={u.d} cur={cur} hide={!show} />
      <div className="row"><button className="b" onClick={() => setRole(true)}>Đóng vai và chấm điểm</button><button className="b p" onClick={next}>Xong hội thoại</button></div>
    </section>
  )
}
export const Lines = ({ L, cur, hide, vi = true, pts }) => <div className="lines">{L.map((x, i) => <div key={i} className={'line' + (cur === i ? ' cur' : '')}>{x.r && <span className={'role r' + x.r}>{x.r}</span>}<div>{hide ? <span className="ghost">{'●'.repeat(Math.min(14, toks(x.c).length))}</span> : <><Zh c={x.c} s />{vi && <p className="mut">{x.v}</p>}</>}</div><span>{pts?.[i] != null ? <b className={pts[i] >= 80 ? 'ok' : ''}>{pts[i]}</b> : <Play c={x.c} alt={x.r === 'B'} />}</span></div>)}</div>
function Text({ u, next }) {
  const s = get('s', {}), [vi, setVi] = useState(false), [cur, setCur] = useState(-1), [q, setQ] = useState(false)
  const qs = useMemo(() => u.rq.map(x => ({ k: 'mc', text: u.r.map(y => y.c), ask: x[0], hz: 1, o: shuf(x.slice(1)), a: x[1] })), [u])
  if (q) return <Runner qs={qs} onDone={next} />
  return (
    <section>
      <div className="row"><button className="b p" onClick={() => sayAll(u.r.map(x => ({ z: plain(x.c) })), setCur)}>Nghe cả bài</button><button className="b" onClick={stopAll}>Dừng</button><button className="b" onClick={() => set('s', { ...s, py: !(s.py ?? true) })}>{s.py ?? true ? 'Ẩn pinyin' : 'Hiện pinyin'}</button><button className="b" onClick={() => setVi(!vi)}>{vi ? 'Ẩn bản dịch' : 'Hiện bản dịch'}</button></div>
      <p className="mut">Chạm vào từ để xem nghĩa và thêm vào sổ tay.</p>
      <Lines L={u.r} cur={cur} vi={vi} />
      <h3>Viết</h3><p>{u.w}</p><Essay id={u.id} />
      <button className="b p" onClick={() => { stopAll(); setQ(true) }}>Trả lời câu hỏi bài khóa</button>
    </section>
  )
}
function Essay({ id }) {
  const k = 'e:' + id, [v, setV] = useState(get(k, '')), t = useRef(0)
  return <textarea className="hz" lang="zh-CN" value={v} placeholder="Viết bằng tiếng Trung, tự lưu" aria-label="Bài viết của bạn" onChange={e => { const x = e.target.value.slice(0, 4000); setV(x); clearTimeout(t.current); t.current = setTimeout(() => set(k, x), 800) }} />
}
function Grammar({ u, next }) {
  const [q, setQ] = useState(false), qs = useMemo(() => shuf(u.g.flatMap(g => g.x)).filter(s => { const n = toks(s.c).length; return n > 2 && n < 12 }).slice(0, 5).map(s => ({ k: 'order', c: s.c, v: s.v })), [u])
  if (q) return <Runner qs={qs} again onDone={next} />
  return (
    <section>{u.g.map(g => <div className="gr" key={g.p}><h2>{g.p}</h2><p>{g.e}</p><Lines L={g.x} /></div>)}
      <button className="b p" onClick={() => setQ(true)}>Luyện xếp câu</button></section>
  )
}
function Say({ u, next }) {
  const [t, setT] = useState('nhai'), L = useMemo(() => [...u.d, ...u.r], [u])
  return (
    <section>
      <Tabs v={t} on={setT} a={[['nhai', 'Nhại câu'], ['vai', 'Đóng vai'], ['chu', 'Nói theo chủ đề']]} />
      {t === 'nhai' && <Shadow L={L} />}{t === 'vai' && <RolePlay u={u} />}{t === 'chu' && <Talk q={{ ask: u.s[0], tip: u.s[1], ms: 18e4 }} />}
      <p><button className="b p" onClick={next}>Xong phần nói</button></p>
    </section>
  )
}
function Test({ u, ex, id, l }) {
  const [qs, setQs] = useState(null), [r, setR] = useState(null), wrong = useRef([])
  if (qs) return <Runner qs={qs} onEach={(q, ok, m) => { if (!ok && !m.skip) wrong.current.push(q) }} onDone={x => {
    const p = Math.round((100 * x.right) / x.total), first = !(l.b >= PASS) && p >= PASS
    put(id, o => ({ b: Math.max(o.b || 0, p), n: (o.n || 0) + 1, sk: p >= PASS ? undefined : o.sk, d: p >= PASS ? o.d || today() : o.d, ok: p >= PASS ? today() : o.ok, st: { ...o.st, ...(p >= PASS ? { kt: 1 } : {}) } }))
    if (p >= PASS) u.words.forEach(learn)
    if (first) { count('st'); count('ls') }
    setQs(null); setR(p)
  }} />
  const i = D.index.findIndex(x => x.id === id), n = D.index[i + 1]
  if (r != null) return (
    <section className="end"><p className="score">{r}%</p><Stars b={r} />
      <h2>{r >= PASS ? 'Đạt bài này rồi!' : `Cần ${PASS}% để đạt. Xem lại chỗ sai rồi thử lần nữa.`}</h2>
      {wrong.current.length > 0 && <><h3>Câu sai</h3><div className="lines">{wrong.current.map((q, k) => <div className="line" key={k}><div>{q.w ? <><Zh c={q.w} s /> {short(meaning(q.w))}</> : q.c ? <><Zh c={q.c} s /> <p className="mut">{q.v}</p></> : <><span className="hz">{q.ask}</span> <b className="hz">{q.a}</b></>}</div></div>)}</div></>}
      <div className="row"><button className="b" onClick={() => { wrong.current = []; setR(null); setQs(lessonTest(u, ex)) }}>Làm lại</button>{r >= PASS && <a className="b" href="#noi/hoc">Luyện từ vừa học</a>}{r >= PASS && n && <a className="b p" href={'#bai/' + n.id}>Bài sau: {n.t}</a>}</div>
    </section>
  )
  return (
    <section><h2>Kiểm tra bài</h2><p>Khoảng 20 câu gồm từ vựng, điền từ, nghe, xếp câu, đọc hiểu và nói. Từ {PASS}% là đạt, câu hỏi đổi mỗi lần làm.</p>
      {l.b > 0 && <p>Điểm cao nhất: <b>{l.b}%</b> <Stars b={l.b} /></p>}
      <button className="b p" onClick={() => { wrong.current = []; setQs(lessonTest(u, ex)) }}>Bắt đầu</button></section>
  )
}
